"use client";

import { useCallback, useSyncExternalStore } from "react";

export type BoardTheme = "basalt" | "walnut" | "porcelain";

export interface Settings {
  theme: BoardTheme;
  sound: boolean;
  coordinates: boolean;
  showLastMove: boolean;
}

const DEFAULTS: Settings = { theme: "basalt", sound: true, coordinates: false, showLastMove: true };
const KEY = "edgefall:settings:v1";

let cache: Settings | null = null;
const listeners = new Set<() => void>();

function sanitize(raw: unknown): Settings {
  const v = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof Settings, unknown>>;
  return {
    theme: v.theme === "walnut" || v.theme === "porcelain" || v.theme === "basalt" ? v.theme : DEFAULTS.theme,
    sound: typeof v.sound === "boolean" ? v.sound : DEFAULTS.sound,
    coordinates: typeof v.coordinates === "boolean" ? v.coordinates : DEFAULTS.coordinates,
    showLastMove: typeof v.showLastMove === "boolean" ? v.showLastMove : DEFAULTS.showLastMove,
  };
}

function read(): Settings {
  if (cache) return cache;
  try {
    cache = sanitize(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    cache = DEFAULTS;
  }
  return cache;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      cb();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function getSettings(): Settings {
  return typeof window === "undefined" ? DEFAULTS : read();
}

export function useSettings(): [Settings, (patch: Partial<Settings>) => void] {
  const settings = useSyncExternalStore(subscribe, read, () => DEFAULTS);
  const update = useCallback((patch: Partial<Settings>) => {
    cache = { ...read(), ...patch };
    try {
      localStorage.setItem(KEY, JSON.stringify(cache));
    } catch {
      /* storage may be unavailable (private mode); settings still apply for this session */
    }
    listeners.forEach((l) => l());
  }, []);
  return [settings, update];
}
