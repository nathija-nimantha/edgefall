// Online room protocol. Every message from the network is untrusted: it is shape-checked,
// size-limited, and only applied if the sender holds the right seat and the move is legal.

import {
  agreeDraw,
  isLayoutId,
  opponentOf,
  playMove,
  replay,
  resign,
  type GameState,
  type LayoutId,
  type Move,
  type Player,
} from "../engine.ts";

export const PROTOCOL_VERSION = 1;
export const ROOM_ID_RE = /^[a-z0-9]{12}$/;
export const CLIENT_ID_RE = /^p-[a-f0-9]{24}$/;
const MAX_MOVES = 1500;
const MAX_ROUND = 10_000;

export function channelName(roomId: string) {
  return `edgefall:room:${roomId}`;
}

const ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";

/** 12 characters from a CSPRNG (~62 bits): room links can't be guessed. */
export function newRoomId(): string {
  const out: string[] = [];
  const buf = new Uint8Array(32);
  while (out.length < 12) {
    crypto.getRandomValues(buf);
    for (const b of buf) {
      if (b < 252 && out.length < 12) out.push(ALPHABET[b % 36]); // 252 = 7 * 36: no modulo bias
    }
  }
  return out.join("");
}

export interface Seats {
  black: string | null;
  white: string | null;
}

export type Ending = { type: "resign"; by: Player } | { type: "draw" };

export interface RoomModel {
  seats: Seats;
  layout: LayoutId;
  round: number;
  moves: Move[];
  ending: Ending | null;
  drawOffer: Player | null;
  rematchOffer: Player | null;
}

export type RoomEvent =
  | { name: "move"; round: number; ply: number; cells: number[]; dir: number }
  | { name: "resign"; round: number }
  | { name: "draw"; round: number; action: "offer" | "accept" | "decline" }
  | { name: "rematch"; round: number; action: "offer" | "accept" };

export function newModel(host: string, layout: LayoutId): RoomModel {
  return { seats: { black: host, white: null }, layout, round: 0, moves: [], ending: null, drawOffer: null, rematchOffer: null };
}

export function seatOf(model: RoomModel | null, clientId: string | null): Player | null {
  if (!model || !clientId) return null;
  if (model.seats.black === clientId) return "black";
  if (model.seats.white === clientId) return "white";
  return null;
}

