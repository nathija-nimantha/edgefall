// Bot AI for Abalone - evaluates all legal moves and picks the best one

import {
  GameState,
  Player,
  Coord,
  CellState,
  HEX_DIRECTIONS,
  coordKey,
  coordAdd,
  coordEqual,
  areNeighbors,
  isOnBoard,
  isValidSelection,
  validateAndApplyMove,
} from "./abaloneEngine";

interface ScoredMove {
  marbles: Coord[];
  direction: Coord;
  score: number;
}

// Evaluate a board position from the bot's perspective
function evaluateBoard(board: Map<string, CellState>, botPlayer: Player): number {
  const opponent: Player = botPlayer === "black" ? "white" : "black";
  let score = 0;

  const botMarbles: Coord[] = [];
  const oppMarbles: Coord[] = [];

  board.forEach((cell, key) => {
    if (cell === botPlayer) {
      const [q, r] = key.split(",").map(Number);
      botMarbles.push({ q, r });
    } else if (cell === opponent) {
      const [q, r] = key.split(",").map(Number);
      oppMarbles.push({ q, r });
    }
  });

  // Material advantage (huge weight — captures are the win condition)
  score += (oppMarbles.length < 14 ? (14 - oppMarbles.length) * 1000 : 0);
  score -= (botMarbles.length < 14 ? (14 - botMarbles.length) * 1000 : 0);

  // Center control — marbles closer to center are safer and stronger
  for (const m of botMarbles) {
    const dist = Math.max(Math.abs(m.q), Math.abs(m.r), Math.abs(-m.q - m.r));
    score += (4 - dist) * 8; // center=32, edge=0
  }
  for (const m of oppMarbles) {
    const dist = Math.max(Math.abs(m.q), Math.abs(m.r), Math.abs(-m.q - m.r));
    score -= (4 - dist) * 5; // penalize opponent being centralized (less than own bonus)
  }

  // Cohesion — friendly neighbors make groups stronger
  for (const m of botMarbles) {
    for (const dir of HEX_DIRECTIONS) {
      const neighbor = coordAdd(m, dir);
      if (board.get(coordKey(neighbor)) === botPlayer) {
        score += 3;
      }
    }
  }

  // Opponent edge vulnerability — opponent marbles on the rim are targets
  for (const m of oppMarbles) {
    const dist = Math.max(Math.abs(m.q), Math.abs(m.r), Math.abs(-m.q - m.r));
    if (dist === 4) score += 6; // on the very edge
    if (dist === 3) score += 2; // one step from edge
  }

  return score;
}

// Get all marbles belonging to a player
function getPlayerMarbles(board: Map<string, CellState>, player: Player): Coord[] {
  const marbles: Coord[] = [];
  board.forEach((cell, key) => {
    if (cell === player) {
      const [q, r] = key.split(",").map(Number);
      marbles.push({ q, r });
    }
  });
  return marbles;
}

// Generate all valid marble selections (1, 2, or 3 marbles)
function generateSelections(board: Map<string, CellState>, player: Player): Coord[][] {
  const marbles = getPlayerMarbles(board, player);
  const selections: Coord[][] = [];

  // Single marbles
  for (const m of marbles) {
    selections.push([m]);
  }

  // Pairs — only neighbors
  for (let i = 0; i < marbles.length; i++) {
    for (let j = i + 1; j < marbles.length; j++) {
      if (areNeighbors(marbles[i], marbles[j])) {
        selections.push([marbles[i], marbles[j]]);
      }
    }
  }

  // Triples — extend each pair by one neighbor in the line direction
  for (let i = 0; i < marbles.length; i++) {
    for (let j = i + 1; j < marbles.length; j++) {
      if (!areNeighbors(marbles[i], marbles[j])) continue;
      // The direction from i to j
      const dir: Coord = {
        q: marbles[j].q - marbles[i].q,
        r: marbles[j].r - marbles[i].r,
      };
      // Extend in the same direction
      const next = coordAdd(marbles[j], dir);
      if (isOnBoard(next) && board.get(coordKey(next)) === player) {
        // Avoid duplicate triples: only add if next is "after" j in index
        const triple = [marbles[i], marbles[j], next];
        if (isValidSelection(board, triple, player)) {
          selections.push(triple);
        }
      }
      // Extend in the opposite direction
      const prev: Coord = { q: marbles[i].q - dir.q, r: marbles[i].r - dir.r };
      if (isOnBoard(prev) && board.get(coordKey(prev)) === player) {
        const triple = [prev, marbles[i], marbles[j]];
        if (isValidSelection(board, triple, player)) {
          // Deduplicate: only add if prev index < i
          const prevIdx = marbles.findIndex(
            (m) => m.q === prev.q && m.r === prev.r
          );
          if (prevIdx < i) {
            // Already handled when we processed (prevIdx, i) pair
            continue;
          }
          selections.push(triple);
        }
      }
    }
  }

  return selections;
}

// Pick the best move for the bot
export function getBotMove(
  gameState: GameState,
  botPlayer: Player
): { marbles: Coord[]; direction: Coord } | null {
  const { board } = gameState;
  const selections = generateSelections(board, botPlayer);

  let bestMove: ScoredMove | null = null;

  for (const marbles of selections) {
    for (const dir of HEX_DIRECTIONS) {
      const result = validateAndApplyMove(board, marbles, dir, botPlayer);
      if (!result.valid || !result.newBoard) continue;

      // Immediate capture bonus (on top of board evaluation)
      const ejections = result.ejected?.length ?? 0;
      const captureBonus = ejections * 5000;

      const boardScore = evaluateBoard(result.newBoard, botPlayer);
      const score = boardScore + captureBonus;

      if (!bestMove || score > bestMove.score) {
        bestMove = { marbles, direction: dir, score };
      }
    }
  }

  if (!bestMove) return null;

  // Among moves with similar scores, add a tiny bit of randomness for variety
  const threshold = bestMove.score - 15;
  const goodMoves: ScoredMove[] = [];

  for (const marbles of selections) {
    for (const dir of HEX_DIRECTIONS) {
      const result = validateAndApplyMove(board, marbles, dir, botPlayer);
      if (!result.valid || !result.newBoard) continue;

      const ejections = result.ejected?.length ?? 0;
      const captureBonus = ejections * 5000;
      const boardScore = evaluateBoard(result.newBoard, botPlayer);
      const score = boardScore + captureBonus;

      if (score >= threshold) {
        goodMoves.push({ marbles, direction: dir, score });
      }
    }
  }

  // Weighted random pick from top moves (higher score = more likely)
  if (goodMoves.length > 0) {
    const minScore = goodMoves[goodMoves.length - 1].score;
    const weights = goodMoves.map((m) => m.score - minScore + 1);
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let rand = Math.random() * totalWeight;
    for (let i = 0; i < goodMoves.length; i++) {
      rand -= weights[i];
      if (rand <= 0) {
        return { marbles: goodMoves[i].marbles, direction: goodMoves[i].direction };
      }
    }
    return { marbles: goodMoves[0].marbles, direction: goodMoves[0].direction };
  }

  return { marbles: bestMove.marbles, direction: bestMove.direction };
}
