import { NextRequest, NextResponse } from "next/server";
import Ably from "ably";

export async function GET(request: NextRequest) {
  const clientId =
    request.nextUrl.searchParams.get("clientId") ??
    `anon-${Math.random().toString(36).slice(2, 9)}`;

  const apiKey = process.env.ABLY_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "ABLY_API_KEY not configured" },
      { status: 500 }
    );
  }

  const ably = new Ably.Rest({ key: apiKey });
  const tokenRequest = await ably.auth.createTokenRequest({
    clientId,
    capability: { "*": ["publish", "subscribe", "presence"] },
  });

  return NextResponse.json(tokenRequest);
}
