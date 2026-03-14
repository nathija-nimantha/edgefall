"use client";

import { useRef, useMemo } from "react";
import { CellState, Player, Coord, parseKey } from "./abaloneEngine";

export interface TrackedMarble {
  id: string;
  color: Player;
  coord: Coord;
}

export interface EjectedMarble {
  id: string;
  color: Player;
  fromCoord: Coord;
}

interface TrackingResult {
  marbles: TrackedMarble[];
  newEjections: EjectedMarble[];
}

/**
 * Tracks marble identity across board state changes.
 * Assigns stable IDs so Framer Motion can animate marbles
 * sliding from old position to new position.
 */
export function useMarbleTracker(board: Map<string, CellState>): TrackingResult {
  const trackingRef = useRef<Map<string, string>>(new Map()); // coordKey -> marbleId
  const counterRef = useRef(0);
  const prevBoardRef = useRef<Map<string, CellState> | null>(null);

  return useMemo(() => {
    const prevBoard = prevBoardRef.current;
    const tracking = trackingRef.current;

    if (!prevBoard) {
      // First render - assign IDs to all marbles
      const newTracking = new Map<string, string>();
      const marbles: TrackedMarble[] = [];

      board.forEach((color, key) => {
        if (color) {
          const id = `m${counterRef.current++}`;
          newTracking.set(key, id);
          marbles.push({ id, color, coord: parseKey(key) });
        }
      });

      trackingRef.current = newTracking;
      prevBoardRef.current = new Map(board);
      return { marbles, newEjections: [] };
    }

    // Compute diff between prevBoard and board
    const removed: { key: string; color: Player; id: string }[] = [];
    const added: { key: string; color: Player }[] = [];

    // Find cells that lost a marble
    prevBoard.forEach((prevColor, key) => {
      const newColor = board.get(key);
      if (prevColor && !newColor) {
        const id = tracking.get(key);
        if (id) {
          removed.push({ key, color: prevColor, id });
          tracking.delete(key);
        }
      } else if (prevColor && newColor && prevColor !== newColor) {
        // Color changed at this cell (push replaced)
        const id = tracking.get(key);
        if (id) {
          removed.push({ key, color: prevColor, id });
          tracking.delete(key);
        }
        added.push({ key, color: newColor });
      }
    });

    // Find cells that gained a marble
    board.forEach((newColor, key) => {
      const prevColor = prevBoard.get(key);
      if (newColor && !prevColor) {
        added.push({ key, color: newColor });
      }
    });

    // Group by color for matching
    const removedByColor: Record<string, typeof removed> = { black: [], white: [] };
    for (const r of removed) removedByColor[r.color].push(r);

    const addedByColor: Record<string, typeof added> = { black: [], white: [] };
    for (const a of added) addedByColor[a.color].push(a);

    const ejections: EjectedMarble[] = [];

    // Match added to closest removed of same color
    for (const color of ["black", "white"] as Player[]) {
      const adds = addedByColor[color];
      const rems = [...removedByColor[color]];

      for (const a of adds) {
        if (rems.length === 0) {
          // Shouldn't happen, but assign new ID
          const id = `m${counterRef.current++}`;
          tracking.set(a.key, id);
          continue;
        }

        const aCoord = parseKey(a.key);

        // Find closest removed marble
        let bestIdx = 0;
        let bestDist = Infinity;
        for (let i = 0; i < rems.length; i++) {
          const rCoord = parseKey(rems[i].key);
          const dq = Math.abs(aCoord.q - rCoord.q);
          const dr = Math.abs(aCoord.r - rCoord.r);
          const ds = Math.abs((-aCoord.q - aCoord.r) - (-rCoord.q - rCoord.r));
          const dist = Math.max(dq, dr, ds);
          if (dist < bestDist) {
            bestDist = dist;
            bestIdx = i;
          }
        }

        // Reuse the removed marble's ID
        tracking.set(a.key, rems[bestIdx].id);
        rems.splice(bestIdx, 1);
      }

      // Remaining removed with no matching added = ejected
      for (const r of rems) {
        ejections.push({
          id: r.id,
          color: r.color,
          fromCoord: parseKey(r.key),
        });
      }
    }

    // Build result
    const marbles: TrackedMarble[] = [];
    board.forEach((color, key) => {
      if (color) {
        const id = tracking.get(key);
        if (id) {
          marbles.push({ id, color, coord: parseKey(key) });
        }
      }
    });

    prevBoardRef.current = new Map(board);
    return { marbles, newEjections: ejections };
  }, [board]);
}
