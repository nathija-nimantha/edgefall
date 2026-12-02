import { test } from "node:test";
import assert from "node:assert/strict";
import * as E from "../src/lib/engine.ts";
import { restoreGame, serializeGame } from "../src/lib/savedGame.ts";
import { learnHref, safeReturnPath } from "../src/lib/returnPath.ts";

function playSome(n: number) {
  let g = E.createGame("split");
  for (let i = 0; i < n; i++) g = E.playMove(g, E.legalMoves(g.board, g.turn)[i % 7])!;
  return g;
}

test("saved games round-trip, including resignations", () => {
  const g = playSome(9);
  const back = restoreGame(JSON.parse(JSON.stringify(serializeGame(g))), "split")!;
  assert.deepEqual(Array.from(back.board), Array.from(g.board));
  assert.equal(back.turn, g.turn);
  const resigned = E.resign(g, "white");
  assert.deepEqual(restoreGame(serializeGame(resigned), "split")!.result, resigned.result);
});

test("tampered or foreign saves are ignored", () => {
  const saved = serializeGame(playSome(4));
  assert.equal(restoreGame(saved, "classic"), null, "different layout");
  assert.equal(restoreGame({ ...saved, moves: [{ c: [60], d: 0 }] }, "split"), null, "illegal move");
  assert.equal(restoreGame({ ...saved, moves: [{ c: "0", d: 0 }] }, "split"), null, "bad shape");
  assert.equal(restoreGame({ ...saved, resigned: "nobody" }, "split"), null);
  assert.equal(restoreGame(null, "split"), null);
});

test("only in-app game paths are accepted as return targets", () => {
  for (const ok of ["/play/bot?level=hard&side=black&layout=classic", "/play/local?layout=crown", "/play/local", "/room/abcdefghijkl"]) {
    assert.equal(safeReturnPath(ok), ok);
  }
  for (const bad of [
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "/room/abc",
    "/play/bot?x=<script>",
    "/learn",
    "/play/bot/../../x",
    null,
  ]) {
    assert.equal(safeReturnPath(bad), null, String(bad));
  }
  assert.equal(learnHref("//evil.example"), "/learn");
  assert.equal(learnHref("/play/local?layout=crown"), "/learn?from=%2Fplay%2Flocal%3Flayout%3Dcrown");
});
