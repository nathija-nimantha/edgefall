# Edgefall

[![CI](https://github.com/nathija-nimantha/edgefall/actions/workflows/ci.yml/badge.svg)](https://github.com/nathija-nimantha/edgefall/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**[Play it →](https://marble-game-beryl.vercel.app)**

A two-player marble strategy game on a hexagonal board. Move your marbles in lines, outnumber the
other side to push, and knock six of their marbles off the edge.

- **Versus bot**: Easy, Medium or Hard. The bot searches in a Web Worker, so the UI never stutters.
- **Online**: create a private room and share the link. Moves sync over Ably realtime.
- **Pass & play**: two players on one device, with undo.

## Stack

Next.js 16 (App Router, Turbopack) · React 19 · TypeScript · Tailwind CSS 4 · Motion · Ably

## Getting started

Requires Node.js 22.18+ (CI and Vercel use Node 24, see `.nvmrc`).

```bash
git clone git@github.com:nathija-nimantha/edgefall.git
cd edgefall
cp .env.example .env.local   # add your Ably key (only needed for online play)
npm install
npm run dev                  # http://localhost:3000
```

| Script              | What it does                                  |
| ------------------- | --------------------------------------------- |
| `npm run dev`       | Dev server                                    |
| `npm run build`     | Production build                              |
| `npm test`          | Rules, bot and online-protocol tests (Node's built-in runner, Node ≥ 22.18) |
| `npm run lint`      | ESLint                                        |
| `npm run typecheck` | `tsc --noEmit`                                |

To try online play locally, open the room link in a **private/incognito window** or another
browser. Tabs in the same browser share a player identity, so they act as the same player.

## Project layout

```
src/lib/engine.ts          Rules engine (pure, array-based, fully validated)
src/lib/bot.ts             Negamax + alpha-beta bot; bot.worker.ts runs it off the main thread
src/lib/online/protocol.ts Online message schemas, validation and authority rules
src/lib/online/roomClient  Ably connection, seats, sync
src/components/board       SVG board, marbles, move handles, themes
src/app/api/ably-token     Token endpoint (the only place the Ably key is used)
tests/                     node:test suites
```

## Security model

- **The Ably API key never reaches the browser.** `/api/ably-token` signs short-lived (1 h) token
  requests that work on **one room's channel only** (`edgefall:room:<id>`). They can't touch
  other rooms or history.
- **The server assigns identities.** A random id lives in an HttpOnly, SameSite=Strict cookie, and
  peers only see its SHA-256 hash, so nobody can impersonate another player's `clientId`.
- **Peers trust nothing.** Every inbound message is shape-checked and size-limited, moves are
  re-validated by the rules engine, only the seated player whose turn it is can move, and full-state
  syncs are only accepted when they extend the known game.
- **Room links are unguessable** (12 characters from a CSPRNG, about 62 bits) and are never sent
  as a `Referer` (`Referrer-Policy: no-referrer`).
- **Hardened headers**: CSP, `frame-ancestors 'none'`, HSTS, `nosniff`, COOP/CORP and Permissions-Policy
  (see `next.config.ts`).
- The token endpoint checks `Sec-Fetch-Site` and has a best-effort per-instance rate limit. For a
  hard limit across serverless instances, add Vercel Firewall rate limiting or a shared store.

Keep `.env.local` out of git (it already is). If a key was ever shared or committed, revoke it in
the Ably dashboard and issue a new one.

To report a vulnerability, see [SECURITY.md](SECURITY.md).

## Deploying

Vercel deploys `main` to production and every other branch or pull request to a preview.
Set `ABLY_API_KEY` in the Vercel project for **Production** and **Preview**. Use a dedicated key
with only publish, subscribe and presence, restricted to `edgefall:*` channels.

## Continuous integration

GitHub Actions (`.github/workflows/ci.yml`) runs `npm audit`, lint, typecheck, tests and a production
build on every push to `main` and every pull request. Actions are pinned to commit SHAs, and
Dependabot keeps npm packages and actions up to date weekly.

## License

[MIT](LICENSE) © 2026 nathija-nimantha
