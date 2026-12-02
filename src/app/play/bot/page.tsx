import type { Metadata } from "next";
import { LocalGameScreen } from "@/components/game/LocalGameScreen";
import { isLayoutId } from "@/lib/engine";
import type { BotLevel } from "@/lib/bot";

export const metadata: Metadata = { title: "Versus bot" };

type Search = Promise<Record<string, string | string[] | undefined>>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function BotPage({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const levelRaw = one(sp.level);
  const level: BotLevel = levelRaw === "easy" || levelRaw === "hard" ? levelRaw : "medium";
  const human = one(sp.side) === "white" ? "white" : "black";
  const layoutRaw = one(sp.layout);
  const layout = isLayoutId(layoutRaw) ? layoutRaw : "classic";
  // Remount on any setting change so a fresh game starts.
  return <LocalGameScreen key={`${level}-${human}-${layout}`} kind="bot" level={level} human={human} layout={layout} />;
}
