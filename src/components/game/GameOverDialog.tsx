"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { PLAYER_NAME, resultText, type GameState, type Player } from "@/lib/engine";
import { MarbleDot } from "@/components/ui/MarbleDot";

export function GameOverDialog({
  game,
  perspective,
  open,
  onClose,
  actions,
  headline,
}: {
  game: GameState;
  /** The local player's colour, to phrase the result as a win or loss. */
  perspective: Player | null;
  open: boolean;
  onClose: () => void;
  actions: ReactNode;
  headline?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("button, a")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);

  const r = game.result;
  const winner = r && r.kind !== "draw" ? r.winner : null;
  const title =
    headline ??
    (!r
      ? ""
      : r.kind === "draw"
        ? "Draw"
        : perspective
          ? winner === perspective
            ? "Victory"
            : "Defeat"
          : `${PLAYER_NAME[winner!]} wins`);

  return (
    <AnimatePresence>
      {open && r && (
        <motion.div
          className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-labelledby="go-title"
            initial={{ y: 24, scale: 0.96, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 12, scale: 0.98, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-line-strong bg-surface p-7 text-center shadow-2xl"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full blur-3xl"
              style={{
                background:
                  title === "Defeat" ? "rgba(120,130,160,.25)" : title === "Draw" ? "rgba(235,197,127,.22)" : "rgba(255,106,61,.35)",
              }}
            />
            <div className="relative mb-4 flex justify-center gap-2">
              {winner ? (
                <motion.span initial={{ rotate: -90, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ delay: 0.1, type: "spring" }}>
                  <MarbleDot color={winner} size={56} />
                </motion.span>
              ) : (
                <>
                  <MarbleDot color="black" size={44} />
                  <MarbleDot color="white" size={44} />
                </>
              )}
            </div>
            <h2 id="go-title" className="display relative text-4xl font-semibold">
              {title}
            </h2>
            <p className="relative mt-2 text-sm text-muted">{resultText(r)}</p>
            <dl className="relative mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-ink-2/70 p-3 text-center">
              <Stat label="Turns" value={game.ply} />
              <Stat label="Onyx lost" value={game.lost.black} />
              <Stat label="Pearl lost" value={game.lost.white} />
            </dl>
            <div className="relative mt-6 flex flex-col gap-2">{actions}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="text-[0.68rem] uppercase tracking-wider text-faint">{label}</dt>
      <dd className="text-lg font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
