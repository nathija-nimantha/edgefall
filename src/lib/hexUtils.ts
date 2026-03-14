import { Coord, generateBoardPositions, coordKey } from "./abaloneEngine";

// Convert axial hex coordinates to pixel coordinates for rendering
export function hexToPixel(coord: Coord, size: number): { x: number; y: number } {
  const x = size * ((3 / 2) * coord.q);
  const y = size * ((Math.sqrt(3) / 2) * coord.q + Math.sqrt(3) * coord.r);
  return { x, y };
}

// Calculate the bounding box for the entire board (including gutter)
export function getBoardBounds(size: number, gutterWidth: number = 0): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
} {
  const n = 4;
  let minX = Infinity,
    maxX = -Infinity;
  let minY = Infinity,
    maxY = -Infinity;

  for (let q = -n; q <= n; q++) {
    for (let r = -n; r <= n; r++) {
      const s = -q - r;
      if (Math.abs(s) <= n) {
        const { x, y } = hexToPixel({ q, r }, size);
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
    }
  }

  const padding = size * 1.2 + gutterWidth;
  minX -= padding;
  maxX += padding;
  minY -= padding;
  maxY += padding;

  return { minX, maxX, minY, maxY, width: maxX - minX, height: maxY - minY };
}

// Get the 6 corner vertices of the hex board boundary as pixel coords
// These are the hex positions at the corners of the board
function getHexCornerCoords(): Coord[] {
  return [
    { q: 4, r: -4 }, // top-right
    { q: 4, r: 0 }, // right
    { q: 0, r: 4 }, // bottom-right
    { q: -4, r: 4 }, // bottom-left
    { q: -4, r: 0 }, // left
    { q: 0, r: -4 }, // top-left
  ];
}

// Generate polygon points for a hexagonal ring at a given scale from center
export function getHexPolygonPoints(
  size: number,
  extraRadius: number = 0
): { x: number; y: number }[] {
  const corners = getHexCornerCoords();
  const points = corners.map((c) => hexToPixel(c, size));

  if (extraRadius === 0) return points;

  // Scale points outward from center by extraRadius
  return points.map((p) => {
    const dist = Math.sqrt(p.x * p.x + p.y * p.y);
    if (dist === 0) return p;
    const scale = (dist + extraRadius) / dist;
    return { x: p.x * scale, y: p.y * scale };
  });
}

// Convert polygon points to SVG path string
export function polygonToSvgPath(points: { x: number; y: number }[]): string {
  return (
    points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ") +
    " Z"
  );
}

// Get edge cells (cells on the boundary of the board)
export function getEdgeCells(): Set<string> {
  const positions = generateBoardPositions();
  const edgeCells = new Set<string>();
  for (const pos of positions) {
    const s = -pos.q - pos.r;
    if (
      Math.abs(pos.q) === 4 ||
      Math.abs(pos.r) === 4 ||
      Math.abs(s) === 4
    ) {
      edgeCells.add(coordKey(pos));
    }
  }
  return edgeCells;
}

// Calculate the exit point for a marble being ejected from a given edge position
// Returns pixel coords of where the marble should animate to (in the gutter)
export function getEjectionTarget(
  coord: Coord,
  size: number,
  gutterDistance: number
): { x: number; y: number } {
  const pos = hexToPixel(coord, size);
  const dist = Math.sqrt(pos.x * pos.x + pos.y * pos.y);
  if (dist === 0) return { x: 0, y: gutterDistance };
  const scale = (dist + gutterDistance) / dist;
  return { x: pos.x * scale, y: pos.y * scale };
}

// Get the collection tray position for a captured marble
// Black captured marbles go to top-left, White to bottom-right
export function getTrayPosition(
  color: "black" | "white",
  index: number,
  size: number,
  boardCenterX: number,
  boardCenterY: number
): { x: number; y: number } {
  const marbleSize = size * 0.7;
  const spacing = marbleSize + 4;

  if (color === "black") {
    // Top tray - above board
    const startX = boardCenterX - (2.5 * spacing);
    return {
      x: startX + index * spacing,
      y: -size * 0.4,
    };
  } else {
    // Bottom tray - below board
    const startX = boardCenterX - (2.5 * spacing);
    return {
      x: startX + index * spacing,
      y: size * 0.4,
    };
  }
}
