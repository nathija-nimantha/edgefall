"use client";

import { useMemo } from "react";
import { useGame } from "@/lib/GameContext";
import {
  generateBoardPositions,
  coordKey,
  coordEqual,
  Coord,
} from "@/lib/abaloneEngine";
import { hexToPixel, getBoardBounds } from "@/lib/hexUtils";
import Marble from "./Marble";

const HEX_SIZE = 38; // pixels per hex unit

export default function Board() {
  const { state, selectMarble, makeMove } = useGame();
  const { gameState, selection, localPlayer } = state;
  const positions = useMemo(() => generateBoardPositions(), []);
  const bounds = useMemo(() => getBoardBounds(HEX_SIZE), []);

  const isMyTurn = gameState.currentPlayer === localPlayer && !gameState.winner;

  const handleCellClick = (coord: Coord) => {
    const cellState = gameState.board.get(coordKey(coord));

    // If clicking a valid target, make the move
    const target = selection.validTargets.find((t) => coordEqual(t.target, coord));
    if (target) {
      makeMove(target.direction);
      return;
    }

    // If clicking own marble, select/deselect
    if (cellState === localPlayer && isMyTurn) {
      selectMarble(coord);
      return;
    }
  };

  // Offset to center the board in the container
  const offsetX = -bounds.minX;
  const offsetY = -bounds.minY;

  return (
    <div className="relative select-none" style={{ width: bounds.width, height: bounds.height }}>
      {/* Board background with wood texture */}
      <div
        className="absolute inset-0 rounded-3xl"
        style={{
          background: `
            radial-gradient(ellipse at 50% 50%, #4a3728 0%, #2d1f14 60%, #1a120b 100%)
          `,
          boxShadow: `
            inset 0 0 60px rgba(0,0,0,0.5),
            0 8px 32px rgba(0,0,0,0.6),
            0 2px 8px rgba(0,0,0,0.4)
          `,
        }}
      />

      {/* Board edge ring */}
      <div
        className="absolute rounded-3xl pointer-events-none"
        style={{
          inset: 2,
          border: "2px solid rgba(255,220,180,0.15)",
          borderRadius: "1.5rem",
        }}
      />

      {/* Render cells */}
      {positions.map((pos) => {
        const { x, y } = hexToPixel(pos, HEX_SIZE);
        const px = x + offsetX;
        const py = y + offsetY;
        const key = coordKey(pos);
        const cellState = gameState.board.get(key);

        const isSelected = selection.marbles.some((m) => coordEqual(m, pos));
        const validTarget = selection.validTargets.find((t) =>
          coordEqual(t.target, pos)
        );
        const isValidTarget = !!validTarget;
        const isPushTarget = validTarget?.isPush ?? false;

        return (
          <Marble
            key={key}
            color={cellState ?? null}
            x={px}
            y={py}
            size={HEX_SIZE}
            isSelected={isSelected}
            isValidTarget={isValidTarget && !cellState}
            isPushTarget={isPushTarget}
            onClick={() => handleCellClick(pos)}
            isDivot={true}
          />
        );
      })}
    </div>
  );
}
