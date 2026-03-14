// Abalone Game Engine - Pure functions for game logic
// Uses Axial coordinate system (q, r) for hexagonal grid

export type Player = "black" | "white";
export type CellState = Player | null;

export interface Coord {
  q: number;
  r: number;
}

export interface GameState {
  board: Map<string, CellState>;
  currentPlayer: Player;
  capturedBlack: number;
  capturedWhite: number;
  winner: Player | null;
  drawOfferedBy: Player | null;
}

export interface Move {
  marbles: Coord[];
  direction: Coord;
}

// The 6 hex directions in axial coordinates
export const HEX_DIRECTIONS: Coord[] = [
  { q: 1, r: 0 },   // East
  { q: 1, r: -1 },  // NE
  { q: 0, r: -1 },  // NW
  { q: -1, r: 0 },  // West
  { q: -1, r: 1 },  // SW
  { q: 0, r: 1 },   // SE
];

export function coordKey(c: Coord): string {
  return `${c.q},${c.r}`;
}

export function parseKey(key: string): Coord {
  const [q, r] = key.split(",").map(Number);
  return { q, r };
}

export function coordEqual(a: Coord, b: Coord): boolean {
  return a.q === b.q && a.r === b.r;
}

export function coordAdd(a: Coord, b: Coord): Coord {
  return { q: a.q + b.q, r: a.r + b.r };
}

export function coordSub(a: Coord, b: Coord): Coord {
  return { q: a.q - b.q, r: a.r - b.r };
}

export function coordNeg(c: Coord): Coord {
  return { q: -c.q, r: -c.r };
}

// Cube coordinate (q, r, s) where s = -q - r
function cubeDistance(a: Coord, b: Coord): number {
  const dq = Math.abs(a.q - b.q);
  const dr = Math.abs(a.r - b.r);
  const ds = Math.abs((-a.q - a.r) - (-b.q - b.r));
  return Math.max(dq, dr, ds);
}

export function areNeighbors(a: Coord, b: Coord): boolean {
  return cubeDistance(a, b) === 1;
}

// Generate all valid board positions for a hex board of side length 5
export function generateBoardPositions(): Coord[] {
  const positions: Coord[] = [];
  const n = 4; // side length 5 means radius 4
  for (let q = -n; q <= n; q++) {
    for (let r = -n; r <= n; r++) {
      const s = -q - r;
      if (Math.abs(s) <= n) {
        positions.push({ q, r });
      }
    }
  }
  return positions;
}

export function isOnBoard(c: Coord): boolean {
  const s = -c.q - c.r;
  return Math.abs(c.q) <= 4 && Math.abs(c.r) <= 4 && Math.abs(s) <= 4;
}

// Standard Abalone starting position
export function createInitialBoard(): Map<string, CellState> {
  const board = new Map<string, CellState>();
  const positions = generateBoardPositions();

  for (const pos of positions) {
    board.set(coordKey(pos), null);
  }

  // Black starting positions (top rows)
  // Row r=-4: all 5 positions
  for (let q = 0; q <= 4; q++) {
    board.set(coordKey({ q, r: -4 }), "black");
  }
  // Row r=-3: all 6 positions
  for (let q = -1; q <= 4; q++) {
    board.set(coordKey({ q, r: -3 }), "black");
  }
  // Row r=-2: middle 3 positions (q=0,1,2)
  board.set(coordKey({ q: 0, r: -2 }), "black");
  board.set(coordKey({ q: 1, r: -2 }), "black");
  board.set(coordKey({ q: 2, r: -2 }), "black");

  // White starting positions (bottom rows)
  // Row r=4: all 5 positions
  for (let q = -4; q <= 0; q++) {
    board.set(coordKey({ q, r: 4 }), "white");
  }
  // Row r=3: all 6 positions
  for (let q = -4; q <= 1; q++) {
    board.set(coordKey({ q, r: 3 }), "white");
  }
  // Row r=2: middle 3 positions
  board.set(coordKey({ q: -2, r: 2 }), "white");
  board.set(coordKey({ q: -1, r: 2 }), "white");
  board.set(coordKey({ q: 0, r: 2 }), "white");

  return board;
}

export function createInitialGameState(): GameState {
  return {
    board: createInitialBoard(),
    currentPlayer: "black",
    capturedBlack: 0,
    capturedWhite: 0,
    winner: null,
    drawOfferedBy: null,
  };
}

