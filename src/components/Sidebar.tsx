"use client";

import { useGame } from "@/lib/GameContext";
import { motion, AnimatePresence } from "framer-motion";

export default function Sidebar() {
  const { state, dispatch } = useGame();
  const { gameState, localPlayer, gameMode } = state;

  const handleOfferDraw = () => {
    if (localPlayer && !gameState.winner) {
      dispatch({ type: "OFFER_DRAW", player: localPlayer });
    }
  };

  return (
    <div className="bg-gray-900/80 backdrop-blur-sm rounded-2xl p-5 w-60 border border-gray-700/50 flex flex-col gap-4">
      {/* Turn indicator */}
      <AnimatePresence mode="wait">
        <motion.div
          key={gameState.winner ? "winner" : gameState.currentPlayer}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          className="text-center"
        >
          {gameState.winner ? (
            <div className="text-lg font-bold text-amber-400">
              {gameState.winner === "black" ? "Black" : "White"} Wins!
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2.5">
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                className="w-5 h-5 rounded-full"
                style={{
                  background:
                    gameState.currentPlayer === "black"
                      ? "radial-gradient(circle at 32% 28%, #555, #000)"
                      : "radial-gradient(circle at 32% 28%, #fff, #aaa)",
                  boxShadow:
                    "0 0 10px rgba(59,130,246,0.6), 0 2px 4px rgba(0,0,0,0.3)",
                }}
              />
              <span className="text-gray-200 font-medium">
                {gameState.currentPlayer === localPlayer
                  ? "Your Turn"
                  : `${gameState.currentPlayer === "black" ? "Black" : "White"}'s Turn`}
              </span>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Player badge */}
      {localPlayer && (
        <div className="text-center text-sm text-gray-400">
          You are{" "}
          <span className="font-semibold text-gray-200">
            {localPlayer === "black" ? "Black" : "White"}
          </span>
        </div>
      )}

      {/* Score bars */}
      <div className="space-y-2">
        <ScoreBar
          label="Black captured"
          count={gameState.capturedBlack}
          max={6}
          color="black"
        />
        <ScoreBar
          label="White captured"
          count={gameState.capturedWhite}
          max={6}
          color="white"
        />
      </div>

      {/* Draw / Resign controls */}
      {!gameState.winner && (
        <div className="border-t border-gray-700/50 pt-3">
          {gameMode === "local" || gameMode === "bot" ? (
            <button
              onClick={handleOfferDraw}
              className="w-full px-3 py-1.5 bg-red-700/60 hover:bg-red-700 rounded text-sm text-gray-200 transition-colors"
            >
              Resign
            </button>
          ) : gameState.drawOfferedBy &&
            gameState.drawOfferedBy !== localPlayer ? (
            <div className="space-y-2">
              <p className="text-sm text-amber-400 text-center">
                Opponent offers a draw
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => dispatch({ type: "ACCEPT_DRAW" })}
                  className="flex-1 px-3 py-1.5 bg-green-600/80 hover:bg-green-600 rounded text-sm text-white transition-colors"
                >
                  Accept
                </button>
                <button
                  onClick={() =>
                    dispatch({
                      type: "SET_GAME_STATE",
                      state: { ...gameState, drawOfferedBy: null },
                    })
                  }
                  className="flex-1 px-3 py-1.5 bg-red-600/80 hover:bg-red-600 rounded text-sm text-white transition-colors"
                >
                  Decline
                </button>
              </div>
            </div>
          ) : gameState.drawOfferedBy === localPlayer ? (
            <p className="text-sm text-gray-400 text-center">
              Draw offered, waiting...
            </p>
          ) : (
            <button
              onClick={handleOfferDraw}
              className="w-full px-3 py-1.5 bg-gray-700/60 hover:bg-gray-700 rounded text-sm text-gray-300 transition-colors"
            >
              Offer Draw
            </button>
          )}
        </div>
      )}

      {/* Instructions */}
      <div className="border-t border-gray-700/50 pt-3 text-xs text-gray-500 space-y-1">
        <p>Click marbles to select (up to 3)</p>
        <p>Click green targets to move</p>
        <p>Red targets push opponents</p>
      </div>
    </div>
  );
}

function ScoreBar({
  label,
  count,
  max,
  color,
}: {
  label: string;
  count: number;
  max: number;
  color: "black" | "white";
}) {
  const pct = (count / max) * 100;
  return (
    <div>
      <div className="flex justify-between text-xs text-gray-400 mb-1">
        <span>{label}</span>
        <span className="font-mono text-gray-300">
          {count}/{max}
        </span>
      </div>
      <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          initial={false}
          animate={{ width: `${pct}%` }}
          transition={{ type: "spring", stiffness: 200, damping: 20 }}
          style={{
            background:
              color === "black"
                ? "linear-gradient(90deg, #444, #222)"
                : "linear-gradient(90deg, #ddd, #999)",
            boxShadow:
              color === "black"
                ? "0 0 6px rgba(100,100,100,0.3)"
                : "0 0 6px rgba(255,255,255,0.3)",
          }}
        />
      </div>
    </div>
  );
}
