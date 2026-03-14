import { Coord } from "./abaloneEngine";

// Convert axial hex coordinates to pixel coordinates for rendering
// Using flat-top hexagons
export function hexToPixel(coord: Coord, size: number): { x: number; y: number } {
  const x = size * (3 / 2 * coord.q);
  const y = size * (Math.sqrt(3) / 2 * coord.q + Math.sqrt(3) * coord.r);
  return { x, y };
}

// Get the center of the board in pixel coordinates
export function getBoardCenter(size: number): { x: number; y: number } {
  return { x: 0, y: 0 }; // Origin is the center
}

// Calculate the bounding box for the entire board
export function getBoardBounds(size: number): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
} {
  const n = 4;
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;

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

  // Add padding for marble radius
  const padding = size * 1.2;
  minX -= padding;
  maxX += padding;
  minY -= padding;
  maxY += padding;

  return {
    minX,
    maxX,
    minY,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
  };
}
