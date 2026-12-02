// Edgefall rules engine.
//
// The board is a hexagon with 5 cells per side (61 cells). Cells are stored in a
// flat array indexed 0..60, with a precomputed neighbour table, so the engine
// (and the bot that searches with it) never allocates maps or strings in the
// hot path. Axial coordinates (q, r) are only used for layout and notation.

export type Player = "black" | "white";
export type Cell = 0 | 1 | 2; // empty | black | white
export type Board = Uint8Array; // length CELL_COUNT, values Cell

export const PIECE: Record<Player, Cell> = { black: 1, white: 2 };
export const MARBLES_PER_SIDE = 14;
export const CAPTURES_TO_WIN = 6;
/** Plies without a marble leaving the board before the game is declared drawn. */
export const QUIET_PLY_LIMIT = 100;

export const PLAYER_NAME: Record<Player, string> = { black: "Onyx", white: "Pearl" };

export function opponentOf(p: Player): Player {
  return p === "black" ? "white" : "black";
}

export interface Coord {
  q: number;
  r: number;
}

/**
 * Six directions in axial coordinates. Index d and (d + 3) % 6 are opposites.
 * With pointy-top layout: 0 →, 1 ↗, 2 ↖, 3 ←, 4 ↙, 5 ↘.
 */
export const DIRS: readonly Coord[] = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
];
export const DIR_ARROWS = ["→", "↗", "↖", "←", "↙", "↘"] as const;
export const DIR_NAMES = ["east", "north-east", "north-west", "west", "south-west", "south-east"] as const;

const RADIUS = 4;

export const CELLS: readonly Coord[] = (() => {
  const out: Coord[] = [];
  // Top row first (r = -4), left to right.
  for (let r = -RADIUS; r <= RADIUS; r++) {
    for (let q = -RADIUS; q <= RADIUS; q++) {
      if (Math.abs(q + r) <= RADIUS) out.push({ q, r });
    }
  }
  return out;
})();

export const CELL_COUNT = CELLS.length; // 61

const INDEX = new Map<string, number>(CELLS.map((c, i) => [`${c.q},${c.r}`, i]));

export function indexOf(q: number, r: number): number {
  return INDEX.get(`${q},${r}`) ?? -1;
}

/** NEIGHBOR[i * 6 + d] = index of the neighbour of cell i in direction d, or -1 if off-board. */
export const NEIGHBOR: Int8Array = (() => {
  const t = new Int8Array(CELL_COUNT * 6);
  CELLS.forEach((c, i) => {
    DIRS.forEach((d, k) => {
      t[i * 6 + k] = indexOf(c.q + d.q, c.r + d.r);
    });
  });
  return t;
})();

/** Distance from the centre ring (0 = centre, 4 = rim). */
export const RING: Uint8Array = Uint8Array.from(CELLS, (c) =>
  Math.max(Math.abs(c.q), Math.abs(c.r), Math.abs(c.q + c.r)),
);

export function nb(i: number, d: number): number {
  return NEIGHBOR[i * 6 + d];
}

/** Human-readable label: rows A (bottom) … I (top), diagonals 1 … 9. */
export function cellLabel(i: number): string {
  const { q, r } = CELLS[i];
  return `${String.fromCharCode(65 + (RADIUS - r))}${q + RADIUS + 1}`;
}

// ---------------------------------------------------------------------------
// Starting layouts
// ---------------------------------------------------------------------------

export type LayoutId = "classic" | "split" | "crown";

export const LAYOUTS: Record<LayoutId, { name: string; description: string }> = {
  classic: { name: "Standard", description: "Two solid armies face each other across the board." },
  split: { name: "Twin Hives", description: "Each side starts as two clusters on opposite flanks." },
  crown: { name: "Crown", description: "Armies start as wide arcs that hug the rim." },
};

function place(board: Board, coords: [number, number][], p: Player) {
  for (const [q, r] of coords) board[indexOf(q, r)] = PIECE[p];
}

function mirror(coords: [number, number][]): [number, number][] {
  return coords.map(([q, r]) => [-q, -r]);
}

export function createBoard(layout: LayoutId = "classic"): Board {
  const board = new Uint8Array(CELL_COUNT);
  let black: [number, number][] = [];
  if (layout === "classic") {
    for (let q = 0; q <= 4; q++) black.push([q, -4]);
    for (let q = -1; q <= 4; q++) black.push([q, -3]);
    black.push([0, -2], [1, -2], [2, -2]);
  } else if (layout === "split") {
    // Two 7-marble hexagonal clusters per side, one on each flank.
    const cluster = (cq: number, cr: number) =>
      [[0, 0], ...DIRS.map((d) => [d.q, d.r])].map(([dq, dr]) => [cq + dq, cr + dr] as [number, number]);
    black = [...cluster(-1, -2), ...cluster(3, -2)];
  } else {
    // Crown: rim arc plus a short inner line.
    for (let q = 0; q <= 4; q++) black.push([q, -4]);
    black.push([-1, -3], [4, -3], [-2, -2], [4, -2], [-1, -2], [3, -2]);
    black.push([0, -3], [3, -3], [1, -2]);
  }
  place(board, black, "black");
  place(board, mirror(black), "white");
  return board;
}

