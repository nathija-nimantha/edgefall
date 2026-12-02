import type { Player } from "@/lib/engine";

const BG: Record<Player, string> = {
  black: "radial-gradient(circle at 34% 28%, #6a7184 0%, #2a2e3a 28%, #0d0f15 70%, #030306 100%)",
  white: "radial-gradient(circle at 34% 28%, #ffffff 0%, #f4f0e8 35%, #d6cfc2 75%, #a89f90 100%)",
};

/** A small CSS-rendered marble for UI chrome (plates, cards, legends). */
export function MarbleDot({
  color,
  size = 20,
  ghost = false,
  className = "",
}: {
  color: Player;
  size?: number;
  ghost?: boolean;
  className?: string;
}) {
  if (ghost) {
    return (
      <span
        aria-hidden
        className={`inline-block shrink-0 rounded-full border border-dashed border-white/15 ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={`relative inline-block shrink-0 rounded-full ${className}`}
      style={{
        width: size,
        height: size,
        background: BG[color],
        boxShadow:
          color === "black"
            ? "inset 0 -1px 2px rgba(0,0,0,.6), 0 2px 5px rgba(0,0,0,.55)"
            : "inset 0 -1px 2px rgba(0,0,0,.15), 0 2px 5px rgba(0,0,0,.4)",
      }}
    >
      <span
        className="absolute rounded-full"
        style={{
          left: "18%",
          top: "12%",
          width: "40%",
          height: "26%",
          transform: "rotate(-28deg)",
          background: `radial-gradient(ellipse, rgba(255,255,255,${color === "black" ? 0.45 : 0.95}), transparent 70%)`,
        }}
      />
    </span>
  );
}
