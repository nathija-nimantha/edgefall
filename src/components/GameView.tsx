"use client";

import Board from "./Board";
import Sidebar from "./Sidebar";
import MultiplayerHandler from "./MultiplayerHandler";
import { useGame } from "@/lib/GameContext";

interface GameViewProps {
  roomId: string;
  isLocal?: boolean;
}

export default function GameView({ roomId, isLocal }: GameViewProps) {
  const { state } = useGame();

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-950 via-gray-900 to-gray-950 flex flex-col items-center justify-center p-4 gap-6">
      {!isLocal && <MultiplayerHandler roomId={roomId} />}

      {/* Waiting for opponent */}
      {!isLocal && !state.gameStarted && (
        <div className="bg-gray-800/80 backdrop-blur-sm rounded-xl p-6 text-center max-w-md border border-gray-700/50">
          <div className="animate-pulse text-amber-400 text-lg font-medium mb-2">
            Waiting for opponent...
          </div>
          <p className="text-gray-400 text-sm mb-4">
            Share this link with a friend:
          </p>
          <ShareLink />
          <p className="text-gray-500 text-xs mt-3">
            You are playing as{" "}
            <span className="font-semibold text-gray-300">
              {state.localPlayer === "black" ? "Black" : "White"}
            </span>
          </p>
        </div>
      )}

      {(state.gameStarted || isLocal) && (
        <div className="flex flex-col lg:flex-row items-center lg:items-start gap-6">
          <Board />
          <Sidebar />
        </div>
      )}
    </div>
  );
}

function ShareLink() {
  if (typeof window === "undefined") return null;
  return (
    <div
      className="bg-gray-900 rounded-lg p-3 text-sm text-gray-300 break-all font-mono select-all cursor-pointer hover:bg-gray-800 transition-colors"
      onClick={() => navigator.clipboard.writeText(window.location.href)}
      title="Click to copy"
    >
      {window.location.href}
    </div>
  );
}
