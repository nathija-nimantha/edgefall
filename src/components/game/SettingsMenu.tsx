"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Settings2, Volume2, VolumeX } from "lucide-react";
import { useSettings, type BoardTheme } from "@/lib/settings";
import { THEMES } from "@/components/board/themes";
import { IconButton } from "@/components/ui/Button";

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-2 text-sm text-fg">
      {label}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-10 shrink-0 items-center justify-start rounded-full p-0.5 transition-colors duration-200 ${
          checked ? "bg-glacier" : "bg-surface-3"
        }`}
      >
        <span
          aria-hidden
          className={`size-5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-out ${
            checked ? "translate-x-4" : "translate-x-0"
          }`}
        />
      </button>
    </label>
  );
}

export function SoundToggle() {
  const [s, set] = useSettings();
  return (
    <IconButton label={s.sound ? "Mute sounds" : "Unmute sounds"} onClick={() => set({ sound: !s.sound })}>
      {s.sound ? <Volume2 size={19} /> : <VolumeX size={19} />}
    </IconButton>
  );
}

export function SettingsMenu() {
  const [open, setOpen] = useState(false);
  const [s, set] = useSettings();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <IconButton label="Settings" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((o) => !o)}>
        <Settings2 size={19} />
      </IconButton>
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Settings"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 top-12 z-50 w-72 origin-top-right rounded-2xl border border-line-strong bg-surface/95 p-4 shadow-2xl backdrop-blur-xl"
          >
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.14em] text-faint">Board</p>
            <div className="mb-4 grid grid-cols-3 gap-2">
              {(Object.keys(THEMES) as BoardTheme[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => set({ theme: t })}
                  aria-pressed={s.theme === t}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border p-2 text-xs transition-colors ${
                    s.theme === t ? "border-glacier/70 bg-white/5 text-fg" : "border-line text-muted hover:border-line-strong"
                  }`}
                >
                  <span className="h-8 w-full rounded-lg" style={{ background: THEMES[t].swatch }} />
                  {THEMES[t].name}
                </button>
              ))}
            </div>
            <div className="divide-y divide-line">
              <Toggle label="Sound effects" checked={s.sound} onChange={(v) => set({ sound: v })} />
              <Toggle label="Show coordinates" checked={s.coordinates} onChange={(v) => set({ coordinates: v })} />
              <Toggle label="Highlight last move" checked={s.showLastMove} onChange={(v) => set({ showLastMove: v })} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
