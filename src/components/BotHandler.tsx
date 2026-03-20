"use client";

import { useEffect, useRef } from "react";
import { useGame } from "@/lib/GameContext";
import { getBotMove } from "@/lib/botEngine";
import { Player } from "@/lib/abaloneEngine";

interface BotHandlerProps {
  botPlayer: Player;
}

export default function BotHandler({ botPlayer }: BotHandlerProps) {
  const { state, dispatch } = useGame();
  const thinkingRef = useRef(false);

  useEffect(() => {
    const { gameState } = state;

    if (gameState.currentPlayer !== botPlayer) return;
    if (gameState.winner) return;
    if (thinkingRef.current) return;

    thinkingRef.current = true;

    // Delay so the move feels natural and prior animations complete
    const timer = setTimeout(() => {
      const move = getBotMove(gameState, botPlayer);

      if (move) {
        dispatch({
          type: "BOT_MOVE",
          marbles: move.marbles,
          direction: move.direction,
        });
      }
      thinkingRef.current = false;
    }, 900);

    return () => {
      clearTimeout(timer);
      thinkingRef.current = false;
    };
  }, [state.gameState.currentPlayer, state.gameState.winner, botPlayer, dispatch, state]);

  return null;
}
