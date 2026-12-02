# Security Policy

## Supported versions

Only the latest commit on `main` (the version deployed to production) receives security fixes.

## Reporting a vulnerability

Please **do not open a public issue** for security problems.

Report privately through GitHub: **Security → Report a vulnerability** on this repository
(or contact the maintainer, [@nathija-nimantha](https://github.com/nathija-nimantha), directly on GitHub).
Include:

- what is affected (page, API route, or online-play message),
- steps to reproduce or a proof of concept,
- the impact you expect.

You can expect an acknowledgement within 3 business days and a fix or mitigation plan within 14 days
for confirmed issues. Credit is given in the fix's release notes unless you prefer otherwise.

## Scope

In scope:

- `/api/ably-token` (token issuance, identity cookie, rate limiting)
- the online protocol: anything that lets one player move for another, rewrite game state,
  join a room without its link, or reach other rooms/channels
- XSS, CSP bypasses, or leaks of room links or the Ably API key

Out of scope: denial of service through volumetric traffic, issues that need a compromised device or
browser extension, and missing headers with no demonstrable impact.

## How secrets are handled

- `ABLY_API_KEY` is only read on the server and is never sent to browsers. Browsers receive
  short-lived, single-room tokens.
- Use a dedicated Ably key with only **publish, subscribe and presence**, restricted to
  `edgefall:*` channels. Never use the account's root key.
- `.env*` files are gitignored. If a key is ever exposed, revoke it in the Ably dashboard
  immediately and rotate it in Vercel.
