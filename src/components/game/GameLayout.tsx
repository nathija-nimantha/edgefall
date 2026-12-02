"use client";

import type { ReactNode } from "react";
import { ArrowLeft, BookOpen } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { MotionConfig } from "motion/react";
import { LogoMark } from "@/components/ui/Logo";
import { SettingsMenu, SoundToggle } from "./SettingsMenu";
import { PlayerPlate, type PlateInfo } from "./PlayerPlate";
import { MoveLog } from "./MoveLog";
import type { MoveRecord } from "@/lib/engine";
import { learnHref } from "@/lib/returnPath";

export function GameLayout({
  mode,
  modeDetail,
  board,
  top,
  bottom,
  status,
  actions,
  history,
  aside,
  overlay,
  flipped = false,
}: {
  mode: string;
  modeDetail?: string;
  board: ReactNode;
  top: PlateInfo;
  bottom: PlateInfo;
  status: ReactNode;
  actions: ReactNode;
  history: MoveRecord[];
  /** Extra panel content above the move log (e.g. room link). */
  aside?: ReactNode;
  overlay?: ReactNode;
  /** Board is shown rotated 180° (affects move-log arrows). */
  flipped?: boolean;
}) {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const returnPath = query ? `${pathname}?${query}` : pathname;
  return (
    <MotionConfig reducedMotion="user">
      <div className="backdrop" aria-hidden />
      <div className="mx-auto flex min-h-dvh max-w-[1280px] flex-col px-3 pb-4 sm:px-6">
        <header className="flex h-16 items-center gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl px-2 py-1.5 text-muted transition-colors hover:bg-white/5 hover:text-fg"
          >
            <ArrowLeft size={18} />
            <LogoMark size={24} />
            <span className="sr-only sm:not-sr-only display text-lg font-semibold text-fg">Edgefall</span>
          </Link>
          <div className="ml-2 hidden h-6 w-px bg-line sm:block" />
          <div className="min-w-0 flex-1 truncate pl-1 text-sm">
            <span className="font-medium text-fg">{mode}</span>
            {modeDetail && <span className="text-faint"> · {modeDetail}</span>}
          </div>
          <Link
            href={learnHref(returnPath)}
            aria-label="How to play"
            title="How to play"
            className="inline-grid size-10 place-items-center rounded-xl text-muted transition-colors hover:bg-white/5 hover:text-fg"
          >
            <BookOpen size={19} />
          </Link>
          <SoundToggle />
          <SettingsMenu />
        </header>

        <main className="grid flex-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
          <div className="mx-auto flex w-full flex-col gap-3" style={{ maxWidth: "min(100%, calc((100dvh - 15.5rem) * 1.15))" }}>
            <PlayerPlate info={top} />
            <div className="relative">{board}</div>
            <PlayerPlate info={bottom} />
          </div>

          <aside className="flex flex-col gap-4 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-6rem)]">
            <div className="rounded-2xl border border-line bg-surface/70 p-4 backdrop-blur" aria-live="polite">
              {status}
            </div>
            {aside}
            <div className="flex flex-wrap gap-2">{actions}</div>
            <div className="flex min-h-[10rem] flex-1 flex-col rounded-2xl border border-line bg-surface/50 p-4 lg:min-h-0">
              <MoveLog history={history} flipped={flipped} />
            </div>
            <KeyHints />
          </aside>
        </main>
      </div>
      {overlay}
    </MotionConfig>
  );
}

function KeyHints() {
  return (
    <p className="hidden text-xs leading-relaxed text-faint lg:block">
      Keyboard: <Kbd>Tab</Kbd> to a marble, <Kbd>Enter</Kbd> to select, then <Kbd>Q</Kbd> <Kbd>E</Kbd> <Kbd>A</Kbd>{" "}
      <Kbd>D</Kbd> <Kbd>Z</Kbd> <Kbd>C</Kbd> to move ↖ ↗ ← → ↙ ↘. <Kbd>Esc</Kbd> clears.
    </p>
  );
}

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded-md border border-line-strong bg-surface-2 px-1.5 py-0.5 font-mono text-[0.7rem] text-muted">
      {children}
    </kbd>
  );
}

/** Standard status copy for the side panel. */
export function TurnStatus({
  title,
  hint,
  tone = "neutral",
}: {
  title: string;
  hint?: string;
  tone?: "neutral" | "you" | "warn";
}) {
  return (
    <div>
      <p
        className={`display text-xl font-semibold ${tone === "you" ? "text-fg" : tone === "warn" ? "text-ember-soft" : "text-fg/90"}`}
      >
        {title}
      </p>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
    </div>
  );
}
