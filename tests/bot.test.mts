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

test("medium beats easy", () => {
  let g = E.createGame();
  while (!g.result && g.ply < 300) {
    const level: BotLevel = g.turn === "black" ? "medium" : "easy";
    g = E.playMove(g, chooseMove({ board: Array.from(g.board), side: g.turn, level })!)!;
  }
  assert.ok(g.lost.white > g.lost.black, `medium should be ahead: ${JSON.stringify(g.lost)}`);
});
