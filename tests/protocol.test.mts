import { test } from "node:test";
import assert from "node:assert/strict";
import * as E from "../src/lib/engine.ts";
import {
  ROOM_ID_RE,
  acceptState,
  applyEvent,
  deriveGame,
  newModel,
  newRoomId,
  parseEvent,
  parseState,
  serializeState,
} from "../src/lib/online/protocol.ts";

const A = "p-" + "a".repeat(24);
const B = "p-" + "b".repeat(24);
const X = "p-" + "c".repeat(24);

function seated() {
  const m = { ...newModel(A, "classic"), seats: { black: A, white: B } };
  return { model: m, game: deriveGame(m)! };
}
const firstMove = () => {
  const m = E.legalMoves(E.createBoard(), "black")[0];
  return { name: "move" as const, round: 0, ply: 0, cells: m.cells, dir: m.dir };
};

test("room ids are 12 lowercase alphanumerics", () => {
  for (let i = 0; i < 200; i++) assert.match(newRoomId(), ROOM_ID_RE);
});

test("parseState rejects malformed or hostile payloads", () => {
  assert.equal(parseState(null), null);
  assert.equal(parseState({ v: 2 }), null);
  const good = serializeState(seated().model);
  assert.ok(parseState(good));
  assert.equal(parseState({ ...good, seats: { black: "<script>", white: null } }), null);
  assert.equal(parseState({ ...good, layout: "__proto__" }), null);
  assert.equal(parseState({ ...good, moves: [{ c: [999], d: 0 }] }), null);
  assert.equal(parseState({ ...good, moves: Array(2000).fill({ c: [0], d: 0 }) }), null);
  assert.equal(parseEvent("move", { v: 1, round: 0, ply: 0, cells: [1, 2, 3, 4], dir: 0 }), null);
});

test("only the player whose turn it is can move", () => {
  const { model, game } = seated();
  assert.equal(applyEvent(model, game, B, firstMove()), null, "white moving for black");
  assert.equal(applyEvent(model, game, X, firstMove()), null, "spectator");
  assert.ok(applyEvent(model, game, A, firstMove()));
});

test("illegal or stale moves are rejected", () => {
  const { model, game } = seated();
  assert.equal(applyEvent(model, game, A, { ...firstMove(), cells: [60] }), null);
  assert.equal(applyEvent(model, game, A, { ...firstMove(), ply: 3 }), null);
  assert.equal(applyEvent(model, game, A, { ...firstMove(), round: 1 }), null);
});

test("draws need an offer from the other side", () => {
  const { model, game } = seated();
  assert.equal(applyEvent(model, game, A, { name: "draw", round: 0, action: "accept" }), null);
  const offered = applyEvent(model, game, A, { name: "draw", round: 0, action: "offer" })!;
  assert.equal(applyEvent(offered.model, offered.game, A, { name: "draw", round: 0, action: "accept" }), null, "self-accept");
  const done = applyEvent(offered.model, offered.game, B, { name: "draw", round: 0, action: "accept" })!;
  assert.deepEqual(done.game.result, { kind: "draw", reason: "agreement" });
});

test("rematch swaps colours", () => {
  const { model, game } = seated();
  const over = applyEvent(model, game, B, { name: "resign", round: 0 })!;
  const offer = applyEvent(over.model, over.game, A, { name: "rematch", round: 0, action: "offer" })!;
  const next = applyEvent(offer.model, offer.game, B, { name: "rematch", round: 0, action: "accept" })!;
  assert.deepEqual(next.model.seats, { black: B, white: A });
  assert.equal(next.model.round, 1);
});

test("forged states are refused", () => {
  const { model, game } = seated();
  const played = applyEvent(model, game, A, firstMove())!.model;
  // A spectator can't overwrite the room.
  assert.equal(acceptState(played, { ...played, seats: { black: X, white: B } }, X, A), false);
  // A seated opponent can't roll the game back or resign on our behalf.
  assert.equal(acceptState(played, { ...played, moves: [] }, B, A), false);
  assert.equal(acceptState(played, { ...played, ending: { type: "resign", by: "black" } }, B, A), false);
  // ...but can resign for themselves, or bring us up to date with legal extra moves.
  assert.equal(acceptState(played, { ...played, ending: { type: "resign", by: "white" } }, B, A), true);
});