// Check if marbles form a valid selection (1-3 same-color marbles in a line)
export function isValidSelection(
  board: Map<string, CellState>,
  marbles: Coord[],
  player: Player
): boolean {
  if (marbles.length === 0 || marbles.length > 3) return false;

  // All marbles must belong to the player
  for (const m of marbles) {
    if (board.get(coordKey(m)) !== player) return false;
  }

  if (marbles.length === 1) return true;

  if (marbles.length === 2) {
    return areNeighbors(marbles[0], marbles[1]);
  }

  // 3 marbles: must be collinear and contiguous
  if (marbles.length === 3) {
    return areCollinearAndContiguous(marbles);
  }

  return false;
}

function areCollinearAndContiguous(marbles: Coord[]): boolean {
  // Try all orderings to find one that forms a line
  const perms = [
    [marbles[0], marbles[1], marbles[2]],
    [marbles[0], marbles[2], marbles[1]],
    [marbles[1], marbles[0], marbles[2]],
  ];

  for (const [a, b, c] of perms) {
    const d1 = coordSub(b, a);
    const d2 = coordSub(c, b);
    if (coordEqual(d1, d2) && cubeDistance(a, b) === 1 && cubeDistance(b, c) === 1) {
      // Check it's a valid hex direction
      if (HEX_DIRECTIONS.some((dir) => coordEqual(dir, d1))) {
        return true;
      }
    }
  }
  return false;
}

// Sort marbles along a direction so the "front" marble (in movement direction) is last
function sortMarblesAlongDirection(marbles: Coord[], dir: Coord): Coord[] {
  return [...marbles].sort((a, b) => {
    const projA = a.q * dir.q + a.r * dir.r;
    const projB = b.q * dir.q + b.r * dir.r;
    return projA - projB;
  });
}

// Get the line direction of a group of marbles (returns one of 6 hex directions or null)
function getLineDirection(marbles: Coord[]): Coord | null {
  if (marbles.length < 2) return null;

  // Try each pair
  for (let i = 0; i < marbles.length; i++) {
    for (let j = i + 1; j < marbles.length; j++) {
      const diff = coordSub(marbles[j], marbles[i]);
      const dist = cubeDistance(marbles[i], marbles[j]);
      if (dist > 0) {
        const normalized: Coord = { q: diff.q / dist, r: diff.r / dist };
        if (HEX_DIRECTIONS.some((d) => coordEqual(d, normalized))) {
          return normalized;
        }
      }
    }
  }
  return null;
}

// Determine if a move is inline or broadside
function isMoveInline(marbles: Coord[], direction: Coord): boolean {
  if (marbles.length === 1) return true;
  const lineDir = getLineDirection(marbles);
  if (!lineDir) return false;
  return coordEqual(lineDir, direction) || coordEqual(lineDir, coordNeg(direction));
}

export interface MoveResult {
  valid: boolean;
  newBoard?: Map<string, CellState>;
  pushed?: Coord[];    // opponent marbles that got pushed
  ejected?: Coord[];   // opponent marbles pushed off the board
  reason?: string;
}

export function validateAndApplyMove(
  board: Map<string, CellState>,
  marbles: Coord[],
  direction: Coord,
  player: Player
): MoveResult {
  const opponent: Player = player === "black" ? "white" : "black";

  // Validate direction is a hex direction
  if (!HEX_DIRECTIONS.some((d) => coordEqual(d, direction))) {
    return { valid: false, reason: "Invalid direction" };
  }

  // Validate selection
  if (!isValidSelection(board, marbles, player)) {
    return { valid: false, reason: "Invalid marble selection" };
  }

  const inline = isMoveInline(marbles, direction);

  if (inline) {
    return applyInlineMove(board, marbles, direction, player, opponent);
  } else {
    return applyBroadsideMove(board, marbles, direction, player);
  }
}

