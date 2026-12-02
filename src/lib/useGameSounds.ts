"use client";

import { useEffect, useRef } from "react";
import type { GameState, Player } from "./engine";
import { play, vibrate } from "./sound";

/**
 * Plays move/push/eject/game-over sounds when the game advances by one move or ends live.
 * Jumps of several moves (restoring a saved game, online resync, undo) stay silent.
 */
export function useGameSounds(game: GameState, perspective: Player | null) {
  const prev = useRef({ ply: game.ply, result: game.result });

  useEffect(() => {
    const before = prev.current;
    prev.current = { ply: game.ply, result: game.result };
    const oneMove = game.ply === before.ply + 1;

    if (oneMove) {
      const last = game.history[game.history.length - 1];
      if (last?.effect.ejectedFrom >= 0) {
        play("eject");
        vibrate([18, 40, 30]);
      } else if (last?.effect.pushed) {
        play("push");
        vibrate(12);
      } else if (last) play("move");
    }

    const endedLive = game.result && !before.result && (oneMove || game.ply === before.ply);
    if (endedLive) {
      const r = game.result!;
      const lost = perspective && r.kind !== "draw" && r.winner !== perspective;
      const t = setTimeout(() => play(lost ? "lose" : "win"), 350);
      return () => clearTimeout(t);
    }
  }, [game, perspective]);
}
