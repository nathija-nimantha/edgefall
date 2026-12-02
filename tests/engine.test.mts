import { test } from "node:test";
import assert from "node:assert/strict";
import * as E from "../src/lib/engine.ts";
import { nextSelection } from "../src/lib/selection.ts";

const ix = (q: number, r: number) => E.indexOf(q, r);
const empty = () => new Uint8Array(E.CELL_COUNT);

test("board has 61 cells and every layout starts 14 v 14", () => {
  assert.equal(E.CELL_COUNT, 61);
  for (const l of ["classic", "split", "crown"] as const) {
    const b = E.createBoard(l);
    assert.equal(b.filter((x) => x === 1).length, 14, l);
    assert.equal(b.filter((x) => x === 2).length, 14, l);
    assert.ok(E.legalMoves(b, "black").length > 0, l);
  }
});

test("pushing needs strict numerical superiority", () => {
  const b = empty();
  b[ix(-2, 0)] = 1; b[ix(-1, 0)] = 1; b[ix(0, 0)] = 1; b[ix(1, 0)] = 2; b[ix(2, 0)] = 2;
  const three = E.moveEffect(b, [ix(-2, 0), ix(-1, 0), ix(0, 0)], 0, "black");
  assert.ok(three && three.pushed === 2 && three.ejectedFrom === -1);
  b[ix(-2, 0)] = 0;
  assert.equal(E.moveEffect(b, [ix(-1, 0), ix(0, 0)], 0, "black"), null, "2 v 2");
});

test("pushing off the edge ejects; own marbles never leave", () => {
  let b = empty();
  b[ix(2, 0)] = 1; b[ix(3, 0)] = 1; b[ix(4, 0)] = 2;
  assert.equal(E.moveEffect(b, [ix(2, 0), ix(3, 0)], 0, "black")?.ejectedFrom, ix(4, 0));
  b = empty();
  b[ix(4, 0)] = 1;
  assert.equal(E.moveEffect(b, [ix(4, 0)], 0, "black"), null);
});

test("pushes are blocked by your own marble behind the opponent", () => {
  const b = empty();
  b[ix(-1, 0)] = 1; b[ix(0, 0)] = 1; b[ix(1, 0)] = 2; b[ix(2, 0)] = 1;
  assert.equal(E.moveEffect(b, [ix(-1, 0), ix(0, 0)], 0, "black"), null);
});

test("side-steps need empty destinations and never push", () => {
  const b = empty();
  b[ix(0, 0)] = 1; b[ix(1, 0)] = 1;
  assert.ok(E.moveEffect(b, [ix(0, 0), ix(1, 0)], 5, "black"));
  b[ix(1, 1)] = 2;
  assert.equal(E.moveEffect(b, [ix(0, 0), ix(1, 0)], 5, "black"), null);
});

test("selections must be 1-3 contiguous marbles in a line", () => {
  const b = empty();
  b[ix(0, 0)] = 1; b[ix(1, 0)] = 1; b[ix(2, 0)] = 1; b[ix(1, 1)] = 1;
  assert.ok(E.isValidSelection(b, [ix(0, 0), ix(1, 0), ix(2, 0)], "black"));
  assert.ok(!E.isValidSelection(b, [ix(0, 0), ix(2, 0)], "black"), "gap");
  assert.ok(!E.isValidSelection(b, [ix(0, 0), ix(1, 0), ix(1, 1)], "black"), "bent");
  assert.ok(!E.isValidSelection(b, [ix(0, 0), ix(0, 0)], "black"), "duplicate");
});

test("smart selection fills a one-cell gap", () => {
  const b = empty();
  b[ix(0, 0)] = 1; b[ix(1, 0)] = 1; b[ix(2, 0)] = 1;
  assert.deepEqual(nextSelection(b, [ix(0, 0)], ix(2, 0), "black"), [ix(0, 0), ix(1, 0), ix(2, 0)].sort((a, c) => a - c));
});

test("playMove rejects malformed and out-of-turn input", () => {
  const g = E.createGame();
  assert.equal(E.playMove(g, { cells: [0], dir: 9 }), null);
  assert.equal(E.playMove(g, { cells: [60], dir: 2 }), null, "opponent's marble");
  assert.equal(E.playMove(g, { cells: [-1], dir: 0 }), null);
  assert.equal(E.playMove(g, { cells: [0.5], dir: 0 }), null);
});

test("replay reproduces a long game exactly and ids track occupancy", () => {
  let seed = 3;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let s = E.createGame();
  const moves: E.Move[] = [];
  while (!s.result && s.ply < 400) {
    const lm = E.legalMoves(s.board, s.turn);
    const caps = lm.filter((m) => m.effect.ejectedFrom >= 0);
    const pool = caps.length ? caps : lm;
    const m = pool[Math.floor(rand() * pool.length)];
    moves.push({ cells: m.cells, dir: m.dir });
    s = E.playMove(s, m)!;
  }
  assert.ok(s.result, "game finished");
  const r = E.replay("classic", moves)!;
  assert.deepEqual(Array.from(r.board), Array.from(s.board));
  assert.ok(s.board.every((v, i) => (v === 0) === (s.ids[i] === -1)));
});
