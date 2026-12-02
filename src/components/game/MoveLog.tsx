"use client";

import { useEffect, useRef } from "react";
import { DIR_ARROWS, cellLabel, type MoveRecord } from "@/lib/engine";
import { MarbleDot } from "@/components/ui/MarbleDot";

export function MoveLog({ history, flipped = false }: { history: MoveRecord[]; flipped?: boolean }) {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: "smooth" });
  }, [history.length]);

  const rows: [MoveRecord, MoveRecord | undefined][] = [];
  for (let i = 0; i < history.length; i += 2) rows.push([history[i], history[i + 1]]);

  return (
    <section aria-label="Move history" className="flex min-h-0 flex-1 flex-col">
      <div className="mb-2 flex items-baseline justify-between">
        <h2 className="text-xs font-medium uppercase tracking-[0.14em] text-faint">Moves</h2>
        <span className="text-xs tabular-nums text-faint">{history.length}</span>
      </div>
      {history.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line px-3 py-4 text-center text-sm text-faint">
          No moves yet. Onyx opens.
        </p>
      ) : (
        <ol ref={ref} className="scrollbar-thin min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-1 font-mono text-[0.8rem]">
          {rows.map(([a, b], i) => (
            <li
              key={i}
              className={`grid grid-cols-[2rem_1fr_1fr] items-center rounded-lg px-2 py-1 ${
                i === rows.length - 1 ? "bg-white/[0.04]" : ""
              }`}
            >
              <span className="text-faint tabular-nums">{i + 1}.</span>
              <MoveCell m={a} flipped={flipped} />
              {b ? <MoveCell m={b} flipped={flipped} /> : <span />}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/** Notation with the arrow drawn as the viewer sees it on a possibly flipped board. */
function notation(m: MoveRecord, flipped: boolean) {
  const arrow = DIR_ARROWS[flipped ? (m.dir + 3) % 6 : m.dir];
  const suffix = m.effect.ejectedFrom >= 0 ? " ✕" : m.effect.pushed > 0 ? " ⇥" : "";
  return `${m.cells.map(cellLabel).join("")} ${arrow}${suffix}`;
}

function MoveCell({ m, flipped }: { m: MoveRecord; flipped: boolean }) {
  const tone = m.effect.ejectedFrom >= 0 ? "text-ember-soft" : m.effect.pushed ? "text-gold" : "text-fg/85";
  return (
    <span className={`flex items-center gap-1.5 ${tone}`}>
      <MarbleDot color={m.player} size={9} />
      {notation(m, flipped)}
    </span>
  );
}
