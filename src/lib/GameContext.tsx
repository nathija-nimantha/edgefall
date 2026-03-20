"use client";

import React, { createContext, useContext, useReducer, useCallback, useRef } from "react";
import {
  GameState,
  Player,
  Coord,
  createInitialGameState,
  applyMoveToGameState,
  isValidSelection,
  getValidMoveTargets,
  coordEqual,
  coordKey,
} from "./abaloneEngine";

interface Selection {
  marbles: Coord[];
  validTargets: { target: Coord; direction: Coord; isPush: boolean }[];
}

export type GameMode = "online" | "local" | "bot";

export interface GameContextState {
  gameState: GameState;
  selection: Selection;
  localPlayer: Player | null;
  gameStarted: boolean;
  opponentConnected: boolean;
  gameMode: GameMode;
}

export type GameAction =
  | { type: "SET_GAME_STATE"; state: GameState }
  | { type: "SELECT_MARBLE"; coord: Coord }
  | { type: "DESELECT_MARBLE"; coord: Coord }
  | { type: "CLEAR_SELECTION" }
  | { type: "MAKE_MOVE"; direction: Coord }
  | { type: "SET_LOCAL_PLAYER"; player: Player }
  | { type: "SET_OPPONENT_CONNECTED"; connected: boolean }
  | { type: "SET_GAME_STARTED"; started: boolean }
  | { type: "SET_GAME_MODE"; mode: GameMode }
  | { type: "BOT_MOVE"; marbles: Coord[]; direction: Coord }
  | { type: "OFFER_DRAW"; player: Player }
  | { type: "ACCEPT_DRAW" }
  | { type: "DECLINE_DRAW" }
  | { type: "RESET_GAME" };

function gameReducer(state: GameContextState, action: GameAction): GameContextState {
  switch (action.type) {
    case "SET_GAME_STATE":
      return {
        ...state,
        gameState: action.state,
        selection: { marbles: [], validTargets: [] },
      };

    case "SELECT_MARBLE": {
      const { coord } = action;
      const { gameState, localPlayer } = state;

      if (gameState.currentPlayer !== localPlayer || gameState.winner) return state;
      if (gameState.board.get(coordKey(coord)) !== localPlayer) return state;

      // Already selected? Deselect
      if (state.selection.marbles.some((m) => coordEqual(m, coord))) {
        const newMarbles = state.selection.marbles.filter((m) => !coordEqual(m, coord));
        const validTargets =
          newMarbles.length > 0
            ? getValidMoveTargets(gameState.board, newMarbles, localPlayer)
            : [];
        return { ...state, selection: { marbles: newMarbles, validTargets } };
      }

      if (state.selection.marbles.length >= 3) return state;

      const newMarbles = [...state.selection.marbles, coord];
      if (!isValidSelection(gameState.board, newMarbles, localPlayer)) {
        return state;
      }

      const validTargets = getValidMoveTargets(gameState.board, newMarbles, localPlayer);
      return { ...state, selection: { marbles: newMarbles, validTargets } };
    }

    case "DESELECT_MARBLE": {
      const newMarbles = state.selection.marbles.filter(
        (m) => !coordEqual(m, action.coord)
      );
      const validTargets =
        newMarbles.length > 0 && state.localPlayer
          ? getValidMoveTargets(state.gameState.board, newMarbles, state.localPlayer)
          : [];
      return { ...state, selection: { marbles: newMarbles, validTargets } };
    }

    case "CLEAR_SELECTION":
      return { ...state, selection: { marbles: [], validTargets: [] } };

    case "MAKE_MOVE": {
      const newGameState = applyMoveToGameState(
        state.gameState,
        state.selection.marbles,
        action.direction
      );
      if (!newGameState) return state;
      return {
        ...state,
        gameState: newGameState,
        selection: { marbles: [], validTargets: [] },
      };
    }

    case "BOT_MOVE": {
      const newGameState = applyMoveToGameState(
        state.gameState,
        action.marbles,
        action.direction
      );
      if (!newGameState) return state;
      return {
        ...state,
        gameState: newGameState,
        selection: { marbles: [], validTargets: [] },
      };
    }

    case "SET_LOCAL_PLAYER":
      return { ...state, localPlayer: action.player };

    case "SET_OPPONENT_CONNECTED":
      return { ...state, opponentConnected: action.connected };

    case "SET_GAME_STARTED":
      return { ...state, gameStarted: action.started };

    case "SET_GAME_MODE":
      return { ...state, gameMode: action.mode };

    case "OFFER_DRAW": {
      // In local/bot mode, offering a draw = resign (opponent wins immediately)
      if (state.gameMode === "local" || state.gameMode === "bot") {
        const winner: Player = action.player === "black" ? "white" : "black";
        return {
          ...state,
          gameState: { ...state.gameState, winner, drawOfferedBy: null },
          selection: { marbles: [], validTargets: [] },
        };
      }
      return {
        ...state,
        gameState: { ...state.gameState, drawOfferedBy: action.player },
      };
    }

    case "ACCEPT_DRAW":
      return {
        ...state,
        gameState: { ...state.gameState, winner: "black", drawOfferedBy: null },
      };

    case "DECLINE_DRAW":
      return {
        ...state,
        gameState: { ...state.gameState, drawOfferedBy: null },
      };

    case "RESET_GAME":
      return {
        ...state,
        gameState: createInitialGameState(),
        selection: { marbles: [], validTargets: [] },
      };

    default:
      return state;
  }
}

