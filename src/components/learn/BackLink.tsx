"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { safeReturnPath } from "@/lib/returnPath";

const cls =
  "inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted transition-colors hover:bg-white/5 hover:text-fg";

/** Returns to the game that opened the rules, or to the home page. */
export function BackLink() {
  const from = safeReturnPath(useSearchParams().get("from"));
  return (
    <Link href={from ?? "/"} className={cls}>
      <ArrowLeft size={16} /> {from ? "Back to game" : "Back to play"}
    </Link>
  );
}

export function BackLinkFallback() {
  return (
    <Link href="/" className={cls}>
      <ArrowLeft size={16} /> Back to play
    </Link>
  );
}
