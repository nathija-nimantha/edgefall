"use client";

import { useMemo, useState, useCallback } from "react";
import { AnimatePresence } from "framer-motion";
import { useGame } from "@/lib/GameContext";
import {
  generateBoardPositions,
  coordKey,
  coordEqual,
  Coord,
  Player,
} from "@/lib/abaloneEngine";
import {
  hexToPixel,
  getBoardBounds,
  getHexPolygonPoints,
  polygonToSvgPath,
  getEjectionTarget,
} from "@/lib/hexUtils";
import { useMarbleTracker, EjectedMarble } from "@/lib/useMarbleTracker";
import Marble, { Divot, MoveTarget, EjectingMarble, TrayMarble } from "./Marble";

const HEX_SIZE = 38;
const MARBLE_RADIUS = HEX_SIZE * 0.44;
const GUTTER_INNER = HEX_SIZE * 0.65;
const GUTTER_OUTER = HEX_SIZE * 1.5;
const TRAY_MARBLE_RADIUS = HEX_SIZE * 0.32;

interface ActiveEjection {
  key: string;
  color: Player;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}

export default function Board() {
  const { state, selectMarble, makeMove } = useGame();
  const { gameState, selection, localPlayer } = state;

  const positions = useMemo(() => generateBoardPositions(), []);
  const bounds = useMemo(() => getBoardBounds(HEX_SIZE, GUTTER_OUTER + 30), []);
  const { marbles, newEjections } = useMarbleTracker(gameState.board);

  const [activeEjections, setActiveEjections] = useState<ActiveEjection[]>([]);

  // Track ejections when they happen
  useMemo(() => {
    if (newEjections.length > 0) {
      const offsetX = -bounds.minX;
      const offsetY = -bounds.minY;

      const newActive = newEjections.map((ej: EjectedMarble, i: number) => {
        const from = hexToPixel(ej.fromCoord, HEX_SIZE);
        const to = getEjectionTarget(ej.fromCoord, HEX_SIZE, GUTTER_INNER + 15);
        return {
          key: `ej-${ej.id}-${Date.now()}-${i}`,
          color: ej.color,
          fromX: from.x + offsetX,
          fromY: from.y + offsetY,
          toX: to.x + offsetX,
          toY: to.y + offsetY,
        };
      });

      setActiveEjections((prev) => [...prev, ...newActive]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newEjections]);

  const handleEjectionComplete = useCallback((key: string) => {
    setActiveEjections((prev) => prev.filter((e) => e.key !== key));
  }, []);

  const isMyTurn = gameState.currentPlayer === localPlayer && !gameState.winner;

  const handleCellClick = (coord: Coord) => {
    const target = selection.validTargets.find((t) => coordEqual(t.target, coord));
    if (target) {
      makeMove(target.direction);
      return;
    }
    const cellState = gameState.board.get(coordKey(coord));
    if (cellState === localPlayer && isMyTurn) {
      selectMarble(coord);
    }
  };

  const offsetX = -bounds.minX;
  const offsetY = -bounds.minY;

  // SVG hex polygon paths for board shape and gutter
  const innerHex = useMemo(
    () => getHexPolygonPoints(HEX_SIZE, GUTTER_INNER),
    []
  );
  const outerHex = useMemo(
    () => getHexPolygonPoints(HEX_SIZE, GUTTER_OUTER),
    []
  );
  const innerPath = polygonToSvgPath(innerHex);
  const outerPath = polygonToSvgPath(outerHex);

  // Board surface hex (slightly inside inner hex)
  const boardSurface = useMemo(
    () => getHexPolygonPoints(HEX_SIZE, GUTTER_INNER - 6),
    []
  );
  const boardSurfacePath = polygonToSvgPath(boardSurface);

  // Collection tray positions
  const traySpacing = TRAY_MARBLE_RADIUS * 2 + 5;

  const getBlackTrayPos = (index: number) => {
    const startX = bounds.width / 2 - (2.5 * traySpacing);
    return { x: startX + index * traySpacing, y: 22 };
  };

  const getWhiteTrayPos = (index: number) => {
    const startX = bounds.width / 2 - (2.5 * traySpacing);
    return { x: startX + index * traySpacing, y: bounds.height - 22 };
  };

  return (
    <div
      className="relative select-none"
      style={{ width: bounds.width, height: bounds.height }}
    >
      {/* === SVG LAYER: Board shape, gutter channel === */}
      <svg
        className="absolute inset-0 pointer-events-none"
        width={bounds.width}
        height={bounds.height}
        viewBox={`0 0 ${bounds.width} ${bounds.height}`}
      >
        <defs>
          {/* Gutter channel gradient */}
          <radialGradient id="gutterGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1a1208" />
            <stop offset="100%" stopColor="#0d0a05" />
          </radialGradient>
          {/* Board surface gradient */}
          <radialGradient id="boardGrad" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#5a4530" />
            <stop offset="45%" stopColor="#3d2e1e" />
            <stop offset="100%" stopColor="#241a0e" />
          </radialGradient>
          {/* Outer frame gradient */}
          <radialGradient id="frameGrad" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#4a3520" />
            <stop offset="100%" stopColor="#2a1a0e" />
          </radialGradient>
          {/* Shadow filter for gutter */}
          <filter id="gutterShadow" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="4" />
            <feOffset dx="0" dy="2" result="shadow" />
            <feFlood floodColor="#000" floodOpacity="0.6" />
            <feComposite in2="shadow" operator="in" />
            <feMerge>
              <feMergeNode />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g transform={`translate(${offsetX}, ${offsetY})`}>
          {/* Outer frame / rim */}
          <path
            d={outerPath}
            fill="url(#frameGrad)"
            stroke="rgba(120,90,50,0.3)"
            strokeWidth="2"
          />

          {/* Gutter channel (between outer and inner hex) */}
          <path
            d={`${outerPath} ${innerPath}`}
            fillRule="evenodd"
            fill="url(#gutterGrad)"
            filter="url(#gutterShadow)"
          />

          {/* Inner gutter rim highlight */}
          <path
            d={innerPath}
            fill="none"
            stroke="rgba(80,60,30,0.4)"
            strokeWidth="1.5"
          />

          {/* Board playing surface */}
          <path
            d={boardSurfacePath}
            fill="url(#boardGrad)"
            stroke="rgba(100,75,40,0.25)"
            strokeWidth="1"
          />
        </g>

        {/* Collection tray backgrounds */}
        {/* Top tray - captured black marbles */}
        <g>
          <rect
            x={bounds.width / 2 - 3 * traySpacing - 8}
            y={6}
            width={6 * traySpacing + 16}
            height={TRAY_MARBLE_RADIUS * 2 + 12}
            rx={TRAY_MARBLE_RADIUS + 6}
            ry={TRAY_MARBLE_RADIUS + 6}
            fill="rgba(15,10,5,0.7)"
            stroke="rgba(80,60,30,0.3)"
            strokeWidth="1"
          />
          {/* Tray label */}
          <text
            x={bounds.width / 2 - 3 * traySpacing - 20}
            y={22 + TRAY_MARBLE_RADIUS / 2}
            fill="rgba(180,160,120,0.4)"
            fontSize="9"
            textAnchor="end"
          >
            {gameState.capturedBlack}/6
          </text>
        </g>
        {/* Bottom tray - captured white marbles */}
        <g>
          <rect
            x={bounds.width / 2 - 3 * traySpacing - 8}
            y={bounds.height - TRAY_MARBLE_RADIUS * 2 - 18}
            width={6 * traySpacing + 16}
            height={TRAY_MARBLE_RADIUS * 2 + 12}
            rx={TRAY_MARBLE_RADIUS + 6}
            ry={TRAY_MARBLE_RADIUS + 6}
            fill="rgba(15,10,5,0.7)"
            stroke="rgba(80,60,30,0.3)"
            strokeWidth="1"
          />
          <text
            x={bounds.width / 2 - 3 * traySpacing - 20}
            y={bounds.height - 22 + TRAY_MARBLE_RADIUS / 2}
            fill="rgba(180,160,120,0.4)"
            fontSize="9"
            textAnchor="end"
          >
            {gameState.capturedWhite}/6
          </text>
        </g>

        {/* Gutter slot markings (decorative notches around the rim) */}
        <g transform={`translate(${offsetX}, ${offsetY})`}>
          {innerHex.map((p, i) => {
            const next = innerHex[(i + 1) % innerHex.length];
            const midX = (p.x + next.x) / 2;
            const midY = (p.y + next.y) / 2;
            return (
              <circle
                key={`notch-${i}`}
                cx={midX}
                cy={midY}
                r={3}
                fill="rgba(0,0,0,0.4)"
              />
            );
          })}
        </g>
      </svg>

      {/* === DIVOT LAYER: Empty cell markers === */}
      {positions.map((pos) => {
        const { x, y } = hexToPixel(pos, HEX_SIZE);
        const px = x + offsetX;
        const py = y + offsetY;
        return (
          <Divot
            key={`divot-${coordKey(pos)}`}
            x={px}
            y={py}
            radius={MARBLE_RADIUS}
          />
        );
      })}

      {/* === MOVE TARGET LAYER === */}
      <AnimatePresence>
        {selection.validTargets.map((t) => {
          const cellState = gameState.board.get(coordKey(t.target));
          if (cellState) return null; // Don't show target on occupied cells
          const { x, y } = hexToPixel(t.target, HEX_SIZE);
          return (
            <MoveTarget
              key={`target-${coordKey(t.target)}`}
              x={x + offsetX}
              y={y + offsetY}
              radius={MARBLE_RADIUS}
              isPush={t.isPush}
              onClick={() => makeMove(t.direction)}
            />
          );
        })}
      </AnimatePresence>

      {/* === MARBLE LAYER: Tracked marbles with stable IDs === */}
      {marbles.map((m) => {
        const { x, y } = hexToPixel(m.coord, HEX_SIZE);
        const isSelected = selection.marbles.some((s) =>
          coordEqual(s, m.coord)
        );
        return (
          <Marble
            key={m.id}
            color={m.color}
            x={x + offsetX}
            y={y + offsetY}
            radius={MARBLE_RADIUS}
            isSelected={isSelected}
            onClick={() => handleCellClick(m.coord)}
          />
        );
      })}

      {/* === EJECTION ANIMATION LAYER === */}
      <AnimatePresence>
        {activeEjections.map((ej) => (
          <EjectingMarble
            key={ej.key}
            color={ej.color}
            fromX={ej.fromX}
            fromY={ej.fromY}
            toX={ej.toX}
            toY={ej.toY}
            radius={MARBLE_RADIUS}
            onComplete={() => handleEjectionComplete(ej.key)}
          />
        ))}
      </AnimatePresence>

      {/* === COLLECTION TRAY MARBLES === */}
      {/* Captured black marbles (top tray) */}
      {Array.from({ length: gameState.capturedBlack }).map((_, i) => {
        const pos = getBlackTrayPos(i);
        return (
          <TrayMarble
            key={`tray-black-${i}`}
            color="black"
            x={pos.x}
            y={pos.y}
            radius={TRAY_MARBLE_RADIUS}
            index={i}
          />
        );
      })}
      {/* Captured white marbles (bottom tray) */}
      {Array.from({ length: gameState.capturedWhite }).map((_, i) => {
        const pos = getWhiteTrayPos(i);
        return (
          <TrayMarble
            key={`tray-white-${i}`}
            color="white"
            x={pos.x}
            y={pos.y}
            radius={TRAY_MARBLE_RADIUS}
            index={i}
          />
        );
      })}
    </div>
  );
}
