// Save/restore an in-progress local game (bot or pass & play) so it survives
// navigating to another page or refreshing. Stored data is treated as untrusted:
// it is shape-checked and replayed through the rules engine.

import { replay, resign, type GameState, type LayoutId, type Player } from "./engine.ts";

const VERSION = 1;
const MAX_MOVES = 1500;

export interface SavedGame {
  v: typeof VERSION;
  layout: LayoutId;
  moves: { c: number[]; d: number }[];
  resigned: Player | null;
}

export function serializeGame(game: GameState): SavedGame {
  return {
    v: VERSION,
    layout: game.layout,
    moves: game.history.map((m) => ({ c: m.cells, d: m.dir })),
    resigned: game.result?.kind === "resign" ? (game.result.winner === "black" ? "white" : "black") : null,
  };
}

const isInt = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;

/** Rebuild a saved game for `layout`, or null if the data is missing, foreign or invalid. */
export function restoreGame(raw: unknown, layout: LayoutId): GameState | null {
  if (typeof raw !== "object" || raw === null) return null;
  const s = raw as Partial<Record<keyof SavedGame, unknown>>;
  if (s.v !== VERSION || s.layout !== layout || !Array.isArray(s.moves) || s.moves.length > MAX_MOVES) return null;
  const moves = [];
  for (const m of s.moves as unknown[]) {
    if (typeof m !== "object" || m === null) return null;
    const { c, d } = m as { c?: unknown; d?: unknown };
    if (!Array.isArray(c) || c.length < 1 || c.length > 3 || !c.every((x) => isInt(x, 0, 60)) || !isInt(d, 0, 5)) {
      return null;
    }
    moves.push({ cells: c as number[], dir: d });
  }
  let game = replay(layout, moves);
  if (!game) return null;
  if (s.resigned === "black" || s.resigned === "white") game = resign(game, s.resigned);
  else if (s.resigned !== null) return null;
  return game;
}
