"use client";

import { motion } from "motion/react";
import { CAPTURES_TO_WIN, PLAYER_NAME, opponentOf, type Player } from "@/lib/engine";
import { MarbleDot } from "@/components/ui/MarbleDot";

export interface PlateInfo {
  color: Player;
  name: string;
  /** Secondary line, e.g. "Bot · Hard" or "Online". */
  detail?: string;
  /** Opponent marbles this player has pushed off. */
  captured: number;
  active: boolean;
  thinking?: boolean;
  presence?: "online" | "offline";
}

export function PlayerPlate({ info }: { info: PlateInfo }) {
  const victim = opponentOf(info.color);
  return (
    <div
      className={`relative flex items-center gap-3 rounded-2xl border px-3 py-2.5 transition-colors duration-300 sm:px-4 ${
        info.active ? "border-white/15 bg-surface-2/90" : "border-line bg-surface/60"
      }`}
      aria-label={`${info.name}, ${PLAYER_NAME[info.color]}, ${info.captured} of ${CAPTURES_TO_WIN} pushed off${info.active ? ", to move" : ""}`}
    >
      {info.active && (
        <motion.span
          layoutId="turn-glow"
          className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-ember"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        />
      )}
      <div className="relative">
        <MarbleDot color={info.color} size={34} />
        {info.presence && (
          <span
            className={`absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-surface ${
              info.presence === "online" ? "bg-glacier" : "bg-faint"
            }`}
            title={info.presence === "online" ? "Connected" : "Disconnected"}
          />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate font-semibold text-fg">{info.name}</span>
          {info.active && !info.thinking && (
            <span className="rounded-full bg-ember/15 px-2 py-0.5 text-[0.68rem] font-semibold uppercase tracking-wider text-ember-soft">
              To move
            </span>
          )}
          {info.thinking && <ThinkingDots />}
        </div>
        <div className="truncate text-xs text-muted">{info.detail ?? PLAYER_NAME[info.color]}</div>
      </div>
      <div className="flex items-center gap-1" aria-hidden>
        {Array.from({ length: CAPTURES_TO_WIN }, (_, i) =>
          i < info.captured ? (
            <motion.span
              key={`c${i}`}
              initial={{ scale: 0, y: -6 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 18 }}
              className="inline-flex"
            >
              <MarbleDot color={victim} size={14} />
            </motion.span>
          ) : (
            <MarbleDot key={`e${i}`} color={victim} size={14} ghost />
          ),
        )}
      </div>
    </div>
  );
}

function ThinkingDots() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-2 py-1" aria-label="Thinking">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="size-1.5 rounded-full bg-muted"
          animate={{ opacity: [0.25, 1, 0.25], y: [0, -2, 0] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
        />
      ))}
    </span>
  );
}