export function deriveGame(model: RoomModel): GameState | null {
  let g = replay(model.layout, model.moves);
  if (!g) return null;
  if (model.ending?.type === "resign") g = resign(g, model.ending.by);
  else if (model.ending?.type === "draw") g = agreeDraw(g);
  return g;
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isInt = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
const isPlayer = (v: unknown): v is Player => v === "black" || v === "white";
const isSeat = (v: unknown): v is string | null => v === null || (typeof v === "string" && CLIENT_ID_RE.test(v));

function parseCells(v: unknown): number[] | null {
  if (!Array.isArray(v) || v.length < 1 || v.length > 3) return null;
  return v.every((c) => isInt(c, 0, 60)) ? (v as number[]) : null;
}

export function parseState(data: unknown): RoomModel | null {
  if (!isObj(data) || data.v !== PROTOCOL_VERSION) return null;
  const { seats, layout, round, moves, ending, drawOffer, rematchOffer } = data;
  if (!isObj(seats) || !isSeat(seats.black) || !isSeat(seats.white)) return null;
  if (seats.black && seats.black === seats.white) return null;
  if (!isLayoutId(layout) || !isInt(round, 0, MAX_ROUND)) return null;
  if (!Array.isArray(moves) || moves.length > MAX_MOVES) return null;
  const parsedMoves: Move[] = [];
  for (const m of moves) {
    if (!isObj(m)) return null;
    const cells = parseCells(m.c);
    if (!cells || !isInt(m.d, 0, 5)) return null;
    parsedMoves.push({ cells, dir: m.d });
  }
  let parsedEnding: Ending | null = null;
  if (ending !== null) {
    if (!isObj(ending)) return null;
    if (ending.type === "resign" && isPlayer(ending.by)) parsedEnding = { type: "resign", by: ending.by };
    else if (ending.type === "draw") parsedEnding = { type: "draw" };
    else return null;
  }
  if (drawOffer !== null && !isPlayer(drawOffer)) return null;
  if (rematchOffer !== null && !isPlayer(rematchOffer)) return null;
  return {
    seats: { black: seats.black, white: seats.white },
    layout,
    round,
    moves: parsedMoves,
    ending: parsedEnding,
    drawOffer: drawOffer as Player | null,
    rematchOffer: rematchOffer as Player | null,
  };
}

export function serializeState(m: RoomModel) {
  return {
    v: PROTOCOL_VERSION,
    seats: m.seats,
    layout: m.layout,
    round: m.round,
    moves: m.moves.map((x) => ({ c: x.cells, d: x.dir })),
    ending: m.ending,
    drawOffer: m.drawOffer,
    rematchOffer: m.rematchOffer,
  };
}

export function parseEvent(name: string | undefined, data: unknown): RoomEvent | null {
  if (!isObj(data) || data.v !== PROTOCOL_VERSION || !isInt(data.round, 0, MAX_ROUND)) return null;
  const round = data.round;
  switch (name) {
    case "move": {
      const cells = parseCells(data.cells);
      if (!cells || !isInt(data.dir, 0, 5) || !isInt(data.ply, 0, MAX_MOVES)) return null;
      return { name, round, ply: data.ply, cells, dir: data.dir };
    }
    case "resign":
      return { name, round };
    case "draw":
      return data.action === "offer" || data.action === "accept" || data.action === "decline"
        ? { name, round, action: data.action }
        : null;
    case "rematch":
      return data.action === "offer" || data.action === "accept" ? { name, round, action: data.action } : null;
    default:
      return null;
  }
}

export function serializeEvent(ev: RoomEvent) {
  const { name, ...rest } = ev;
  return { name, data: { v: PROTOCOL_VERSION, ...rest } };
}

// ---------------------------------------------------------------------------
// Authority rules
// ---------------------------------------------------------------------------

/** Apply an event from `sender`. Returns the new model and game, or null if it must be ignored. */
export function applyEvent(
  model: RoomModel,
  game: GameState,
  sender: string,
  ev: RoomEvent,
): { model: RoomModel; game: GameState } | null {
  const seat = seatOf(model, sender);
  if (!seat || ev.round !== model.round) return null;

  switch (ev.name) {
    case "move": {
      if (game.result || ev.ply !== model.moves.length || game.turn !== seat) return null;
      const next = playMove(game, { cells: ev.cells, dir: ev.dir });
      if (!next) return null;
      return {
        model: { ...model, moves: [...model.moves, { cells: [...ev.cells].sort((a, b) => a - b), dir: ev.dir }], drawOffer: null },
        game: next,
      };
    }
    case "resign": {
      if (game.result) return null;
      const m = { ...model, ending: { type: "resign", by: seat } as Ending, drawOffer: null };
      return { model: m, game: resign(game, seat) };
    }
    case "draw": {
      if (game.result) return null;
      if (ev.action === "offer") {
        if (model.drawOffer) return null;
        return { model: { ...model, drawOffer: seat }, game };
      }
      if (model.drawOffer !== opponentOf(seat)) return null;
      if (ev.action === "decline") return { model: { ...model, drawOffer: null }, game };
      return { model: { ...model, ending: { type: "draw" }, drawOffer: null }, game: agreeDraw(game) };
    }
    case "rematch": {
      if (!game.result) return null;
      if (ev.action === "offer") {
        if (model.rematchOffer) return null;
        return { model: { ...model, rematchOffer: seat }, game };
      }
      if (model.rematchOffer !== opponentOf(seat)) return null;
      // New round: colours swap so each player alternates opening.
      const next: RoomModel = {
        ...model,
        seats: { black: model.seats.white, white: model.seats.black },
        round: model.round + 1,
        moves: [],
        ending: null,
        drawOffer: null,
        rematchOffer: null,
      };
      const g = deriveGame(next);
      return g ? { model: next, game: g } : null;
    }
  }
}

function sameSeats(a: Seats, b: Seats) {
  return a.black === b.black && a.white === b.white;
}
function swappedSeats(a: Seats, b: Seats) {
  return a.black === b.white && a.white === b.black;
}
function isPristine(m: RoomModel) {
  return m.round === 0 && m.moves.length === 0 && !m.ending;
}
function isPrefix(a: Move[], b: Move[]) {
  if (a.length > b.length) return false;
  return a.every((m, i) => m.dir === b[i].dir && m.cells.length === b[i].cells.length && m.cells.every((c, k) => c === b[i].cells[k]));
}

/**
 * Should a full-state message from `sender` replace what we have?
 * `me` is our own clientId. Incoming states must be legal (checked by the caller via deriveGame).
 */
export function acceptState(current: RoomModel | null, incoming: RoomModel, sender: string, me: string): boolean {
  const senderSeat = seatOf(incoming, sender);
  if (!senderSeat) return false;
  if (!current) return true;

  // A fresh, unplayed room yields to an established one that keeps us in our seat.
  const mySeat = seatOf(current, me);
  if (isPristine(current) && (mySeat === null || seatOf(incoming, me) === mySeat)) return true;

  if (!seatOf(current, sender)) return false;
  if (incoming.round < current.round) return false;
  if (incoming.round > current.round) return sameSeats(current.seats, incoming.seats) || swappedSeats(current.seats, incoming.seats);

  const seatsOk =
    sameSeats(current.seats, incoming.seats) ||
    (current.seats.white === null &&
      incoming.seats.black === current.seats.black &&
      incoming.seats.white !== null &&
      sender === current.seats.black);
  if (!seatsOk || !isPrefix(current.moves, incoming.moves)) return false;
  if (incoming.moves.length > current.moves.length) return true;

  // Same moves: only accept outcome/offer changes the sender is entitled to make.
  const senderNow = seatOf(current, sender)!;
  const endingOk =
    JSON.stringify(incoming.ending) === JSON.stringify(current.ending) ||
    (current.ending === null &&
      ((incoming.ending?.type === "resign" && incoming.ending.by === senderNow) ||
        (incoming.ending?.type === "draw" && current.drawOffer === opponentOf(senderNow))));
  const drawOk = incoming.drawOffer === current.drawOffer || incoming.drawOffer === senderNow || incoming.drawOffer === null;
  const rematchOk =
    incoming.rematchOffer === current.rematchOffer || incoming.rematchOffer === senderNow || incoming.rematchOffer === null;
  return endingOk && drawOk && rematchOk;
}
