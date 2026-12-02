"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Bot, Globe, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MarbleDot } from "@/components/ui/MarbleDot";
import { LAYOUTS, type LayoutId } from "@/lib/engine";
import { BOT_LEVELS, type BotLevel } from "@/lib/bot";
import { newRoomId } from "@/lib/online/protocol";
import { markHost } from "@/lib/online/useOnlineRoom";

type Mode = "bot" | "online" | "local";
type SideChoice = "black" | "white" | "random";

const MODES: { id: Mode; label: string; blurb: string; icon: ReactNode }[] = [
  { id: "bot", label: "Versus bot", blurb: "Three difficulty levels", icon: <Bot size={20} /> },
  { id: "online", label: "Online", blurb: "Invite a friend by link", icon: <Globe size={20} /> },
  { id: "local", label: "Pass & play", blurb: "Two players, one screen", icon: <Users size={20} /> },
];

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { id: T; label: ReactNode; hint?: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-xs font-medium uppercase tracking-[0.14em] text-faint">{label}</legend>
      <div className="grid gap-1.5 rounded-2xl bg-ink-2/80 p-1.5" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={value === o.id}
            onClick={() => onChange(o.id)}
            className={`relative rounded-xl px-2 py-2 text-sm transition-colors ${
              value === o.id ? "text-fg" : "text-muted hover:text-fg"
            }`}
          >
            {value === o.id && (
              <motion.span
                layoutId={`seg-${label}`}
                className="absolute inset-0 rounded-xl border border-line-strong bg-surface-3"
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
              />
            )}
            <span className="relative flex flex-col items-center gap-0.5">
              <span className="flex items-center gap-1.5 font-medium">{o.label}</span>
              {o.hint && <span className="text-[0.7rem] text-faint">{o.hint}</span>}
            </span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function ModePicker() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("bot");
  const [level, setLevel] = useState<BotLevel>("medium");
  const [side, setSide] = useState<SideChoice>("black");
  const [layout, setLayout] = useState<LayoutId>("classic");
  const [busy, setBusy] = useState(false);

  const start = () => {
    setBusy(true);
    if (mode === "bot") {
      const human = side === "random" ? (Math.random() < 0.5 ? "black" : "white") : side;
      router.push(`/play/bot?level=${level}&side=${human}&layout=${layout}`);
    } else if (mode === "local") {
      router.push(`/play/local?layout=${layout}`);
    } else {
      const id = newRoomId();
      markHost(id, layout);
      router.push(`/room/${id}`);
    }
  };

  return (
    <div className="rounded-[1.75rem] border border-line-strong bg-surface/70 p-2 shadow-[0_30px_80px_-30px_rgba(0,0,0,.8)] backdrop-blur-xl">
      <div role="tablist" aria-label="Game mode" className="grid grid-cols-3 gap-1.5">
        {MODES.map((m) => (
          <button
            key={m.id}
            role="tab"
            type="button"
            aria-selected={mode === m.id}
            onClick={() => setMode(m.id)}
            className={`group relative flex flex-col items-start gap-2 rounded-[1.3rem] p-3 text-left transition-colors sm:p-4 ${
              mode === m.id ? "text-fg" : "text-muted hover:bg-white/[0.03] hover:text-fg"
            }`}
          >
            {mode === m.id && (
              <motion.span
                layoutId="mode-pill"
                className="absolute inset-0 rounded-[1.3rem] border border-white/10 bg-surface-2"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span
              className={`relative grid size-9 place-items-center rounded-xl transition-colors ${
                mode === m.id ? "bg-ember text-[#1a0a04]" : "bg-white/5"
              }`}
            >
              {m.icon}
            </span>
            <span className="relative">
              <span className="block text-sm font-semibold sm:text-[0.95rem]">{m.label}</span>
              <span className="hidden text-xs text-faint sm:block">{m.blurb}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="px-3 pb-3 pt-5 sm:px-4">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={mode}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="space-y-5"
          >
            {mode === "bot" && (
              <>
                <Segmented
                  label="Difficulty"
                  value={level}
                  onChange={setLevel}
                  options={(Object.keys(BOT_LEVELS) as BotLevel[]).map((l) => ({
                    id: l,
                    label: BOT_LEVELS[l].name,
                    hint: BOT_LEVELS[l].blurb,
                  }))}
                />
                <Segmented
                  label="Play as"
                  value={side}
                  onChange={setSide}
                  options={[
                    { id: "black", label: <><MarbleDot color="black" size={14} /> Onyx</>, hint: "Moves first" },
                    { id: "white", label: <><MarbleDot color="white" size={14} /> Pearl</>, hint: "Moves second" },
                    { id: "random", label: "Random", hint: "Coin toss" },
                  ]}
                />
              </>
            )}
            {mode === "online" && (
              <p className="rounded-2xl border border-line bg-ink-2/60 p-4 text-sm leading-relaxed text-muted">
                We&apos;ll open a private room and give you a link to send. You play <span className="text-fg">Onyx</span>{" "}
                and move first. Colours swap on every rematch.
              </p>
            )}
            {mode === "local" && (
              <p className="rounded-2xl border border-line bg-ink-2/60 p-4 text-sm leading-relaxed text-muted">
                Share one device and take turns. Undo is on, so feel free to teach a friend.
              </p>
            )}
            <Segmented
              label="Starting layout"
              value={layout}
              onChange={setLayout}
              options={(Object.keys(LAYOUTS) as LayoutId[]).map((l) => ({ id: l, label: LAYOUTS[l].name }))}
            />
          </motion.div>
        </AnimatePresence>

        <Button variant="primary" size="lg" className="mt-6 w-full text-[1.02rem]" onClick={start} disabled={busy}>
          {mode === "online" ? "Create room" : "Start game"}
          <ArrowRight size={18} />
        </Button>
      </div>
    </div>
  );
}
