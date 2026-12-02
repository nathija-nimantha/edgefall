import type { BoardTheme } from "@/lib/settings";

export interface ThemePalette {
  name: string;
  frame: [string, string];
  frameEdge: string;
  gutter: [string, string];
  surface: [string, string];
  surfaceEdge: string;
  divot: [string, string];
  divotRim: string;
  label: string;
  swatch: string;
}

export const THEMES: Record<BoardTheme, ThemePalette> = {
  basalt: {
    name: "Basalt",
    frame: ["#2a2e39", "#111318"],
    frameEdge: "rgba(255,255,255,0.10)",
    gutter: ["#07080b", "#0d0f14"],
    surface: ["#2b303c", "#181b22"],
    surfaceEdge: "rgba(255,255,255,0.07)",
    divot: ["#0c0e12", "#1d2029"],
    divotRim: "rgba(255,255,255,0.06)",
    label: "rgba(255,255,255,0.28)",
    swatch: "linear-gradient(135deg,#343947,#14161c)",
  },
  walnut: {
    name: "Walnut",
    frame: ["#7a4f2f", "#3a2314"],
    frameEdge: "rgba(255,226,190,0.16)",
    gutter: ["#1d1009", "#2c190d"],
    surface: ["#93623c", "#5b3a21"],
    surfaceEdge: "rgba(255,226,190,0.12)",
    divot: ["#2d1a0d", "#4d311c"],
    divotRim: "rgba(255,226,190,0.10)",
    label: "rgba(255,236,210,0.4)",
    swatch: "linear-gradient(135deg,#9a6a43,#43291a)",
  },
  porcelain: {
    name: "Porcelain",
    frame: ["#e7e1d6", "#bdb4a4"],
    frameEdge: "rgba(255,255,255,0.7)",
    gutter: ["#9d9483", "#b4ab9a"],
    surface: ["#f3efe7", "#d9d1c2"],
    surfaceEdge: "rgba(255,255,255,0.8)",
    divot: ["#b8af9e", "#d6cebf"],
    divotRim: "rgba(255,255,255,0.65)",
    label: "rgba(60,50,40,0.45)",
    swatch: "linear-gradient(135deg,#f4f0e8,#c4bba9)",
  },
};
