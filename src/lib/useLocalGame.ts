"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import {
  createGame,
  opponentOf,
  playMove,
  replay,
  resign as resignGame,
  type GameState,
  type LayoutId,
  type Move,
  type Player,
} from "./engine";
import { chooseMove, type BotLevel, type BotRequest } from "./bot";
import { nextSelection } from "./selection";
import { play } from "./sound";
import { restoreGame, serializeGame } from "./savedGame";

export interface LocalGameOptions {
  layout: LayoutId;
  /** When set, this colour is played by the bot. */
  bot?: { side: Player; level: BotLevel };
  /** Session-storage key: the game survives page changes and refreshes in this tab. */
  storageKey?: string;
}

interface State {
  game: GameState;
  selection: number[];
  /** False until any saved game has been restored; nothing is saved or played before that. */
  ready: boolean;
}

type Action =
  | { type: "select"; cell: number; actor: Player }
  | { type: "clear" }
  | { type: "move"; move: Move }
  | { type: "undo"; plies: number }
  | { type: "resign"; who: Player }
  | { type: "reset"; layout: LayoutId }
  | { type: "restore"; game: GameState | null };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "select":
      if (state.game.result || state.game.turn !== action.actor) return state;
      return { ...state, selection: nextSelection(state.game.board, state.selection, action.cell, action.actor) };
    case "clear":
      return state.selection.length ? { ...state, selection: [] } : state;
    case "move": {
      const next = playMove(state.game, action.move);
      return next ? { ...state, game: next, selection: [] } : state;
    }
    case "undo": {
      const keep = Math.max(0, state.game.history.length - action.plies);
      const moves = state.game.history.slice(0, keep).map((m) => ({ cells: m.cells, dir: m.dir }));
      const game = replay(state.game.layout, moves);
      return game ? { ...state, game, selection: [] } : state;
    }
    case "resign":
      return { ...state, game: resignGame(state.game, action.who), selection: [] };
    case "reset":
      return { ...state, game: createGame(action.layout), selection: [] };
    case "restore":
      if (state.ready) return state;
      return { game: action.game ?? state.game, selection: [], ready: true };
  }
}

/** Runs the bot in a Web Worker so deep searches never block the UI. */
function useBotWorker() {
  const workerRef = useRef<Worker | null>(null);
  const seq = useRef(0);

  useEffect(() => {
    try {
      workerRef.current = new Worker(new URL("./bot.worker.ts", import.meta.url), { type: "module" });
    } catch {
      workerRef.current = null;
    }
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, []);

  return useCallback((req: BotRequest): { promise: Promise<Move | null>; cancel: () => void } => {
    const id = ++seq.current;
    const worker = workerRef.current;
    let cancelled = false;
    if (!worker) {
      const promise = new Promise<Move | null>((resolve) =>
        setTimeout(() => resolve(cancelled ? null : chooseMove(req)), 30),
      );
      return { promise, cancel: () => (cancelled = true) };
    }
    let onMsg: ((e: MessageEvent) => void) | null = null;
    const promise = new Promise<Move | null>((resolve) => {
      onMsg = (e: MessageEvent<{ id: number; move: Move | null }>) => {
        if (e.data.id !== id) return;
        worker.removeEventListener("message", onMsg!);
        resolve(cancelled ? null : e.data.move);
      };
      worker.addEventListener("message", onMsg);
      worker.postMessage({ id, req });
    });
    return {
      promise,
      cancel: () => {
        cancelled = true;
      },
    };
  }, []);
}

const STORAGE_PREFIX = "edgefall:game:";

export function useLocalGame({ layout, bot, storageKey }: LocalGameOptions) {
  const [state, dispatch] = useReducer(reducer, layout, (l) => ({ game: createGame(l), selection: [], ready: false }));
  const [thinking, setThinking] = useState(false);
  const runBot = useBotWorker();
  const { game } = state;

  const botSide = bot?.side ?? null;
  const botLevel = bot?.level ?? "medium";
  const actor: Player | null = game.result ? null : botSide === game.turn ? null : game.turn;

  // Restore a saved game once, after mount (session storage isn't available during server rendering).
  useEffect(() => {
    let saved: GameState | null = null;
    if (storageKey) {
      try {
        saved = restoreGame(JSON.parse(sessionStorage.getItem(STORAGE_PREFIX + storageKey) ?? "null"), layout);
      } catch {
        saved = null;
      }
    }
    dispatch({ type: "restore", game: saved });
  }, [storageKey, layout]);

  // Save after every change (only once restored, so a fresh board never overwrites a saved game).
  useEffect(() => {
    if (!storageKey || !state.ready) return;
    try {
      sessionStorage.setItem(STORAGE_PREFIX + storageKey, JSON.stringify(serializeGame(game)));
    } catch {
      /* storage full or unavailable: the game still works, it just won't survive a reload */
    }
  }, [storageKey, state.ready, game]);

  // Bot turn
  useEffect(() => {
    if (!state.ready || !botSide || game.result || game.turn !== botSide) return;
    const started = performance.now();
    const job = runBot({ board: Array.from(game.board), side: botSide, level: botLevel });
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Defer the state update so it isn't a synchronous setState inside the effect body.
    const showThinking = setTimeout(() => setThinking(true), 0);
    job.promise.then((move) => {
      if (!move) return;
      // Keep a minimum "thinking" beat so moves don't feel instantaneous.
      const wait = Math.max(0, 520 - (performance.now() - started));
      timer = setTimeout(() => {
        setThinking(false);
        dispatch({ type: "move", move });
      }, wait);
    });
    return () => {
      job.cancel();
      clearTimeout(showThinking);
      if (timer) clearTimeout(timer);
      setThinking(false);
    };
  }, [state.ready, botSide, botLevel, game, runBot]);

  const select = useCallback(
    (cell: number) => {
      if (!actor) return;
      play("select");
      dispatch({ type: "select", cell, actor });
    },
    [actor],
  );

  const move = useCallback(
    (dir: number) => {
      if (!state.selection.length) return;
      dispatch({ type: "move", move: { cells: state.selection, dir } });
    },
    [state.selection],
  );

  const clear = useCallback(() => dispatch({ type: "clear" }), []);

  // Undo returns to the human's previous turn; after a resignation it simply takes the resignation back.
  const undoPlies = game.result?.kind === "resign" ? 0 : botSide ? (game.turn === botSide ? 1 : 2) : 1;
  const canUndo = undoPlies === 0 || game.history.length >= undoPlies;
  const undo = useCallback(() => {
    if (canUndo) dispatch({ type: "undo", plies: undoPlies });
  }, [canUndo, undoPlies]);

  const resign = useCallback(() => {
    const who = botSide ? opponentOf(botSide) : game.turn;
    dispatch({ type: "resign", who });
  }, [botSide, game.turn]);

  const reset = useCallback((l?: LayoutId) => dispatch({ type: "reset", layout: l ?? game.layout }), [game.layout]);

  return { game, selection: state.selection, actor, thinking, select, move, clear, undo, canUndo, resign, reset };
}
