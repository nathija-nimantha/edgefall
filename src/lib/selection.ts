import { isValidSelection, nb, type Board, type Player } from "./engine.ts";

/**
 * Smart selection: toggles a marble, fills a one-cell gap in a line,
 * and starts a fresh selection when the clicked marble can't join the current one.
 */
export function nextSelection(board: Board, current: number[], cell: number, player: Player): number[] {
  if (current.includes(cell)) {
    const rest = current.filter((c) => c !== cell);
    return rest.length && isValidSelection(board, rest, player) ? rest : [];
  }
  const grown = [...current, cell].sort((a, b) => a - b);
  if (isValidSelection(board, grown, player)) return grown;
  if (current.length === 1) {
    // Clicked two cells away in a straight line: include the marble in between.
    for (let d = 0; d < 6; d++) {
      const mid = nb(current[0], d);
      if (mid >= 0 && nb(mid, d) === cell) {
        const line = [current[0], mid, cell].sort((a, b) => a - b);
        if (isValidSelection(board, line, player)) return line;
      }
    }
  }
  return isValidSelection(board, [cell], player) ? [cell] : current;
}