function applyInlineMove(
  board: Map<string, CellState>,
  marbles: Coord[],
  direction: Coord,
  player: Player,
  opponent: Player
): MoveResult {
  // Sort marbles along movement direction; last one is the "front"
  const sorted = sortMarblesAlongDirection(marbles, direction);
  const front = sorted[sorted.length - 1];
  const ahead = coordAdd(front, direction);

  // Check if ahead is empty (simple move)
  if (isOnBoard(ahead) && board.get(coordKey(ahead)) === null) {
    const newBoard = new Map(board);
    // Move all marbles forward
    // Clear old positions
    for (const m of sorted) {
      newBoard.set(coordKey(m), null);
    }
    // Set new positions
    for (const m of sorted) {
      newBoard.set(coordKey(coordAdd(m, direction)), player);
    }
    return { valid: true, newBoard, pushed: [], ejected: [] };
  }

  // Check if ahead is off-board (can't move own marbles off)
  if (!isOnBoard(ahead)) {
    return { valid: false, reason: "Cannot move own marbles off the board" };
  }

  // Check for Sumito (pushing)
  if (board.get(coordKey(ahead)) === opponent) {
    return applySumito(board, sorted, direction, player, opponent);
  }

  // Own marble ahead - blocked
  if (board.get(coordKey(ahead)) === player) {
    return { valid: false, reason: "Blocked by own marble" };
  }

  return { valid: false, reason: "Invalid move" };
}

function applySumito(
  board: Map<string, CellState>,
  sortedMarbles: Coord[],
  direction: Coord,
  player: Player,
  opponent: Player
): MoveResult {
  const front = sortedMarbles[sortedMarbles.length - 1];
  const attackerCount = sortedMarbles.length;

  // Count opponent marbles in a line ahead
  const opponentMarbles: Coord[] = [];
  let pos = coordAdd(front, direction);
  while (isOnBoard(pos) && board.get(coordKey(pos)) === opponent) {
    opponentMarbles.push(pos);
    pos = coordAdd(pos, direction);
  }

  if (opponentMarbles.length === 0) {
    return { valid: false, reason: "No opponent marbles to push" };
  }

  // Numerical advantage required
  if (attackerCount <= opponentMarbles.length) {
    return { valid: false, reason: "Need numerical advantage to push" };
  }

  // Check what's behind the opponent line
  const behindOpponent = pos; // already one step past last opponent marble

  // If behind is own marble, can't push
  if (isOnBoard(behindOpponent) && board.get(coordKey(behindOpponent)) === player) {
    return { valid: false, reason: "Blocked by own marble behind opponent" };
  }

  // If behind is another opponent marble beyond what we can push, blocked
  if (isOnBoard(behindOpponent) && board.get(coordKey(behindOpponent)) === opponent) {
    return { valid: false, reason: "Too many opponent marbles to push" };
  }

  // Check if behind is on board (empty space) or off board (ejection)
  const ejected: Coord[] = [];
  const pushed: Coord[] = [...opponentMarbles];

  const newBoard = new Map(board);

  if (!isOnBoard(behindOpponent)) {
    // Last opponent marble gets ejected
    ejected.push(opponentMarbles[opponentMarbles.length - 1]);
  }

  // Move opponent marbles forward (from back to front to avoid overwrite)
  for (let i = opponentMarbles.length - 1; i >= 0; i--) {
    const om = opponentMarbles[i];
    const dest = coordAdd(om, direction);
    newBoard.set(coordKey(om), null);
    if (isOnBoard(dest)) {
      newBoard.set(coordKey(dest), opponent);
    }
    // If not on board, marble is ejected (already tracked)
  }

  // Move own marbles forward
  for (const m of sortedMarbles) {
    newBoard.set(coordKey(m), null);
  }
  for (const m of sortedMarbles) {
    newBoard.set(coordKey(coordAdd(m, direction)), player);
  }

  return { valid: true, newBoard, pushed, ejected };
}

function applyBroadsideMove(
  board: Map<string, CellState>,
  marbles: Coord[],
  direction: Coord,
  player: Player
): MoveResult {
  // All target positions must be empty and on the board
  for (const m of marbles) {
    const dest = coordAdd(m, direction);
    if (!isOnBoard(dest)) {
      return { valid: false, reason: "Broadside move goes off board" };
    }
    // Destination must be empty (and not one of our own marbles being moved,
    // unless it's another marble in the group)
    const destKey = coordKey(dest);
    const isGroupMember = marbles.some((gm) => coordEqual(gm, dest));
    if (!isGroupMember && board.get(destKey) !== null) {
      return { valid: false, reason: "Broadside move blocked" };
    }
  }

  const newBoard = new Map(board);
  // Clear old positions
  for (const m of marbles) {
    newBoard.set(coordKey(m), null);
  }
  // Set new positions
  for (const m of marbles) {
    newBoard.set(coordKey(coordAdd(m, direction)), player);
  }

  return { valid: true, newBoard, pushed: [], ejected: [] };
}

