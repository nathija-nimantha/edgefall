"use client";

import { memo, useId, useMemo, useState, type KeyboardEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  CELLS,
  CELL_COUNT,
  DIRS,
  DIR_NAMES,
  PLAYER_NAME,
  cellLabel,
  movesForSelection,
  opponentOf,
  type GameState,
  type LegalMove,
  type Player,
} from "@/lib/engine";
import { useSettings, type BoardTheme } from "@/lib/settings";
import { THEMES } from "./themes";

// Geometry (SVG user units). S is the hex cell radius; neighbour spacing is S·√3.
const S = 10;
const SQ3 = Math.sqrt(3);
const MARBLE_R = S * 0.8;
const DIVOT_R = S * 0.7;
const APOTHEM = 6 * S; // centre to the middle of the outer row of cells
const PLATE = APOTHEM + 1.15 * S;
const GUTTER_OUT = APOTHEM + 2.2 * S;
const FRAME = APOTHEM + 2.9 * S;
const VB_W = (FRAME / Math.cos(Math.PI / 6)) * 2 + 8;
const VB_H = FRAME * 2 + 8;

export const BOARD_ASPECT = VB_W / VB_H;

function rawPoint(q: number, r: number) {
  return { x: S * SQ3 * (q + r / 2), y: S * 1.5 * r };
}

const CELL_XY = CELLS.map((c) => rawPoint(c.q, c.r));

function roundedHex(apothem: number, radius: number): string {
  const R = apothem / Math.cos(Math.PI / 6);
  const corners = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i;
    return { x: R * Math.cos(a), y: R * Math.sin(a) };
  });
  const lerp = (a: { x: number; y: number }, b: { x: number; y: number }, t: number) => ({
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  });
  const side = R; // regular hexagon side length equals circumradius
  const t = Math.min(0.45, radius / side);
  let d = "";
  corners.forEach((c, i) => {
    const prev = corners[(i + 5) % 6];
    const next = corners[(i + 1) % 6];
    const a = lerp(c, prev, t);
    const b = lerp(c, next, t);
    d += `${i === 0 ? "M" : "L"}${a.x.toFixed(2)},${a.y.toFixed(2)} Q${c.x.toFixed(2)},${c.y.toFixed(2)} ${b.x.toFixed(2)},${b.y.toFixed(2)} `;
  });
  return d + "Z";
}

const PATH_FRAME = roundedHex(FRAME, 2.8 * S);
const PATH_GUTTER = roundedHex(GUTTER_OUT, 2.2 * S);
const PATH_PLATE = roundedHex(PLATE, 1.6 * S);

// Keyboard: Q ↖, E ↗, A ←, D →, Z ↙, C ↘ (screen directions).
const KEY_DIR: Record<string, number> = { d: 0, e: 1, q: 2, a: 3, z: 4, c: 5 };

export interface BoardProps {
  game: GameState;
  selection?: number[];
  /** Colour allowed to act on this board; null for a read-only board. */
  actor?: Player | null;
  flipped?: boolean;
  onSelect?: (cell: number) => void;
  onMove?: (dir: number) => void;
  onClear?: () => void;
  /** Ambient/demo mode: no handles, labels or focus. */
  decorative?: boolean;
  themeOverride?: BoardTheme;
  label?: string;
}

type Handle = { dir: number; x: number; y: number; kind: "move" | "push" | "eject"; move: LegalMove };

