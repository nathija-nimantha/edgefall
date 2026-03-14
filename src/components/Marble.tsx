"use client";

import { motion } from "framer-motion";
import { CellState } from "@/lib/abaloneEngine";

interface MarbleProps {
  color: CellState;
  x: number;
  y: number;
  size: number;
  isSelected: boolean;
  isValidTarget: boolean;
  isPushTarget: boolean;
  onClick: () => void;
  isDivot?: boolean;
}

export default function Marble({
  color,
  x,
  y,
  size,
  isSelected,
  isValidTarget,
  isPushTarget,
  onClick,
  isDivot,
}: MarbleProps) {
  const radius = size * 0.42;
  const diameter = radius * 2;

  if (isDivot && !color && !isValidTarget) {
    // Empty divot
    return (
      <div
        className="absolute rounded-full cursor-default"
        style={{
          width: diameter,
          height: diameter,
          left: x - radius,
          top: y - radius,
          background: "radial-gradient(circle at 40% 40%, #3a3a3a, #1a1a1a)",
          boxShadow: "inset 0 2px 6px rgba(0,0,0,0.8), inset 0 -1px 3px rgba(255,255,255,0.05)",
        }}
      />
    );
  }

  if (!color && isValidTarget) {
    // Valid move target highlight
    return (
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        className="absolute rounded-full cursor-pointer z-10"
        onClick={onClick}
        style={{
          width: diameter,
          height: diameter,
          left: x - radius,
          top: y - radius,
          background: isPushTarget
            ? "radial-gradient(circle at 50% 50%, rgba(255,100,100,0.5), rgba(255,50,50,0.2))"
            : "radial-gradient(circle at 50% 50%, rgba(100,255,150,0.5), rgba(50,200,100,0.2))",
          border: isPushTarget ? "2px solid rgba(255,100,100,0.7)" : "2px solid rgba(100,255,150,0.7)",
          boxShadow: isPushTarget
            ? "0 0 12px rgba(255,100,100,0.4)"
            : "0 0 12px rgba(100,255,150,0.4)",
        }}
      />
    );
  }

  if (!color) return null;

  const isBlack = color === "black";

  return (
    <motion.div
      layout
      initial={false}
      animate={{
        left: x - radius,
        top: y - radius,
        scale: isSelected ? 1.1 : 1,
      }}
      transition={{
        type: "spring",
        stiffness: 300,
        damping: 25,
        mass: 0.8,
      }}
      className="absolute rounded-full cursor-pointer z-20"
      onClick={onClick}
      style={{
        width: diameter,
        height: diameter,
        background: isBlack
          ? "radial-gradient(circle at 35% 30%, #555, #1a1a1a 60%, #000)"
          : "radial-gradient(circle at 35% 30%, #fff, #e8e8e8 40%, #bbb 80%, #999)",
        boxShadow: isBlack
          ? [
              "inset 0 -3px 6px rgba(0,0,0,0.6)",
              "inset 0 3px 8px rgba(255,255,255,0.15)",
              "0 4px 8px rgba(0,0,0,0.5)",
              isSelected ? "0 0 0 3px rgba(59,130,246,0.8), 0 0 16px rgba(59,130,246,0.4)" : "",
            ]
              .filter(Boolean)
              .join(", ")
          : [
              "inset 0 -3px 6px rgba(0,0,0,0.15)",
              "inset 0 3px 8px rgba(255,255,255,0.9)",
              "0 4px 8px rgba(0,0,0,0.3)",
              isSelected ? "0 0 0 3px rgba(59,130,246,0.8), 0 0 16px rgba(59,130,246,0.4)" : "",
            ]
              .filter(Boolean)
              .join(", "),
      }}
    >
      {/* Specular highlight */}
      <div
        className="absolute rounded-full"
        style={{
          width: diameter * 0.35,
          height: diameter * 0.2,
          left: diameter * 0.2,
          top: diameter * 0.15,
          background: isBlack
            ? "radial-gradient(ellipse, rgba(255,255,255,0.25), transparent)"
            : "radial-gradient(ellipse, rgba(255,255,255,0.8), transparent)",
          transform: "rotate(-20deg)",
        }}
      />
    </motion.div>
  );
}
