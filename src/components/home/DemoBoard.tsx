"use client";

import { useEffect, useState } from "react";
import { Board } from "@/components/board/Board";
import { createGame, playMove, type GameState } from "@/lib/engine";
import { chooseMove } from "@/lib/bot";

/** An ambient bot-vs-bot match that plays itself on the landing page. */
export function DemoBoard() {
  const [game, setGame] = useState<GameState>(() => createGame());

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const timer = setInterval(() => {
      if (document.hidden) return;
      setGame((g) => {
        if (g.result || g.ply > 140) return createGame(g.layout === "classic" ? "split" : "classic");
        const move = chooseMove({ board: Array.from(g.board), side: g.turn, level: "easy" });
        return (move && playMove(g, move)) || createGame();
      });
    }, 1500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative">
      <Board game={game} decorative label="A demo game playing itself" />
      <div className="pointer-events-none absolute -bottom-1 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full border border-line bg-surface/80 px-3 py-1 text-[0.7rem] font-medium uppercase tracking-[0.16em] text-muted backdrop-blur">
        <span className="size-1.5 animate-pulse rounded-full bg-ember" />
        Live demo · {game.lost.black}–{game.lost.white}
      </div>
    </div>
  );
}
