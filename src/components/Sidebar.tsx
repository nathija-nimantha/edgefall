"use client";

import { useGame } from "@/lib/GameContext";
import { Player } from "@/lib/abaloneEngine";

function CapturedMarbles({ color, count }: { color: Player; count: number }) {
  const isBlack = color === "black";
  return (
    <div className="flex gap-1.5 flex-wrap">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="w-6 h-6 rounded-full"
          style={{
            background: isBlack
              ? "radial-gradient(circle at 35% 30%, #555, #1a1a1a 60%, #000)"
              : "radial-gradient(circle at 35% 30%, #fff, #e8e8e8 40%, #bbb)",
            boxShadow: isBlack
              ? "inset 0 -2px 4px rgba(0,0,0,0.6), 0 2px 4px rgba(0,0,0,0.4)"
              : "inset 0 -2px 4px rgba(0,0,0,0.1), inset 0 2px 4px rgba(255,255,255,0.8), 0 2px 4px rgba(0,0,0,0.2)",
          }}
        />
      ))}
      {Array.from({ length: 6 - count }).map((_, i) => (
        <div
          key={`empty-${i}`}
          className="w-6 h-6 rounded-full border border-gray-600/30"
          style={{
            background: "radial-gradient(circle at 40% 40%, #2a2a2a, #151515)",
          }}
        />
      ))}
    </div>
  );
}

export default function Sidebar() {
  const { state, dispatch } = useGame();
  const { gameState, localPlayer } = state;

  const handleOfferDraw = () => {
    if (localPlayer && !gameState.winner) {
      dispatch({ type: "OFFER_DRAW", player: localPlayer });
    }
  };

  return (
    <div className="bg-gray-900/80 backdrop-blur-sm rounded-2xl p-5 w-64 border border-gray-700/50 flex flex-col gap-5">
      {/* Turn indicator */}
      <div className="text-center">
        {gameState.winner ? (
          <div className="text-lg font-bold text-amber-400">
            {gameState.winner === "black" ? "Black" : "White"} Wins!
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2">
            <div
              className="w-4 h-4 rounded-full"
              style={{
                background:
                  gameState.currentPlayer === "black"
                    ? "radial-gradient(circle at 35% 30%, #555, #000)"
                    : "radial-gradient(circle at 35% 30%, #fff, #bbb)",
                boxShadow: "0 0 8px rgba(59,130,246,0.5)",
              }}
            />
            <span className="text-gray-200 font-medium">
              {gameState.currentPlayer === localPlayer
                ? "Your Turn"
                : `${gameState.currentPlayer === "black" ? "Black" : "White"}'s Turn`}
            </span>
          </div>
        )}
      </div>

      {/* You are playing as */}
      {localPlayer && (
        <div className="text-center text-sm text-gray-400">
          You are{" "}
          <span className={localPlayer === "black" ? "text-gray-200 font-semibold" : "text-white font-semibold"}>
            {localPlayer === "black" ? "Black" : "White"}
          </span>
        </div>
      )}

      {/* Score */}
      <div className="space-y-3">
        <div>
          <div className="text-sm text-gray-400 mb-1.5 flex items-center justify-between">
            <span>Captured Black</span>
            <span className="text-gray-300 font-mono">{gameState.capturedBlack}/6</span>
          </div>
          <CapturedMarbles color="black" count={gameState.capturedBlack} />
        </div>
        <div>
          <div className="text-sm text-gray-400 mb-1.5 flex items-center justify-between">
            <span>Captured White</span>
            <span className="text-gray-300 font-mono">{gameState.capturedWhite}/6</span>
          </div>
          <CapturedMarbles color="white" count={gameState.capturedWhite} />
        </div>
      </div>

      {/* Draw controls */}
      {!gameState.winner && (
        <div className="border-t border-gray-700/50 pt-3">
          {gameState.drawOfferedBy && gameState.drawOfferedBy !== localPlayer ? (
            <div className="space-y-2">
              <p className="text-sm text-amber-400">Opponent offers a draw</p>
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
            <p className="text-sm text-gray-400 text-center">Draw offered, waiting...</p>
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
        <p>Click to select marbles (up to 3)</p>
        <p>Click highlighted cells to move</p>
        <p>Click selected marble to deselect</p>
      </div>
    </div>
  );
}