function BoardImpl({
  game,
  selection = [],
  actor = null,
  flipped = false,
  onSelect,
  onMove,
  onClear,
  decorative = false,
  themeOverride,
  label = "Game board",
}: BoardProps) {
  const uid = useId().replace(/:/g, "");
  const [settings] = useSettings();
  const theme = THEMES[themeOverride ?? settings.theme];
  const reduceMotion = useReducedMotion();
  const [hoverDir, setHoverDir] = useState<number | null>(null);

  const f = flipped ? -1 : 1;
  const pos = (i: number) => ({ x: CELL_XY[i].x * f, y: CELL_XY[i].y * f });
  const screenDir = (d: number) => {
    const v = rawPoint(DIRS[d].q, DIRS[d].r);
    return { x: (v.x * f) / (S * SQ3), y: (v.y * f) / (S * SQ3) };
  };

  const canAct = !decorative && actor !== null && game.turn === actor && !game.result;
  const moves = useMemo(
    () => (canAct && selection.length ? movesForSelection(game.board, selection, actor!) : []),
    [canAct, selection, game.board, actor],
  );

  const handles: Handle[] = useMemo(() => {
    const out: Handle[] = [];
    const sel = new Set(selection);
    for (const m of moves) {
      const own = m.effect.shifts.slice(0, m.cells.length);
      const kind = m.effect.ejectedFrom >= 0 ? "eject" : m.effect.pushed > 0 ? "push" : "move";
      let x = 0;
      let y = 0;
      if (m.effect.inline) {
        const lead = own.find((s) => !sel.has(s.to)) ?? own[0];
        ({ x, y } = { x: CELL_XY[lead.to].x * f, y: CELL_XY[lead.to].y * f });
      } else {
        for (const s of own) {
          x += CELL_XY[s.to].x * f;
          y += CELL_XY[s.to].y * f;
        }
        x /= own.length;
        y /= own.length;
      }
      out.push({ dir: m.dir, x, y, kind, move: m });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moves, f]);

  const ghost = hoverDir !== null ? handles.find((h) => h.dir === hoverDir) : undefined;

  const marbles = useMemo(() => {
    const out: { id: number; cell: number; color: Player }[] = [];
    for (let i = 0; i < CELL_COUNT; i++) {
      const id = game.ids[i];
      if (id >= 0) out.push({ id, cell: i, color: game.board[i] === 1 ? "black" : "white" });
    }
    return out.sort((a, b) => a.id - b.id);
  }, [game.ids, game.board]);

  const last = game.history[game.history.length - 1];
  const trail =
    !decorative && settings.showLastMove && last
      ? last.effect.shifts
          .slice(0, last.cells.length)
          .map((s) => s.from)
          .filter((c) => game.board[c] === 0)
      : [];
  const lastDest = new Set(
    !decorative && settings.showLastMove && last ? last.effect.shifts.slice(0, last.cells.length).map((s) => s.to) : [],
  );
  const ejection =
    last && last.effect.ejectedFrom >= 0
      ? {
          key: game.ply,
          from: pos(last.effect.ejectedFrom),
          d: screenDir(last.dir),
          color: opponentOf(last.player),
        }
      : null;

  const selected = new Set(selection);
  const spring = reduceMotion
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 320, damping: 26, mass: 0.9 };

  const onKeyDown = (e: KeyboardEvent<SVGSVGElement>) => {
    if (!canAct) return;
    const k = e.key.toLowerCase();
    if (k === "escape") {
      onClear?.();
      setHoverDir(null);
      e.preventDefault();
      return;
    }
    if (k in KEY_DIR) {
      const want = KEY_DIR[k];
      const dir = flipped ? (want + 3) % 6 : want;
      if (handles.some((h) => h.dir === dir)) {
        onMove?.(dir);
        setHoverDir(null);
        e.preventDefault();
      }
    }
  };

  const ids = {
    frame: `${uid}-frame`,
    plate: `${uid}-plate`,
    gutter: `${uid}-gutter`,
    divot: `${uid}-divot`,
    onyx: `${uid}-onyx`,
    pearl: `${uid}-pearl`,
    iri: `${uid}-iri`,
    spec: `${uid}-spec`,
    shadow: `${uid}-shadow`,
    drop: `${uid}-drop`,
    sheen: `${uid}-sheen`,
    selHalo: `${uid}-selhalo`,
    selRim: `${uid}-selrim`,
  };

  return (
    <svg
      viewBox={`${-VB_W / 2} ${-VB_H / 2} ${VB_W} ${VB_H}`}
      className="block h-auto w-full touch-manipulation select-none outline-none"
      role={decorative ? "img" : "group"}
      aria-label={label}
      onKeyDown={onKeyDown}
      onMouseLeave={() => setHoverDir(null)}
    >
      <defs>
        <linearGradient id={ids.frame} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor={theme.frame[0]} />
          <stop offset="1" stopColor={theme.frame[1]} />
        </linearGradient>
        <radialGradient id={ids.plate} cx="0.45" cy="0.35" r="0.75">
          <stop offset="0" stopColor={theme.surface[0]} />
          <stop offset="1" stopColor={theme.surface[1]} />
        </radialGradient>
        <linearGradient id={ids.gutter} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={theme.gutter[0]} />
          <stop offset="1" stopColor={theme.gutter[1]} />
        </linearGradient>
        <radialGradient id={ids.divot} cx="0.5" cy="0.38" r="0.65">
          <stop offset="0" stopColor={theme.divot[0]} />
          <stop offset="1" stopColor={theme.divot[1]} />
        </radialGradient>
        <radialGradient id={ids.onyx} cx="0.36" cy="0.3" r="0.78">
          <stop offset="0" stopColor="#6a7184" />
          <stop offset="0.28" stopColor="#2a2e3a" />
          <stop offset="0.7" stopColor="#0d0f15" />
          <stop offset="1" stopColor="#030306" />
        </radialGradient>
        <radialGradient id={ids.pearl} cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.35" stopColor="#f4f0e8" />
          <stop offset="0.75" stopColor="#d6cfc2" />
          <stop offset="1" stopColor="#a89f90" />
        </radialGradient>
        <linearGradient id={ids.iri} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffd1e8" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="#d4f4ff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#fff1c9" stopOpacity="0.5" />
        </linearGradient>
        <radialGradient id={ids.spec} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={ids.shadow} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#000" stopOpacity="0.55" />
          <stop offset="0.6" stopColor="#000" stopOpacity="0.22" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={ids.sheen} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        {/* Selection: a soft glow on the board and a teal rim light on the marble's edge */}
        <radialGradient id={ids.selHalo} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.5" stopColor="var(--color-glacier)" stopOpacity="0.75" />
          <stop offset="0.75" stopColor="var(--color-glacier)" stopOpacity="0.22" />
          <stop offset="1" stopColor="var(--color-glacier)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={ids.selRim} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.5" stopColor="var(--color-glacier)" stopOpacity="0.06" />
          <stop offset="0.82" stopColor="var(--color-glacier)" stopOpacity="0.3" />
          <stop offset="0.95" stopColor="var(--color-glacier)" stopOpacity="0.62" />
          <stop offset="1" stopColor="var(--color-glacier)" stopOpacity="0.4" />
        </radialGradient>
        <filter id={ids.drop} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy={S * 1.2} stdDeviation={S * 1.4} floodColor="#000" floodOpacity="0.55" />
        </filter>
      </defs>

      {/* Frame, gutter, playing surface */}
      <path d={PATH_FRAME} fill={`url(#${ids.frame})`} filter={`url(#${ids.drop})`} />
      <path d={PATH_FRAME} fill={`url(#${ids.sheen})`} />
      <path d={PATH_FRAME} fill="none" stroke={theme.frameEdge} strokeWidth={0.6} />
      <path d={PATH_GUTTER} fill={`url(#${ids.gutter})`} />
      <path d={PATH_GUTTER} fill="none" stroke="rgba(0,0,0,0.45)" strokeWidth={1.2} />
      <path d={PATH_PLATE} fill={`url(#${ids.plate})`} />
      <path d={PATH_PLATE} fill="none" stroke={theme.surfaceEdge} strokeWidth={0.6} />

      {/* Divots */}
      {CELL_XY.map((_, i) => {
        const p = pos(i);
        return (
          <g key={i} transform={`translate(${p.x} ${p.y})`}>
            <circle r={DIVOT_R} fill={`url(#${ids.divot})`} />
            <path
              d={`M ${-DIVOT_R * 0.8} ${DIVOT_R * 0.55} A ${DIVOT_R} ${DIVOT_R} 0 0 0 ${DIVOT_R * 0.8} ${DIVOT_R * 0.55}`}
              stroke={theme.divotRim}
              strokeWidth={0.7}
              fill="none"
            />
            {settings.coordinates && !decorative && (
              <text
                y={1.1}
                textAnchor="middle"
                fontSize={3}
                fontWeight={600}
                fill={theme.label}
                style={{ fontFamily: "var(--font-sans)" }}
              >
                {cellLabel(i)}
              </text>
            )}
          </g>
        );
      })}

      {/* Last-move trail */}
      {trail.map((c) => {
        const p = pos(c);
        return <circle key={`t${c}`} cx={p.x} cy={p.y} r={S * 0.18} fill="var(--color-ember)" opacity={0.75} />;
      })}

      {/* Marbles */}
      {marbles.map((m) => {
        const p = pos(m.cell);
        const isSel = selected.has(m.cell);
        const mine = canAct && m.color === actor;
        return (
          <motion.g
            key={m.id}
            initial={false}
            animate={{ x: p.x, y: p.y, scale: isSel ? 1.06 : 1 }}
            transition={spring}
            onClick={mine ? () => onSelect?.(m.cell) : undefined}
            onKeyDown={
              mine
                ? (e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelect?.(m.cell);
                    }
                  }
                : undefined
            }
            tabIndex={mine ? 0 : undefined}
            role={mine ? "button" : undefined}
            aria-pressed={mine ? isSel : undefined}
            aria-label={
              decorative ? undefined : `${PLAYER_NAME[m.color]} marble at ${cellLabel(m.cell)}${isSel ? ", selected" : ""}`
            }
            className={mine ? "marble-hit cursor-pointer" : undefined}
          >
            {isSel && <circle className="sel-halo" r={MARBLE_R * 1.5} fill={`url(#${ids.selHalo})`} />}
            <MarbleArt color={m.color} ids={ids} lifted={isSel} />
            {isSel && <circle r={MARBLE_R} fill={`url(#${ids.selRim})`} />}
            {mine && <circle className="focus-ring" r={MARBLE_R + 0.75} fill="none" strokeWidth={0.55} />}
            {!isSel && lastDest.has(m.cell) && (
              <circle r={MARBLE_R * 1.02} fill="none" stroke="var(--color-ember)" strokeWidth={0.6} opacity={0.5} />
            )}
          </motion.g>
        );
      })}

      {/* Ejected marble slides into the gutter and sinks */}
      {ejection && !reduceMotion && (
        <motion.g
          key={`ej-${ejection.key}`}
          initial={{ x: ejection.from.x, y: ejection.from.y, opacity: 1, scale: 1 }}
          animate={{
            x: ejection.from.x + ejection.d.x * S * SQ3 * 1.15,
            y: ejection.from.y + ejection.d.y * S * SQ3 * 1.15,
            opacity: [1, 1, 0],
            scale: [1, 0.92, 0.6],
          }}
          transition={{ duration: 0.9, ease: [0.2, 0.7, 0.3, 1], times: [0, 0.55, 1] }}
          pointerEvents="none"
        >
          <MarbleArt color={ejection.color} ids={ids} />
        </motion.g>
      )}

      {/* Hover preview */}
      {ghost && (
        <g pointerEvents="none">
          {ghost.move.effect.shifts.map((s, k) => {
            if (s.to < 0) return null;
            const p = pos(s.to);
            const isOwn = k < ghost.move.cells.length;
            return (
              <circle
                key={`g${k}`}
                cx={p.x}
                cy={p.y}
                r={MARBLE_R}
                fill={isOwn ? "var(--color-glacier)" : "var(--color-ember)"}
                opacity={0.22}
                stroke={isOwn ? "var(--color-glacier)" : "var(--color-ember)"}
                strokeDasharray="2 2"
                strokeWidth={0.8}
              />
            );
          })}
        </g>
      )}

      {/* Move handles */}
      {handles.map((h) => {
        const v = screenDir(h.dir);
        const angle = (Math.atan2(v.y, v.x) * 180) / Math.PI;
        const color = h.kind === "move" ? "var(--color-glacier)" : "var(--color-ember)";
        const desc = `Move ${DIR_NAMES[h.dir]}${h.kind === "push" ? ", pushing" : h.kind === "eject" ? ", pushing a marble off" : ""}`;
        return (
          <motion.g
            key={`h${h.dir}-${selection.join(".")}`}
            initial={reduceMotion ? false : { opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 500, damping: 28 }}
            style={{ x: h.x, y: h.y }}
            role="button"
            tabIndex={0}
            aria-label={desc}
            className="cursor-pointer handle-hit"
            onClick={() => {
              setHoverDir(null);
              onMove?.(h.dir);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setHoverDir(null);
                onMove?.(h.dir);
              }
            }}
            onMouseEnter={() => setHoverDir(h.dir)}
            onMouseLeave={() => setHoverDir((d) => (d === h.dir ? null : d))}
            onFocus={() => setHoverDir(h.dir)}
            onBlur={() => setHoverDir((d) => (d === h.dir ? null : d))}
          >
            <circle r={S * 0.95} fill="transparent" />
            {h.kind === "eject" && (
              <circle r={S * 0.72} fill="none" stroke={color} strokeWidth={0.8} className="pulse-ring" />
            )}
            <circle r={S * 0.52} fill={color} opacity={hoverDir === h.dir ? 1 : 0.9} />
            <g transform={`rotate(${angle})`}>
              <path
                d={`M ${-S * 0.24} 0 L ${S * 0.2} 0 M ${S * 0.02} ${-S * 0.17} L ${S * 0.2} 0 L ${S * 0.02} ${S * 0.17}`}
                fill="none"
                stroke="#0b0c10"
                strokeWidth={1.4}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </motion.g>
        );
      })}
    </svg>
  );
}

