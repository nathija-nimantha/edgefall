"use client";

import { motion } from "framer-motion";
import { Player } from "@/lib/abaloneEngine";

interface MarbleProps {
  color: Player;
  x: number;
  y: number;
  radius: number;
  isSelected?: boolean;
  onClick?: () => void;
  style?: React.CSSProperties;
}

export default function Marble({
  color,
  x,
  y,
  radius,
  isSelected,
  onClick,
  style,
}: MarbleProps) {
  const diameter = radius * 2;
  const isBlack = color === "black";

  return (
    <motion.div
      animate={{
        left: x - radius,
        top: y - radius,
        scale: isSelected ? 1.12 : 1,
      }}
      transition={{
        type: "spring",
        stiffness: 280,
        damping: 22,
        mass: 1,
      }}
      className="absolute rounded-full cursor-pointer z-20"
      onClick={onClick}
      style={{
        width: diameter,
        height: diameter,
        background: isBlack
          ? "radial-gradient(circle at 32% 28%, #666, #333 35%, #1a1a1a 65%, #000)"
          : "radial-gradient(circle at 32% 28%, #fff, #f0f0f0 30%, #d4d4d4 55%, #aaa 80%, #888)",
        boxShadow: isBlack
          ? [
              "inset 0 -4px 8px rgba(0,0,0,0.7)",
              "inset 0 3px 8px rgba(255,255,255,0.12)",
              "0 3px 6px rgba(0,0,0,0.6)",
              "0 6px 12px rgba(0,0,0,0.3)",
              isSelected
                ? "0 0 0 3px rgba(59,130,246,0.9), 0 0 20px rgba(59,130,246,0.5)"
                : "",
            ]
              .filter(Boolean)
              .join(", ")
          : [
              "inset 0 -4px 8px rgba(0,0,0,0.18)",
              "inset 0 3px 8px rgba(255,255,255,0.95)",
              "0 3px 6px rgba(0,0,0,0.35)",
              "0 6px 12px rgba(0,0,0,0.15)",
              isSelected
                ? "0 0 0 3px rgba(59,130,246,0.9), 0 0 20px rgba(59,130,246,0.5)"
                : "",
            ]
              .filter(Boolean)
              .join(", "),
        ...style,
      }}
    >
      {/* Primary specular highlight */}
      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          width: diameter * 0.3,
          height: diameter * 0.18,
          left: diameter * 0.18,
          top: diameter * 0.12,
          background: isBlack
            ? "radial-gradient(ellipse, rgba(255,255,255,0.3), transparent)"
            : "radial-gradient(ellipse, rgba(255,255,255,0.95), transparent)",
          transform: "rotate(-15deg)",
        }}
      />
      {/* Secondary rim light */}
      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          width: diameter * 0.5,
          height: diameter * 0.12,
          left: diameter * 0.25,
          bottom: diameter * 0.15,
          background: isBlack
            ? "radial-gradient(ellipse, rgba(255,255,255,0.08), transparent)"
            : "radial-gradient(ellipse, rgba(255,255,255,0.3), transparent)",
          transform: "rotate(5deg)",
        }}
      />
    </motion.div>
  );
}

// Divot component for empty board cells
export function Divot({ x, y, radius }: { x: number; y: number; radius: number }) {
  const diameter = radius * 2;
  return (
    <div
      className="absolute rounded-full"
      style={{
        width: diameter,
        height: diameter,
        left: x - radius,
        top: y - radius,
        background: "radial-gradient(circle at 45% 42%, #3d3020, #241a0e 70%, #1a120a)",
        boxShadow:
          "inset 0 3px 8px rgba(0,0,0,0.9), inset 0 -2px 4px rgba(255,220,180,0.04)",
      }}
    />
  );
}

