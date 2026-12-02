import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OnlineGameScreen } from "@/components/online/OnlineGameScreen";
import { ROOM_ID_RE } from "@/lib/online/protocol";

export const metadata: Metadata = {
  title: "Online match",
  robots: { index: false, follow: false },
};

export default async function RoomPage({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;
  if (!ROOM_ID_RE.test(roomId)) notFound();
  return <OnlineGameScreen key={roomId} roomId={roomId} />;
}