type MoveCallback = (marbles: Coord[], direction: Coord) => void;
type DrawCallback = (action: "offer" | "accept" | "decline", player?: Player) => void;

interface GameContextValue {
  state: GameContextState;
  dispatch: React.Dispatch<GameAction>;
  selectMarble: (coord: Coord) => void;
  clearSelection: () => void;
  makeMove: (direction: Coord) => Coord[] | null;
  offerDraw: () => void;
  acceptDraw: () => void;
  declineDraw: () => void;
  setOnMoveCallback: (cb: MoveCallback) => void;
  setOnDrawCallback: (cb: DrawCallback) => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(gameReducer, {
    gameState: createInitialGameState(),
    selection: { marbles: [], validTargets: [] },
    localPlayer: null,
    gameStarted: false,
    opponentConnected: false,
    gameMode: "online",
  });

  const onMoveRef = useRef<MoveCallback | null>(null);
  const onDrawRef = useRef<DrawCallback | null>(null);
  const selectionRef = useRef(state.selection);
  const gameStateRef = useRef(state.gameState);
  const localPlayerRef = useRef(state.localPlayer);
  selectionRef.current = state.selection;
  gameStateRef.current = state.gameState;
  localPlayerRef.current = state.localPlayer;

  const selectMarble = useCallback((coord: Coord) => {
    dispatch({ type: "SELECT_MARBLE", coord });
  }, []);

  const clearSelection = useCallback(() => {
    dispatch({ type: "CLEAR_SELECTION" });
  }, []);

  const makeMove = useCallback((direction: Coord): Coord[] | null => {
    const marbles = selectionRef.current.marbles;
    if (marbles.length === 0) return null;

    const newGameState = applyMoveToGameState(
      gameStateRef.current,
      marbles,
      direction
    );
    if (!newGameState) return null;

    dispatch({ type: "MAKE_MOVE", direction });

    // Notify multiplayer handler
    onMoveRef.current?.(marbles, direction);

    return marbles;
  }, []);

  const offerDraw = useCallback(() => {
    const player = localPlayerRef.current;
    if (!player || gameStateRef.current.winner) return;
    dispatch({ type: "OFFER_DRAW", player });
    onDrawRef.current?.("offer", player);
  }, []);

  const acceptDraw = useCallback(() => {
    dispatch({ type: "ACCEPT_DRAW" });
    onDrawRef.current?.("accept");
  }, []);

  const declineDraw = useCallback(() => {
    dispatch({ type: "DECLINE_DRAW" });
    onDrawRef.current?.("decline");
  }, []);

  const setOnMoveCallback = useCallback((cb: MoveCallback) => {
    onMoveRef.current = cb;
  }, []);

  const setOnDrawCallback = useCallback((cb: DrawCallback) => {
    onDrawRef.current = cb;
  }, []);

  return (
    <GameContext.Provider
      value={{ state, dispatch, selectMarble, clearSelection, makeMove, offerDraw, acceptDraw, declineDraw, setOnMoveCallback, setOnDrawCallback }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used within GameProvider");
  return ctx;
}
