// "Back to game" links carry the game's path in ?from=. Anyone can craft that URL,
// so only exact in-app game routes are accepted (no external URLs, no "//host", no
// "javascript:"): this prevents an open redirect.

const SAFE_RETURN = /^\/(?:play\/(?:bot|local)(?:\?[a-z0-9=&_-]{0,120})?|room\/[a-z0-9]{12})$/;

export function safeReturnPath(value: string | null | undefined): string | null {
  return typeof value === "string" && SAFE_RETURN.test(value) ? value : null;
}

export function learnHref(returnPath: string | null): string {
  const safe = safeReturnPath(returnPath);
  return safe ? `/learn?from=${encodeURIComponent(safe)}` : "/learn";
}
