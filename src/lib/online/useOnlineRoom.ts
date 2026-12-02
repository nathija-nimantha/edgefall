"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { isLayoutId, type LayoutId } from "../engine";
import { RoomClient, type RoomSnapshot } from "./roomClient";

const HOST_KEY = (roomId: string) => `edgefall:host:${roomId}`;

/** Remember (for this tab) that we created the room, so a refresh keeps the host role. */
export function markHost(roomId: string, layout: LayoutId) {
  try {
    sessionStorage.setItem(HOST_KEY(roomId), JSON.stringify({ layout }));
  } catch {
    /* sessionStorage unavailable: the room still works, the creator just joins like a guest */
  }
}

const INITIAL: RoomSnapshot = {
  status: "connecting",
  error: null,
  me: null,
  model: null,
  game: null,
  seat: null,
  present: new Set(),
  connection: "offline",
};
const noopSubscribe = () => () => {};
const initialSnapshot = () => INITIAL;

export function useOnlineRoom(roomId: string) {
  const [client, setClient] = useState<RoomClient | null>(null);

  useEffect(() => {
    let host = false;
    let layout: LayoutId = "classic";
    try {
      const raw = sessionStorage.getItem(HOST_KEY(roomId));
      if (raw) {
        host = true;
        const parsed: unknown = JSON.parse(raw);
        const l = (parsed as { layout?: unknown })?.layout;
        if (isLayoutId(l)) layout = l;
      }
    } catch {
      /* ignore malformed storage */
    }
    const c = new RoomClient(roomId, host, layout);
    c.connect();
    // Connecting to an external system (Ably) is exactly what effects are for.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setClient(c);
    return () => c.close();
  }, [roomId]);

  const snapshot = useSyncExternalStore(
    client?.subscribe ?? noopSubscribe,
    client?.getSnapshot ?? initialSnapshot,
    initialSnapshot,
  );
  return { client, snapshot };
}
