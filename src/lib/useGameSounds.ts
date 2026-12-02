"use client";

import { useEffect, useRef } from "react";
import type { GameState, Player } from "./engine";
import { play, vibrate } from "./sound";

/** Plays move/push/eject/game-over sounds whenever the game advances. */
export function useGameSounds(game: GameState, perspective: Player | null) {
  const prevPly = useRef(game.ply);
  const prevResult = useRef(game.result);

  useEffect(() => {
    if (game.ply > prevPly.current) {
      const last = game.history[game.history.length - 1];
      if (last) {
        if (last.effect.ejectedFrom >= 0) {
          play("eject");
          vibrate([18, 40, 30]);
        } else if (last.effect.pushed > 0) {
          play("push");
          vibrate(12);
        } else play("move");
      }
    }
    prevPly.current = game.ply;
  }, [game.ply, game.history]);

  useEffect(() => {
    if (game.result && !prevResult.current) {
      const r = game.result;
      const lost = perspective && r.kind !== "draw" && r.winner !== perspective;
      setTimeout(() => play(lost ? "lose" : "win"), 350);
    }
    prevResult.current = game.result;
  }, [game.result, perspective]);
}
