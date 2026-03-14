"use client";

import { use } from "react";
import { GameProvider } from "@/lib/GameContext";
import GameView from "@/components/GameView";

export default function GamePage({
  params,
}: {
  params: Promise<{ roomId: string }>;
}) {
  const { roomId } = use(params);

  return (
    <GameProvider>
      <GameView roomId={roomId} />
    </GameProvider>
  );
}
