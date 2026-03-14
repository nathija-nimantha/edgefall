"use client";

import { useEffect, useRef } from "react";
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
  const { state, dispatch, setOnMoveCallback } = useGame();
  const hasJoined = useRef(false);
  const gameStateRef = useRef<GameState>(state.gameState);

  useEffect(() => {
    gameStateRef.current = state.gameState;
  }, [state.gameState]);

  useEffect(() => {
    if (hasJoined.current) return;
    hasJoined.current = true;

    const clientId = `player-${Math.random().toString(36).slice(2, 9)}`;
    const ably = new Ably.Realtime({
      authUrl: "/api/ably-token",
      authMethod: "GET",
      authParams: { clientId },
    });

    const channel = ably.channels.get(`abalone:${roomId}`);

    // Register the move callback so local moves get sent via Ably
    setOnMoveCallback((marbles: Coord[], direction: Coord) => {
      channel.publish("move", { marbles, direction });
    });

    ably.connection.on("connected", async () => {
      await channel.presence.enter({ clientId });
      const members = await channel.presence.get();
      let assignedPlayer: Player;

      if (members.length <= 1) {
        assignedPlayer = "black";
      } else {
        assignedPlayer = "white";
        dispatch({ type: "SET_OPPONENT_CONNECTED", connected: true });
        dispatch({ type: "SET_GAME_STARTED", started: true });
        channel.publish("request-sync", {});
      }
      dispatch({ type: "SET_LOCAL_PLAYER", player: assignedPlayer });
    });

    channel.presence.subscribe("enter", async () => {
      const members = await channel.presence.get();
      if (members.length === 2) {
        dispatch({ type: "SET_OPPONENT_CONNECTED", connected: true });
        dispatch({ type: "SET_GAME_STARTED", started: true });
      }
    });

    channel.presence.subscribe("leave", () => {
      dispatch({ type: "SET_OPPONENT_CONNECTED", connected: false });
    });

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
      channel.publish("sync", serializeGameState(gameStateRef.current));
    });

    channel.subscribe("draw", (msg: Ably.Message) => {
      if (msg.connectionId === ably.connection.id) return;
      const { action, player } = msg.data;
      if (action === "offer") dispatch({ type: "OFFER_DRAW", player });
      else if (action === "accept") dispatch({ type: "ACCEPT_DRAW" });
    });

    return () => {
      channel.presence.leave();
      channel.unsubscribe();
      channel.presence.unsubscribe();
      ably.close();
      hasJoined.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  return null;
}
