// Edgefall bot: negamax with alpha-beta pruning and iterative deepening.

import {
  type Board,
  CAPTURES_TO_WIN,
  CELL_COUNT,
  type LegalMove,
  MARBLES_PER_SIDE,
  type Move,
  PIECE,
  type Player,
  RING,
  applyEffect,
  legalMoves,
  nb,
  opponentOf,
} from "./engine.ts";

export type BotLevel = "easy" | "medium" | "hard";

export const BOT_LEVELS: Record<BotLevel, { name: string; blurb: string }> = {
  easy: { name: "Easy", blurb: "Loose and forgiving" },
  medium: { name: "Medium", blurb: "Looks two moves ahead" },
  hard: { name: "Hard", blurb: "Deep search, punishes mistakes" },
};

const WIN = 1_000_000;
// Centre is strong, the rim is dangerous.
const RING_VALUE = [36, 28, 18, 4, -26];

function count(board: Board, piece: number): number {
  let n = 0;
  for (let i = 0; i < CELL_COUNT; i++) if (board[i] === piece) n++;
  return n;
}

/**
 * Count rim marbles of `victim` that `attacker` could push off with one inline move:
 * looking inward from the edge, k victim marbles followed by more than k attackers (max 3).
 */
function threats(board: Board, victim: number, attacker: number): number {
  let n = 0;
  for (let i = 0; i < CELL_COUNT; i++) {
    if (board[i] !== victim || RING[i] !== 4) continue;
    for (let d = 0; d < 6; d++) {
      if (nb(i, d) >= 0) continue; // d must point off the board
      const inward = (d + 3) % 6;
      let cur = i;
      let k = 0;
      while (cur >= 0 && board[cur] === victim && k < 3) {
        k++;
        cur = nb(cur, inward);
      }
      let m = 0;
      while (cur >= 0 && board[cur] === attacker && m < 3) {
        m++;
        cur = nb(cur, inward);
      }
      if (m > k) {
        n++;
        break;
      }
    }
  }
  return n;
}

/** Static evaluation from the point of view of `me`, who is about to move. */
export function evaluate(board: Board, me: Player): number {
  const mine = PIECE[me];
  const theirs = PIECE[opponentOf(me)];
  let score = 0;
  let myCount = 0;
  let theirCount = 0;
  for (let i = 0; i < CELL_COUNT; i++) {
    const v = board[i];
    if (v === 0) continue;
    const sign = v === mine ? 1 : -1;
    if (v === mine) myCount++;
    else theirCount++;
    score += sign * RING_VALUE[RING[i]];
    // Cohesion: friendly neighbours, counted once per pair direction.
    for (let d = 0; d < 3; d++) {
      const j = nb(i, d);
      if (j >= 0 && board[j] === v) score += sign * 6;
    }
  }
  score += (MARBLES_PER_SIDE - theirCount - (MARBLES_PER_SIDE - myCount)) * 1000;
  // The side to move can cash in a threat right away; the other side's threats can still be parried.
  score += threats(board, theirs, mine) * 160;
  score -= threats(board, mine, theirs) * 90;
  return score;
}

function isLost(board: Board, p: Player): boolean {
  return MARBLES_PER_SIDE - count(board, PIECE[p]) >= CAPTURES_TO_WIN;
}

function ordered(moves: LegalMove[]): LegalMove[] {
  const key = (m: LegalMove) =>
    (m.effect.ejectedFrom >= 0 ? 10_000 : 0) + m.effect.pushed * 500 + m.cells.length * 10;
  return moves.sort((a, b) => key(b) - key(a));
}

interface SearchCtx {
  deadline: number;
  nodes: number;
  aborted: boolean;
}

function negamax(board: Board, side: Player, depth: number, alpha: number, beta: number, ctx: SearchCtx): number {
  if ((++ctx.nodes & 1023) === 0 && performance.now() > ctx.deadline) ctx.aborted = true;
  if (ctx.aborted) return 0;
  if (isLost(board, side)) return -WIN - depth;
  if (depth === 0) return evaluate(board, side);
  const moves = legalMoves(board, side);
  if (moves.length === 0) return 0;
  let best = -Infinity;
  for (const m of ordered(moves)) {
    const score = -negamax(applyEffect(board, m.effect), opponentOf(side), depth - 1, -beta, -alpha, ctx);
    if (score > best) best = score;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

export interface BotRequest {
  board: number[];
  side: Player;
  level: BotLevel;
  /** Overrides the level's search depth (testing/tuning). */
  depth?: number;
}

/** Choose a move. `random` is injectable for tests and for the demo board. */
export function chooseMove(req: BotRequest, random: () => number = Math.random): Move | null {
  const board = Uint8Array.from(req.board);
  const side = req.side;
  const root = ordered(legalMoves(board, side));
  if (root.length === 0) return null;
  const pick = (m: LegalMove): Move => ({ cells: m.cells, dir: m.dir });

  if (req.level === "easy") {
    // One-ply greedy with heavy noise, and it sometimes misses a capture.
    if (random() < 0.2) return pick(root[Math.floor(random() * root.length)]);
    let best = root[0];
    let bestScore = -Infinity;
    for (const m of root) {
      const s = evaluate(applyEffect(board, m.effect), side) + (random() - 0.5) * 220;
      if (s > bestScore) {
        bestScore = s;
        best = m;
      }
    }
    return pick(best);
  }

  const maxDepth = req.depth ?? (req.level === "medium" ? 2 : 3);
  const budgetMs = req.level === "medium" ? 600 : 1800;
  const ctx: SearchCtx = { deadline: performance.now() + budgetMs, nodes: 0, aborted: false };
  let bestMove = root[0];
  let rootOrder = root;

  for (let depth = 1; depth <= maxDepth; depth++) {
    const scored: { m: LegalMove; s: number }[] = [];
    let alpha = -Infinity;
    for (const m of rootOrder) {
      const s = -negamax(applyEffect(board, m.effect), opponentOf(side), depth - 1, -Infinity, -alpha, ctx);
      if (ctx.aborted) break;
      scored.push({ m, s });
      if (s > alpha) alpha = s;
    }
    if (ctx.aborted && scored.length === 0) break;
    scored.sort((a, b) => b.s - a.s);
    // Medium plays a little loosely among near-equal moves.
    const slack = req.level === "medium" ? 25 : 0;
    const top = scored.filter((x) => x.s >= scored[0].s - slack);
    bestMove = top[Math.floor(random() * top.length)].m;
    if (ctx.aborted) break;
    rootOrder = [...scored.map((x) => x.m), ...rootOrder.filter((m) => !scored.some((x) => x.m === m))];
  }
  return pick(bestMove);
}