// Get all valid moves for a selection of marbles
export function getValidMoves(
  board: Map<string, CellState>,
  marbles: Coord[],
  player: Player
): { direction: Coord; result: MoveResult }[] {
  const validMoves: { direction: Coord; result: MoveResult }[] = [];

  for (const dir of HEX_DIRECTIONS) {
    const result = validateAndApplyMove(board, marbles, dir, player);
    if (result.valid) {
      validMoves.push({ direction: dir, result });
    }
  }

  return validMoves;
}

// Get the target cells for valid moves (for highlighting)
export function getValidMoveTargets(
  board: Map<string, CellState>,
  marbles: Coord[],
  player: Player
): { target: Coord; direction: Coord; isPush: boolean }[] {
  const targets: { target: Coord; direction: Coord; isPush: boolean }[] = [];
  const validMoves = getValidMoves(board, marbles, player);

  for (const { direction, result } of validMoves) {
    const isPush = (result.pushed?.length ?? 0) > 0;

    if (marbles.length === 1) {
      targets.push({ target: coordAdd(marbles[0], direction), direction, isPush });
    } else {
      const inline = isMoveInline(marbles, direction);
      if (inline) {
        // For inline moves, highlight the space in front of the leading marble
        const sorted = sortMarblesAlongDirection(marbles, direction);
        const front = sorted[sorted.length - 1];
        const ahead = coordAdd(front, direction);
        if (isOnBoard(ahead)) {
          targets.push({ target: ahead, direction, isPush });
        }
      } else {
        // For broadside moves, highlight all destination cells
        for (const m of marbles) {
          const dest = coordAdd(m, direction);
          if (!marbles.some((gm) => coordEqual(gm, dest))) {
            targets.push({ target: dest, direction, isPush });
          }
        }
      }
    }
  }

  return targets;
}

// Apply a move to the game state
export function applyMoveToGameState(
  state: GameState,
  marbles: Coord[],
  direction: Coord
): GameState | null {
  const result = validateAndApplyMove(
    state.board,
    marbles,
    direction,
    state.currentPlayer
  );

  if (!result.valid || !result.newBoard) return null;

  const opponent = state.currentPlayer === "black" ? "white" : "black";
  const ejectedCount = result.ejected?.length ?? 0;

  const newCapturedBlack =
    state.capturedBlack + (state.currentPlayer === "white" ? ejectedCount : 0);
  const newCapturedWhite =
    state.capturedWhite + (state.currentPlayer === "black" ? ejectedCount : 0);

  const winner =
    newCapturedBlack >= 6
      ? "white"
      : newCapturedWhite >= 6
      ? "black"
      : null;

  return {
    board: result.newBoard,
    currentPlayer: opponent,
    capturedBlack: newCapturedBlack,
    capturedWhite: newCapturedWhite,
    winner,
    drawOfferedBy: null,
  };
}

// Serialization for multiplayer sync
export function serializeBoard(board: Map<string, CellState>): Record<string, CellState> {
  const obj: Record<string, CellState> = {};
  board.forEach((val, key) => {
    if (val !== null) {
      obj[key] = val;
    }
  });
  return obj;
}

export function deserializeBoard(obj: Record<string, CellState>): Map<string, CellState> {
  const board = new Map<string, CellState>();
  const positions = generateBoardPositions();
  for (const pos of positions) {
    board.set(coordKey(pos), null);
  }
  for (const [key, val] of Object.entries(obj)) {
    board.set(key, val);
  }
  return board;
}

export function serializeGameState(state: GameState): object {
  return {
    board: serializeBoard(state.board),
    currentPlayer: state.currentPlayer,
    capturedBlack: state.capturedBlack,
    capturedWhite: state.capturedWhite,
    winner: state.winner,
    drawOfferedBy: state.drawOfferedBy,
  };
}

export function deserializeGameState(data: {
  board: Record<string, CellState>;
  currentPlayer: Player;
  capturedBlack: number;
  capturedWhite: number;
  winner: Player | null;
  drawOfferedBy: Player | null;
}): GameState {
  return {
    board: deserializeBoard(data.board),
    currentPlayer: data.currentPlayer,
    capturedBlack: data.capturedBlack,
    capturedWhite: data.capturedWhite,
    winner: data.winner,
    drawOfferedBy: data.drawOfferedBy,
  };
}
