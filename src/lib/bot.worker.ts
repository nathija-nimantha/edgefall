/// <reference lib="webworker" />
import { chooseMove, type BotRequest } from "./bot.ts";

self.onmessage = (event: MessageEvent<{ id: number; req: BotRequest }>) => {
  const { id, req } = event.data;
  const move = chooseMove(req);
  (self as unknown as DedicatedWorkerGlobalScope).postMessage({ id, move });
};
