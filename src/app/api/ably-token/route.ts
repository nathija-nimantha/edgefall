import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { Rest } from "ably";
import { ROOM_ID_RE, channelName } from "@/lib/online/protocol";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PID_COOKIE = "ef_pid";
const PID_RE = /^[a-f0-9]{32}$/;
const TOKEN_TTL_MS = 60 * 60 * 1000;

// Best-effort, per-instance rate limit (serverless instances don't share memory;
// put a shared limiter such as Vercel Firewall/Upstash in front for hard guarantees).
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 30;
const hits = new Map<string, { count: number; reset: number }>();

function rateLimited(key: string): boolean {
  const now = Date.now();
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  }
  const entry = hits.get(key);
  if (!entry || entry.reset < now) {
    hits.set(key, { count: 1, reset: now + WINDOW_MS });
    return false;
  }
  entry.count++;
  return entry.count > MAX_PER_WINDOW;
}

function json(body: unknown, status: number, extra?: Record<string, string>) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...extra },
  });
}

export async function GET(request: NextRequest) {
  // Only our own pages should mint tokens (browsers send Sec-Fetch-Site on fetch).
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return json({ error: "Forbidden" }, 403);

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(ip)) return json({ error: "Too many requests" }, 429, { "Retry-After": "60" });

  const room = request.nextUrl.searchParams.get("room") ?? "";
  if (!ROOM_ID_RE.test(room)) return json({ error: "Invalid room" }, 400);

  const apiKey = process.env.ABLY_API_KEY;
  if (!apiKey) {
    console.error("[ably-token] ABLY_API_KEY is not set");
    return json({ error: "Online play is not configured" }, 503);
  }

  // Stable, private player id (HttpOnly cookie). Peers only ever see its hash, so a
  // clientId seen in a room can't be replayed to impersonate that player.
  const existing = request.cookies.get(PID_COOKIE)?.value;
  const pid = existing && PID_RE.test(existing) ? existing : randomBytes(16).toString("hex");
  const clientId = `p-${createHash("sha256").update(pid).digest("hex").slice(0, 24)}`;

  try {
    const ably = new Rest({ key: apiKey });
    const tokenRequest = await ably.auth.createTokenRequest({
      clientId,
      ttl: TOKEN_TTL_MS,
      // Least privilege: this one room's channel only, no history/admin rights.
      capability: { [channelName(room)]: ["publish", "subscribe", "presence"] },
    });
    const res = json(tokenRequest, 200);
    if (pid !== existing) {
      res.cookies.set(PID_COOKIE, pid, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/api/ably-token",
        maxAge: 60 * 60 * 24 * 365,
      });
    }
    return res;
  } catch (e) {
    console.error("[ably-token] token request failed", e instanceof Error ? e.message : "unknown error");
    return json({ error: "Online play is unavailable" }, 502);
  }
}
