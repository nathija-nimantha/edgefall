"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { GameProvider, useGame } from "@/lib/GameContext";
import GameView from "@/components/GameView";
import BotHandler from "@/components/BotHandler";

export default function Home() {
  const router = useRouter();
  const [mode, setMode] = useState<"menu" | "local" | "bot">("menu");

  const createRoom = () => {
    const roomId = Math.random().toString(36).slice(2, 8);
    router.push(`/game/${roomId}`);
  };

  if (mode === "bot") {
    return (
      <GameProvider>
        <BotGame onBack={() => setMode("menu")} />
      </GameProvider>
    );
  }

  if (mode === "local") {
    return (
      <GameProvider>
        <LocalGame onBack={() => setMode("menu")} />
      </GameProvider>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-950 via-gray-900 to-gray-950 flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-8 text-center">
        <div>
          <h1 className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-400 mb-2">
            Abalone
          </h1>
          <p className="text-gray-400">The classic marble strategy game</p>
        </div>

        <div className="flex justify-center gap-3">
          {[...Array(3)].map((_, i) => (
            <div
              key={`b${i}`}
              className="w-10 h-10 rounded-full"
              style={{
                background: "radial-gradient(circle at 35% 30%, #555, #1a1a1a 60%, #000)",
                boxShadow:
                  "inset 0 -3px 6px rgba(0,0,0,0.6), inset 0 3px 8px rgba(255,255,255,0.15), 0 4px 8px rgba(0,0,0,0.5)",
              }}
            />
          ))}
          <div className="w-2" />
          {[...Array(3)].map((_, i) => (
            <div
              key={`w${i}`}
              className="w-10 h-10 rounded-full"
              style={{
                background: "radial-gradient(circle at 35% 30%, #fff, #e8e8e8 40%, #bbb 80%, #999)",
                boxShadow:
                  "inset 0 -3px 6px rgba(0,0,0,0.15), inset 0 3px 8px rgba(255,255,255,0.9), 0 4px 8px rgba(0,0,0,0.3)",
              }}
            />
          ))}
        </div>

        <div className="space-y-3">
          <button
            onClick={createRoom}
            className="w-full py-4 px-6 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white rounded-xl font-semibold text-lg transition-all shadow-lg hover:shadow-amber-900/30 active:scale-[0.98]"
          >
            Play Online
          </button>
          <button
            onClick={() => setMode("bot")}
            className="w-full py-4 px-6 bg-gradient-to-r from-emerald-700 to-emerald-800 hover:from-emerald-600 hover:to-emerald-700 text-white rounded-xl font-semibold text-lg transition-all shadow-lg hover:shadow-emerald-900/30 active:scale-[0.98]"
          >
            Play vs Bot
          </button>
          <button
            onClick={() => setMode("local")}
            className="w-full py-4 px-6 bg-gray-800/80 hover:bg-gray-700/80 text-gray-200 rounded-xl font-semibold text-lg transition-all border border-gray-700/50 active:scale-[0.98]"
          >
            Local 2 Player
          </button>
        </div>

        <p className="text-xs text-gray-600">
          Push 6 opponent marbles off the board to win
        </p>
      </div>
    </div>
  );
}

function LocalGame({ onBack }: { onBack: () => void }) {
  return (
    <div className="relative">
      <button
        onClick={onBack}
        className="fixed top-4 left-4 z-50 px-4 py-2 bg-gray-800/80 hover:bg-gray-700 text-gray-300 rounded-lg text-sm border border-gray-700/50 transition-colors"
      >
        Back
      </button>
      <LocalGameInner />
    </div>
  );
}

function LocalGameInner() {
  const { state, dispatch } = useGame();

  useEffect(() => {
    dispatch({ type: "SET_GAME_MODE", mode: "local" });
    dispatch({ type: "SET_LOCAL_PLAYER", player: state.gameState.currentPlayer });
    dispatch({ type: "SET_GAME_STARTED", started: true });
    dispatch({ type: "SET_OPPONENT_CONNECTED", connected: true });
  }, [state.gameState.currentPlayer, dispatch]);

  return <GameView roomId="local" isLocal />;
}

function BotGame({ onBack }: { onBack: () => void }) {
  return (
    <div className="relative">
      <button
        onClick={onBack}
        className="fixed top-4 left-4 z-50 px-4 py-2 bg-gray-800/80 hover:bg-gray-700 text-gray-300 rounded-lg text-sm border border-gray-700/50 transition-colors"
      >
        Back
      </button>
      <BotGameInner />
    </div>
  );
}

function BotGameInner() {
  const { dispatch } = useGame();

  useEffect(() => {
    // Human plays black, bot plays white
    dispatch({ type: "SET_GAME_MODE", mode: "bot" });
    dispatch({ type: "SET_LOCAL_PLAYER", player: "black" });
    dispatch({ type: "SET_GAME_STARTED", started: true });
    dispatch({ type: "SET_OPPONENT_CONNECTED", connected: true });
  }, [dispatch]);

  return (
    <>
      <BotHandler botPlayer="white" />
      <GameView roomId="bot" isLocal />
    </>
  );
}
