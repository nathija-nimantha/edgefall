import { NextRequest, NextResponse } from "next/server";
import Ably from "ably";

export async function GET(request: NextRequest) {
  const clientId =
    request.nextUrl.searchParams.get("clientId") ??
    `anon-${Math.random().toString(36).slice(2, 9)}`;

  const apiKey = process.env.ABLY_API_KEY;

  if (!apiKey) {
    console.error("ABLY_API_KEY environment variable is not set");
    return NextResponse.json(
      { error: "ABLY_API_KEY not configured. Add it to .env.local or Vercel environment variables." },
      { status: 500 }
    );
  }

  try {
    const ably = new Ably.Rest({ key: apiKey });
    const tokenRequest = await ably.auth.createTokenRequest({
      clientId,
      capability: { "*": ["publish", "subscribe", "presence"] },
    });

    return NextResponse.json(tokenRequest);
  } catch (e) {
    console.error("Ably token creation failed:", e);
    return NextResponse.json(
      { error: "Failed to create Ably token. Check your API key." },
      { status: 500 }
    );
  }
}