function MarbleArt({
  color,
  ids,
  lifted = false,
}: {
  color: Player;
  ids: { onyx: string; pearl: string; iri: string; spec: string; shadow: string };
  lifted?: boolean;
}) {
  const r = MARBLE_R;
  return (
    <>
      <ellipse
        cx={lifted ? 0.6 : 0.3}
        cy={r * (lifted ? 0.5 : 0.32)}
        rx={r * 1.05}
        ry={r * 0.92}
        fill={`url(#${ids.shadow})`}
      />
      <circle r={r} fill={`url(#${color === "black" ? ids.onyx : ids.pearl})`} />
      {color === "white" && <circle r={r} fill={`url(#${ids.iri})`} style={{ mixBlendMode: "multiply" }} />}
      <ellipse
        cx={-r * 0.3}
        cy={-r * 0.4}
        rx={r * 0.44}
        ry={r * 0.27}
        transform={`rotate(-28 ${-r * 0.3} ${-r * 0.4})`}
        fill={`url(#${ids.spec})`}
        opacity={color === "black" ? 0.55 : 0.95}
      />
      <ellipse
        cx={r * 0.08}
        cy={r * 0.6}
        rx={r * 0.52}
        ry={r * 0.22}
        fill={`url(#${ids.spec})`}
        opacity={color === "black" ? 0.1 : 0.35}
      />
    </>
  );
}

export const Board = memo(BoardImpl);
export default Board;