// ---------------------------------------------------------------------------
// Selections and moves
// ---------------------------------------------------------------------------

export interface Move {
  /** 1–3 cells, sorted ascending. */
  cells: number[];
  /** Direction index 0..5. */
  dir: number;
}

export interface MoveEffect {
  /** Every marble that changes cell (own and opponent), with destination (-1 = pushed off). */
  shifts: { from: number; to: number }[];
  /** Number of opponent marbles pushed (0 for a plain move). */
  pushed: number;
  /** Opponent marble pushed off the board, if any. */
  ejectedFrom: number;
  inline: boolean;
}

/** Axis direction (0..5) of a 2–3 marble line, or -1 if the cells are not a contiguous line. */
export function lineAxis(cells: number[]): number {
  if (cells.length < 2) return -1;
  for (let d = 0; d < 6; d++) {
    // Find a start cell from which walking d covers all cells.
    for (const start of cells) {
      let cur = start;
      let count = 1;
      while (count < cells.length) {
        cur = nb(cur, d);
        if (cur < 0 || !cells.includes(cur)) break;
        count++;
      }
      if (count === cells.length) return d;
    }
  }
  return -1;
}

export function isValidSelection(board: Board, cells: number[], player: Player): boolean {
  if (cells.length < 1 || cells.length > 3) return false;
  if (new Set(cells).size !== cells.length) return false;
  for (const c of cells) {
    if (!Number.isInteger(c) || c < 0 || c >= CELL_COUNT || board[c] !== PIECE[player]) return false;
  }
  return cells.length === 1 || lineAxis(cells) >= 0;
}

/**
 * Compute what a move would do, without applying it. Returns null if illegal.
 * Assumes the selection itself is valid (call isValidSelection first for untrusted input).
 */
export function moveEffect(board: Board, cells: number[], dir: number, player: Player): MoveEffect | null {
  const own = PIECE[player];
  const opp = PIECE[opponentOf(player)];
  const n = cells.length;
  const axis = n === 1 ? dir : lineAxis(cells);
  const inline = n === 1 || axis === dir || axis === (dir + 3) % 6;

  if (!inline) {
    // Broadside (side-step): every destination must be empty.
    const shifts: MoveEffect["shifts"] = [];
    for (const c of cells) {
      const to = nb(c, dir);
      if (to < 0 || board[to] !== 0) return null;
      shifts.push({ from: c, to });
    }
    return { shifts, pushed: 0, ejectedFrom: -1, inline: false };
  }

  // Inline: find the leading marble.
  let front = cells[0];
  for (let guard = 0; guard < 3; guard++) {
    const next = nb(front, dir);
    if (next >= 0 && cells.includes(next)) front = next;
    else break;
  }
  const shifts: MoveEffect["shifts"] = cells.map((c) => ({ from: c, to: nb(c, dir) }));
  let ahead = nb(front, dir);
  if (ahead < 0) return null; // can't walk off the edge
  if (board[ahead] === 0) return { shifts, pushed: 0, ejectedFrom: -1, inline: true };
  if (board[ahead] === own) return null;

  // Sumito: push a strictly smaller line of opponent marbles.
  const victims: number[] = [];
  while (ahead >= 0 && board[ahead] === opp) {
    victims.push(ahead);
    if (victims.length >= n) return null;
    ahead = nb(ahead, dir);
  }
  if (ahead >= 0 && board[ahead] !== 0) return null; // blocked by own marble behind
  let ejectedFrom = -1;
  for (const v of victims) {
    const to = nb(v, dir);
    shifts.push({ from: v, to });
    if (to < 0) ejectedFrom = v;
  }
  return { shifts, pushed: victims.length, ejectedFrom, inline: true };
}

export function applyEffect(board: Board, effect: MoveEffect): Board {
  const next = board.slice();
  const values = effect.shifts.map((s) => board[s.from]);
  for (const s of effect.shifts) next[s.from] = 0;
  effect.shifts.forEach((s, k) => {
    if (s.to >= 0) next[s.to] = values[k];
  });
  return next;
}

export interface LegalMove extends Move {
  effect: MoveEffect;
}

/** Every selection (1–3 marbles in a line) a player could pick. */
export function selections(board: Board, player: Player): number[][] {
  const own = PIECE[player];
  const out: number[][] = [];
  for (let i = 0; i < CELL_COUNT; i++) {
    if (board[i] !== own) continue;
    out.push([i]);
    for (let d = 0; d < 3; d++) {
      const j = nb(i, d);
      if (j < 0 || board[j] !== own) continue;
      out.push(i < j ? [i, j] : [j, i]);
      const k = nb(j, d);
      if (k >= 0 && board[k] === own) out.push([i, j, k].sort((a, b) => a - b));
    }
  }
  return out;
}

export function legalMoves(board: Board, player: Player): LegalMove[] {
  const out: LegalMove[] = [];
  for (const cells of selections(board, player)) {
    for (let dir = 0; dir < 6; dir++) {
      const effect = moveEffect(board, cells, dir, player);
      if (effect) out.push({ cells, dir, effect });
    }
  }
  return out;
}

