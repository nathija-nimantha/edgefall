// Small static rule diagrams: a patch of the hex grid with marbles and arrows.

type Piece = "b" | "w" | "t" | "x";
export interface DiagramProps {
  /** Cells as [q, r, piece]; t = destination, x = marble leaving the board. */
  cells: [number, number, Piece][];
  /** Arrows as [q, r, dir] drawn from a cell in a direction; colour by kind. */
  arrows?: [number, number, number, "move" | "push"][];
  /** Patch radius (2 or 3). */
  radius?: number;
  /** Draw the board edge on this side (direction index whose neighbours are off-board). */
  edge?: number;
  caption: string;
  verdict?: "legal" | "illegal";
}

const S = 10;
const SQ3 = Math.sqrt(3);
const DIRS = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
];
const px = (q: number, r: number) => ({ x: S * SQ3 * (q + r / 2), y: S * 1.5 * r });

export function Diagram({ cells, arrows = [], radius = 2, edge, caption, verdict }: DiagramProps) {
  const grid: [number, number][] = [];
  for (let r = -radius; r <= radius; r++)
    for (let q = -radius; q <= radius; q++) if (Math.abs(q + r) <= radius) grid.push([q, r]);
  const pieces = new Map(cells.map(([q, r, p]) => [`${q},${r}`, p]));
  const w = S * SQ3 * (radius * 2 + 1) + 14;
  const h = S * 1.5 * radius * 2 + S * 2 + 14;

  let edgeLine: { x1: number; y1: number; x2: number; y2: number } | null = null;
  if (edge !== undefined) {
    const [dq, dr] = DIRS[edge];
    const out = px(dq * (radius + 0.62), dr * (radius + 0.62));
    const len = Math.hypot(out.x, out.y);
    const nx = -out.y / len;
    const ny = out.x / len;
    const half = S * SQ3 * radius * 0.62;
    edgeLine = { x1: out.x + nx * half, y1: out.y + ny * half, x2: out.x - nx * half, y2: out.y - ny * half };
  }

  return (
    <figure className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-ink-2/70 p-4">
      <svg viewBox={`${-w / 2} ${-h / 2} ${w} ${h}`} className="w-full max-w-[220px]" role="img" aria-label={caption}>
        <defs>
          <radialGradient id="dg-o" cx=".36" cy=".3" r=".8">
            <stop offset="0" stopColor="#6a7184" />
            <stop offset=".3" stopColor="#2a2e3a" />
            <stop offset="1" stopColor="#040406" />
          </radialGradient>
          <radialGradient id="dg-p" cx=".36" cy=".3" r=".8">
            <stop offset="0" stopColor="#fff" />
            <stop offset=".5" stopColor="#ede8de" />
            <stop offset="1" stopColor="#a89f90" />
          </radialGradient>
          <marker id="dg-arrow-move" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto">
            <path d="M0 0 L10 5 L0 10 z" fill="var(--color-glacier)" />
          </marker>
          <marker id="dg-arrow-push" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto">
            <path d="M0 0 L10 5 L0 10 z" fill="var(--color-ember)" />
          </marker>
        </defs>
        {edgeLine && (
          <line {...edgeLine} stroke="var(--color-ember)" strokeWidth={1.4} strokeDasharray="3 3" opacity={0.7} />
        )}
        {grid.map(([q, r]) => {
          const p = px(q, r);
          const piece = pieces.get(`${q},${r}`);
          return (
            <g key={`${q},${r}`} transform={`translate(${p.x} ${p.y})`}>
              <circle r={S * 0.68} fill="#191c24" stroke="rgba(255,255,255,0.05)" />
              {piece === "b" && <circle r={S * 0.78} fill="url(#dg-o)" />}
              {piece === "w" && <circle r={S * 0.78} fill="url(#dg-p)" />}
              {piece === "t" && (
                <circle r={S * 0.7} fill="none" stroke="var(--color-glacier)" strokeWidth={1.2} strokeDasharray="2.5 2" />
              )}
            </g>
          );
        })}
        {cells
          .filter(([, , p]) => p === "x")
          .map(([q, r]) => {
            const p = px(q, r);
            return (
              <g key={`x${q},${r}`} transform={`translate(${p.x} ${p.y})`} opacity={0.55}>
                <circle r={S * 0.78} fill="url(#dg-p)" />
                <path d="M-4 -4 L4 4 M4 -4 L-4 4" stroke="var(--color-ember)" strokeWidth={1.8} strokeLinecap="round" />
              </g>
            );
          })}
        {arrows.map(([q, r, d, kind], i) => {
          const a = px(q, r);
          const b = px(q + DIRS[d][0], r + DIRS[d][1]);
          const from = { x: a.x + (b.x - a.x) * 0.12, y: a.y + (b.y - a.y) * 0.12 };
          const to = { x: a.x + (b.x - a.x) * 0.72, y: a.y + (b.y - a.y) * 0.72 };
          return (
            <g key={i}>
              <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="#0a0b0f" strokeWidth={4.6} strokeLinecap="round" opacity={0.8} />
              <line
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke={kind === "move" ? "var(--color-glacier)" : "var(--color-ember)"}
                strokeWidth={2.2}
                strokeLinecap="round"
                markerEnd={`url(#dg-arrow-${kind})`}
              />
            </g>
          );
        })}
      </svg>
      <figcaption className="text-center text-sm leading-snug text-muted">
        {verdict && (
          <span className={`mr-1.5 font-semibold ${verdict === "legal" ? "text-glacier" : "text-ember-soft"}`}>
            {verdict === "legal" ? "✓" : "✕"}
          </span>
        )}
        {caption}
      </figcaption>
    </figure>
  );
}
