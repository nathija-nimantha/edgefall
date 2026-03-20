"use client";

import { useEffect, useRef, useState } from "react";
import * as Ably from "ably";
import { useGame } from "@/lib/GameContext";
import {
  Coord,
  Player,
  GameState,
  applyMoveToGameState,
  serializeGameState,
  deserializeGameState,
} from "@/lib/abaloneEngine";

interface MultiplayerHandlerProps {
  roomId: string;
}

export default function MultiplayerHandler({ roomId }: MultiplayerHandlerProps) {
  const { state, dispatch, setOnMoveCallback, setOnDrawCallback } = useGame();
  const gameStateRef = useRef<GameState>(state.gameState);
  const ablyRef = useRef<Ably.Realtime | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    gameStateRef.current = state.gameState;
  }, [state.gameState]);

  useEffect(() => {
    // Clean up any previous connection
    if (ablyRef.current) {
      ablyRef.current.close();
      ablyRef.current = null;
    }

    const clientId = `player-${Math.random().toString(36).slice(2, 9)}`;

    let ably: Ably.Realtime;
    try {
      ably = new Ably.Realtime({
        authUrl: "/api/ably-token",
        authMethod: "GET",
        authParams: { clientId },
        autoConnect: true,
      });
    } catch (e) {
      setError("Failed to initialize Ably client");
      return;
    }

    ablyRef.current = ably;

    const channel = ably.channels.get(`abalone:${roomId}`);

    // Register callbacks so local actions get sent via Ably
    setOnMoveCallback((marbles: Coord[], direction: Coord) => {
      channel.publish("move", { marbles, direction }).catch(console.error);
    });

    setOnDrawCallback((action, player) => {
      channel.publish("draw", { action, player }).catch(console.error);
    });

    // Handle connection state changes
    ably.connection.on("connected", async () => {
      setError(null);

      try {
        await channel.presence.enter({ clientId });
        const members = await channel.presence.get();
        let assignedPlayer: Player;

        if (members.length <= 1) {
          assignedPlayer = "black";
        } else {
          assignedPlayer = "white";
          dispatch({ type: "SET_OPPONENT_CONNECTED", connected: true });
          dispatch({ type: "SET_GAME_STARTED", started: true });
          channel.publish("request-sync", {}).catch(console.error);
        }
        dispatch({ type: "SET_LOCAL_PLAYER", player: assignedPlayer });
      } catch (e) {
        console.error("Presence error:", e);
        setError("Failed to join game room");
      }
    });

    ably.connection.on("failed", (stateChange) => {
      console.error("Ably connection failed:", stateChange);
      setError("Connection failed. Check your Ably API key configuration.");
    });

    ably.connection.on("disconnected", () => {
      setError("Disconnected. Reconnecting...");
    });

    ably.connection.on("suspended", () => {
      setError("Connection suspended. Please refresh the page.");
    });

    // Presence events
    channel.presence.subscribe("enter", async () => {
      try {
        const members = await channel.presence.get();
        if (members.length === 2) {
          dispatch({ type: "SET_OPPONENT_CONNECTED", connected: true });
          dispatch({ type: "SET_GAME_STARTED", started: true });
        }
      } catch (e) {
        console.error("Presence get error:", e);
      }
    });

    channel.presence.subscribe("leave", () => {
      dispatch({ type: "SET_OPPONENT_CONNECTED", connected: false });
    });

    // Game events
    channel.subscribe("move", (msg: Ably.Message) => {
      if (msg.connectionId === ably.connection.id) return;
      const { marbles, direction } = msg.data;
      const newState = applyMoveToGameState(gameStateRef.current, marbles, direction);
      if (newState) {
        dispatch({ type: "SET_GAME_STATE", state: newState });
      }
    });

    channel.subscribe("sync", (msg: Ably.Message) => {
      if (msg.connectionId === ably.connection.id) return;
      dispatch({ type: "SET_GAME_STATE", state: deserializeGameState(msg.data) });
    });

    channel.subscribe("request-sync", (msg: Ably.Message) => {
      if (msg.connectionId === ably.connection.id) return;
      channel.publish("sync", serializeGameState(gameStateRef.current)).catch(console.error);
    });

    channel.subscribe("draw", (msg: Ably.Message) => {
      if (msg.connectionId === ably.connection.id) return;
      const { action, player } = msg.data;
      if (action === "offer") dispatch({ type: "OFFER_DRAW", player });
      else if (action === "accept") dispatch({ type: "ACCEPT_DRAW" });
      else if (action === "decline") dispatch({ type: "DECLINE_DRAW" });
    });

    return () => {
      channel.presence.leave().catch(() => {});
      channel.unsubscribe();
      channel.presence.unsubscribe();
      ably.connection.off();
      ably.close();
      ablyRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  if (error) {
    return (
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-red-900/90 backdrop-blur-sm text-red-200 px-4 py-2 rounded-lg text-sm border border-red-700/50 max-w-md text-center">
        {error}
      </div>
    );
  }

  return null;
}
