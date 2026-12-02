"use client";

import { Realtime, type InboundMessage, type RealtimeChannel } from "ably";
import type { GameState, LayoutId, Player } from "../engine";
import {
  CLIENT_ID_RE,
  acceptState,
  applyEvent,
  channelName,
  deriveGame,
  newModel,
  parseEvent,
  parseState,
  seatOf,
  serializeEvent,
  serializeState,
  type RoomEvent,
  type RoomModel,
} from "./protocol";

export type RoomStatus = "connecting" | "syncing" | "waiting-host" | "ready" | "error";

export interface RoomSnapshot {
  status: RoomStatus;
  error: string | null;
  me: string | null;
  model: RoomModel | null;
  game: GameState | null;
  seat: Player | null;
  present: ReadonlySet<string>;
  connection: "online" | "reconnecting" | "offline";
}

const HELLO_WAIT_MS = 2200;

export class RoomClient {
  private ably: Realtime | null = null;
  private channel: RealtimeChannel | null = null;
  private listeners = new Set<() => void>();
  private helloTimer: ReturnType<typeof setTimeout> | undefined;
  private lastRebuttal = 0;
  private claimed = false;
  private closed = false;
  snapshot: RoomSnapshot = {
    status: "connecting",
    error: null,
    me: null,
    model: null,
    game: null,
    seat: null,
    present: new Set(),
    connection: "offline",
  };

  constructor(
    private roomId: string,
    private isHost: boolean,
    private layout: LayoutId,
  ) {}

  subscribe = (cb: () => void) => {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  };
  getSnapshot = () => this.snapshot;

  private set(patch: Partial<RoomSnapshot>) {
    const next = { ...this.snapshot, ...patch };
    next.seat = seatOf(next.model, next.me);
    if (next.model && next.status !== "error") next.status = "ready";
    this.snapshot = next;
    this.listeners.forEach((l) => l());
  }

  connect() {
    const roomId = this.roomId;
    this.ably = new Realtime({
      echoMessages: false,
      closeOnUnload: true,
      authCallback: async (_params, callback) => {
        try {
          const res = await fetch(`/api/ably-token?room=${encodeURIComponent(roomId)}`, {
            cache: "no-store",
            credentials: "same-origin",
          });
          if (!res.ok) {
            callback(res.status === 429 ? "Too many connection attempts. Wait a minute and retry." : "Online play is unavailable right now.", null);
            return;
          }
          callback(null, await res.json());
        } catch {
          callback("Could not reach the game server.", null);
        }
      },
    });

    const ably = this.ably;
    ably.connection.on((change) => {
      if (this.closed) return;
      switch (change.current) {
        case "connected":
          this.set({ connection: "online", error: null });
          break;
        case "disconnected":
        case "connecting":
          if (this.snapshot.connection === "online") this.set({ connection: "reconnecting" });
          else if (change.reason?.message) this.set({ error: `${change.reason.message} Retrying…` });
          break;
        case "suspended":
          this.set({ connection: "offline", error: "Connection lost. Retrying…" });
          break;
        case "failed":
          this.set({
            connection: "offline",
            status: "error",
            error: typeof change.reason?.message === "string" ? change.reason.message : "Connection failed.",
          });
          break;
      }
    });

    ably.connection.once("connected", () => void this.join());
  }

  private async join() {
    const ably = this.ably!;
    const me = ably.auth.clientId;
    if (!me || !CLIENT_ID_RE.test(me)) {
      this.set({ status: "error", error: "Could not establish a player identity." });
      return;
    }
    this.set({ me, status: "syncing" });
    const channel = ably.channels.get(channelName(this.roomId));
    this.channel = channel;

    await channel.subscribe((msg) => this.onMessage(msg));
    await channel.presence.subscribe(() => void this.refreshPresence());
    try {
      await channel.presence.enter({ v: 1 });
    } catch {
      this.set({ status: "error", error: "Could not join the room." });
      return;
    }
    void this.refreshPresence();
    this.publish("hello", { v: 1 });

    this.helloTimer = setTimeout(() => {
      if (this.snapshot.model) return;
      if (this.isHost) {
        const model = newModel(me, this.layout);
        this.adopt(model);
        this.publish("state", serializeState(model));
      } else {
        this.set({ status: "waiting-host" });
      }
    }, HELLO_WAIT_MS);
  }