/** Legal moves for a specific selection, keyed by direction. */
export function movesForSelection(board: Board, cells: number[], player: Player): LegalMove[] {
  if (!isValidSelection(board, cells, player)) return [];
  const out: LegalMove[] = [];
  for (let dir = 0; dir < 6; dir++) {
    const effect = moveEffect(board, cells, dir, player);
    if (effect) out.push({ cells, dir, effect });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Game state
// ---------------------------------------------------------------------------

export type GameResult =
  | { kind: "capture"; winner: Player }
  | { kind: "resign"; winner: Player }
  | { kind: "draw"; reason: "agreement" | "quiet" | "stalemate" };

export interface MoveRecord extends Move {
  player: Player;
  effect: MoveEffect;
  notation: string;
}

export interface GameState {
  layout: LayoutId;
  board: Board;
  /** Marble id per cell (-1 when empty) so the UI can animate the same marble between cells. */
  ids: Int16Array;
  turn: Player;
  /** Marbles each colour has lost. */
  lost: Record<Player, number>;
  ply: number;
  quietPlies: number;
  result: GameResult | null;
  history: MoveRecord[];
}

export function createGame(layout: LayoutId = "classic"): GameState {
  const board = createBoard(layout);
  const ids = new Int16Array(CELL_COUNT).fill(-1);
  let id = 0;
  for (let i = 0; i < CELL_COUNT; i++) if (board[i]) ids[i] = id++;
  return {
    layout,
    board,
    ids,
    turn: "black",
    lost: { black: 0, white: 0 },
    ply: 0,
    quietPlies: 0,
    result: null,
    history: [],
  };
}

export function notate(cells: number[], dir: number, effect: MoveEffect): string {
  const labels = [...cells].sort((a, b) => a - b).map(cellLabel).join("");
  const suffix = effect.ejectedFrom >= 0 ? " ✕" : effect.pushed > 0 ? " ⇥" : "";
  return `${labels} ${DIR_ARROWS[dir]}${suffix}`;
}

/** Validates and plays a move. Returns null for any illegal or malformed move. */
export function playMove(state: GameState, move: Move): GameState | null {
  if (state.result) return null;
  if (!Array.isArray(move.cells) || !Number.isInteger(move.dir) || move.dir < 0 || move.dir > 5) return null;
  const cells = [...move.cells].sort((a, b) => a - b);
  if (!isValidSelection(state.board, cells, state.turn)) return null;
  const effect = moveEffect(state.board, cells, move.dir, state.turn);
  if (!effect) return null;

  const board = applyEffect(state.board, effect);
  const ids = state.ids.slice();
  const movedIds = effect.shifts.map((s) => state.ids[s.from]);
  for (const s of effect.shifts) ids[s.from] = -1;
  effect.shifts.forEach((s, k) => {
    if (s.to >= 0) ids[s.to] = movedIds[k];
  });

  const victim = opponentOf(state.turn);
  const lost = { ...state.lost };
  if (effect.ejectedFrom >= 0) lost[victim] += 1;
  const quietPlies = effect.ejectedFrom >= 0 ? 0 : state.quietPlies + 1;

  const record: MoveRecord = { cells, dir: move.dir, player: state.turn, effect, notation: notate(cells, move.dir, effect) };

  let result: GameResult | null = null;
  if (lost[victim] >= CAPTURES_TO_WIN) result = { kind: "capture", winner: state.turn };
  else if (quietPlies >= QUIET_PLY_LIMIT) result = { kind: "draw", reason: "quiet" };
  else if (legalMoves(board, victim).length === 0) result = { kind: "draw", reason: "stalemate" };

  return {
    ...state,
    board,
    ids,
    turn: victim,
    lost,
    ply: state.ply + 1,
    quietPlies,
    result,
    history: [...state.history, record],
  };
}

export function resign(state: GameState, who: Player): GameState {
  if (state.result) return state;
  return { ...state, result: { kind: "resign", winner: opponentOf(who) } };
}

export function agreeDraw(state: GameState): GameState {
  if (state.result) return state;
  return { ...state, result: { kind: "draw", reason: "agreement" } };
}

/** Rebuild a game from a move list, rejecting anything illegal. Used for online sync. */
export function replay(layout: LayoutId, moves: Move[]): GameState | null {
  let s = createGame(layout);
  for (const m of moves) {
    const next = playMove(s, m);
    if (!next) return null;
    s = next;
  }
  return s;
}

export function isLayoutId(v: unknown): v is LayoutId {
  return v === "classic" || v === "split" || v === "crown";
}

export function resultText(result: GameResult): string {
  switch (result.kind) {
    case "capture":
      return `${PLAYER_NAME[result.winner]} pushed six marbles off`;
    case "resign":
      return `${PLAYER_NAME[opponentOf(result.winner)]} resigned`;
    case "draw":
      return result.reason === "agreement"
        ? "Draw by agreement"
        : result.reason === "quiet"
          ? `Draw: ${QUIET_PLY_LIMIT} turns without a capture`
          : "Draw: no legal moves";
  }
}
