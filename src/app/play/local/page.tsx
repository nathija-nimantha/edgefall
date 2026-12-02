import type { Metadata } from "next";
import { LocalGameScreen } from "@/components/game/LocalGameScreen";
import { isLayoutId } from "@/lib/engine";

export const metadata: Metadata = { title: "Pass & play" };

export default async function LocalPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = (await searchParams).layout;
  const value = Array.isArray(raw) ? raw[0] : raw;
  const layout = isLayoutId(value) ? value : "classic";
  return <LocalGameScreen key={layout} kind="local" layout={layout} />;
}