// Valid move target indicator
export function MoveTarget({
  x,
  y,
  radius,
  isPush,
  onClick,
}: {
  x: number;
  y: number;
  radius: number;
  isPush: boolean;
  onClick: () => void;
}) {
  const diameter = radius * 2;
  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0, opacity: 0 }}
      transition={{ type: "spring", stiffness: 400, damping: 20 }}
      className="absolute rounded-full cursor-pointer z-10"
      onClick={onClick}
      style={{
        width: diameter,
        height: diameter,
        left: x - radius,
        top: y - radius,
        background: isPush
          ? "radial-gradient(circle, rgba(255,80,80,0.45), rgba(255,40,40,0.15))"
          : "radial-gradient(circle, rgba(80,255,130,0.45), rgba(40,200,80,0.15))",
        border: isPush
          ? "2px solid rgba(255,100,100,0.6)"
          : "2px solid rgba(80,220,120,0.6)",
        boxShadow: isPush
          ? "0 0 14px rgba(255,80,80,0.35), inset 0 0 8px rgba(255,80,80,0.2)"
          : "0 0 14px rgba(80,255,130,0.35), inset 0 0 8px rgba(80,255,130,0.2)",
      }}
    />
  );
}

// Ejecting marble animation - flies off the board
export function EjectingMarble({
  color,
  fromX,
  fromY,
  toX,
  toY,
  radius,
  onComplete,
}: {
  color: Player;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  radius: number;
  onComplete: () => void;
}) {
  const diameter = radius * 2;
  const isBlack = color === "black";

  return (
    <motion.div
      initial={{ left: fromX - radius, top: fromY - radius, scale: 1, opacity: 1 }}
      animate={{
        left: toX - radius,
        top: toY - radius,
        scale: 0.7,
        opacity: 0.6,
      }}
      transition={{
        duration: 0.6,
        ease: [0.25, 0.1, 0.25, 1],
      }}
      onAnimationComplete={onComplete}
      className="absolute rounded-full z-30 pointer-events-none"
      style={{
        width: diameter,
        height: diameter,
        background: isBlack
          ? "radial-gradient(circle at 32% 28%, #666, #333 35%, #1a1a1a 65%, #000)"
          : "radial-gradient(circle at 32% 28%, #fff, #f0f0f0 30%, #d4d4d4 55%, #aaa)",
        boxShadow: isBlack
          ? "inset 0 -4px 8px rgba(0,0,0,0.7), 0 4px 12px rgba(0,0,0,0.5)"
          : "inset 0 -4px 8px rgba(0,0,0,0.18), inset 0 3px 8px rgba(255,255,255,0.95), 0 4px 12px rgba(0,0,0,0.3)",
      }}
    />
  );
}

// Mini marble for collection trays
export function TrayMarble({
  color,
  x,
  y,
  radius,
  index,
}: {
  color: Player;
  x: number;
  y: number;
  radius: number;
  index: number;
}) {
  const diameter = radius * 2;
  const isBlack = color === "black";

  return (
    <motion.div
      initial={{ scale: 0, y: -20 }}
      animate={{ scale: 1, y: 0 }}
      transition={{
        type: "spring",
        stiffness: 300,
        damping: 18,
        delay: index * 0.05,
      }}
      className="absolute rounded-full pointer-events-none z-10"
      style={{
        width: diameter,
        height: diameter,
        left: x - radius,
        top: y - radius,
        background: isBlack
          ? "radial-gradient(circle at 32% 28%, #555, #222 50%, #000)"
          : "radial-gradient(circle at 32% 28%, #fff, #ddd 50%, #999)",
        boxShadow: isBlack
          ? "inset 0 -2px 4px rgba(0,0,0,0.6), 0 2px 4px rgba(0,0,0,0.4)"
          : "inset 0 -2px 4px rgba(0,0,0,0.12), inset 0 2px 4px rgba(255,255,255,0.8), 0 2px 4px rgba(0,0,0,0.2)",
      }}
    >
      <div
        className="absolute rounded-full pointer-events-none"
        style={{
          width: diameter * 0.28,
          height: diameter * 0.16,
          left: diameter * 0.2,
          top: diameter * 0.14,
          background: isBlack
            ? "radial-gradient(ellipse, rgba(255,255,255,0.2), transparent)"
            : "radial-gradient(ellipse, rgba(255,255,255,0.8), transparent)",
          transform: "rotate(-15deg)",
        }}
      />
    </motion.div>
  );
}