  private async refreshPresence() {
    if (!this.channel) return;
    try {
      const members = await this.channel.presence.get();
      this.set({ present: new Set(members.map((m) => m.clientId).filter(Boolean) as string[]) });
    } catch {
      /* transient */
    }
  }

  private publish(name: string, data: unknown) {
    this.channel?.publish(name, data).catch(() => {
      this.set({ error: "A message failed to send. Check your connection." });
    });
  }

  private adopt(model: RoomModel) {
    const game = deriveGame(model);
    if (!game) return false;
    this.set({ model, game });
    return true;
  }

  private onMessage(msg: InboundMessage) {
    const sender = msg.clientId;
    const me = this.snapshot.me;
    if (!sender || !me || (sender === me && msg.connectionId === this.ably?.connection.id)) return;
    // Ignore oversized payloads outright.
    if (JSON.stringify(msg.data ?? null).length > 60_000) return;

    switch (msg.name) {
      case "hello":
        if (this.snapshot.model && this.snapshot.seat) this.publish("state", serializeState(this.snapshot.model));
        return;
      case "claim": {
        const m = this.snapshot.model;
        if (m && this.snapshot.seat === "black" && m.seats.white === null && sender !== m.seats.black) {
          const next = { ...m, seats: { ...m.seats, white: sender } };
          if (this.adopt(next)) this.publish("state", serializeState(next));
        }
        return;
      }
      case "state": {
        const incoming = parseState(msg.data);
        if (!incoming) return;
        const ok = acceptState(this.snapshot.model, incoming, sender, me) && deriveGame(incoming) !== null;
        if (ok) {
          this.adopt(incoming);
          this.maybeClaim();
        } else if (this.snapshot.model && this.snapshot.seat && seatOf(incoming, sender)) {
          // Someone seated is behind or diverged: answer with our state (rate-limited).
          const now = Date.now();
          if (now - this.lastRebuttal > 2000) {
            this.lastRebuttal = now;
            this.publish("state", serializeState(this.snapshot.model));
          }
        }
        return;
      }
      default: {
        const ev = parseEvent(msg.name, msg.data);
        const { model, game } = this.snapshot;
        if (!ev || !model || !game) return;
        const res = applyEvent(model, game, sender, ev);
        if (res) this.set(res);
        else if (ev.name === "move" && ev.round === model.round && ev.ply > model.moves.length) {
          this.publish("hello", { v: 1 }); // we missed something: resync
        }
      }
    }
  }

  private maybeClaim() {
    const { model, me } = this.snapshot;
    if (!model || !me || this.claimed) return;
    if (!seatOf(model, me) && model.seats.white === null) {
      this.claimed = true;
      this.publish("claim", { v: 1 });
    }
  }

  /** Apply a local action, then broadcast it. */
  act(ev: RoomEvent) {
    const { model, game, me } = this.snapshot;
    if (!model || !game || !me) return false;
    const res = applyEvent(model, game, me, ev);
    if (!res) return false;
    this.set(res);
    const { name, data } = serializeEvent(ev);
    this.publish(name, data);
    return true;
  }

  close() {
    this.closed = true;
    clearTimeout(this.helloTimer);
    try {
      this.channel?.presence.leave().catch(() => {});
      this.channel?.unsubscribe();
      this.channel?.presence.unsubscribe();
      this.ably?.close();
    } catch {
      /* already closed */
    }
    this.listeners.clear();
  }
}
