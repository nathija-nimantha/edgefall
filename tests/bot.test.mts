import { test } from "node:test";
import assert from "node:assert/strict";
import * as E from "../src/lib/engine.ts";
import { chooseMove, type BotLevel } from "../src/lib/bot.ts";

test("every bot level returns legal moves", () => {
  for (const level of ["easy", "medium", "hard"] as BotLevel[]) {
    let g = E.createGame();
    for (let i = 0; i < 6; i++) {
      const m = chooseMove({ board: Array.from(g.board), side: g.turn, level });
      assert.ok(m, level);
      const next = E.playMove(g, m!);
      assert.ok(next, `${level} produced an illegal move`);
      g = next!;
    }
  }
});

/** Small seeded PRNG (mulberry32) so bot matches are reproducible. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// One game is noisy (about 1 in 8 ends in a capture-less draw), so judge a fixed set of seeded games.
test("medium beats easy over a seeded match", () => {
  let mediumWins = 0;
  let easyWins = 0;
  let mediumCaptures = 0;
  let easyCaptures = 0;
  for (let seed = 1; seed <= 8; seed++) {
    const random = seeded(seed);
    const medium: E.Player = seed % 2 ? "black" : "white";
    let g = E.createGame();
    while (!g.result && g.ply < 300) {
      const level: BotLevel = g.turn === medium ? "medium" : "easy";
      g = E.playMove(g, chooseMove({ board: Array.from(g.board), side: g.turn, level }, random)!)!;
    }
    const easy = E.opponentOf(medium);
    mediumCaptures += g.lost[easy];
    easyCaptures += g.lost[medium];
    if (g.result?.kind !== "draw") {
      if (g.result?.winner === medium) mediumWins++;
      else easyWins++;
    }
  }
  const summary = JSON.stringify({ mediumWins, easyWins, mediumCaptures, easyCaptures });
  assert.ok(mediumWins > easyWins, `medium should win more games: ${summary}`);
  assert.ok(mediumCaptures > easyCaptures, `medium should capture more: ${summary}`);
});
