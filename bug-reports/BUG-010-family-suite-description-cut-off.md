# BUG-010: The Family Suite card description is cut off mid-word on a single line

**Severity:** Low. It's cosmetic and affects one card. Most of the room's description can't be read on the card, but booking still works.

## Environment

| | |
|---|---|
| App | `booknow-broken` at commit `a5118b9` |
| Browser | Chromium 156.0.8078.4 (Playwright 1.64.1), default 1280×720 viewport |
| URL | http://localhost:3000 (served with `npx serve booknow-broken -l 3000`) |
| Starting state | Fresh page load, logged out |

## Steps to reproduce

1. Open http://localhost:3000.
2. Sign in with the practice credentials from `.env.example`. The Available Rooms page opens.
3. Move the mouse off the room cards, because cards lift on hover.
4. Read the description on the **Family Suite** card.

## Expected result

From `requirements.md`, Available Rooms: "Each card: room name, description, …".

The description should be readable on the card. It should wrap onto lines like the other cards' descriptions, and not run off the side of the card.

## Actual result

The description is forced onto one line and clipped at the card's right edge, mid-word: "Generous family suite with two bedrooms, a spaci". The rest of the text is hidden, and nothing (such as an ellipsis) shows that it continues.

## Evidence

**TC ID that caught it:** TC-ROOMS-06 (no room card description is cut off sideways). It failed on `booknow-broken` in 5 out of 5 runs.

**Failure message:** "Family Suite description should have no hidden horizontal overflow". `scrollWidth − clientWidth` expected ≤ 0.

**Test code:** [tests/rooms.spec.ts](../tests/rooms.spec.ts)

**Trace:** `test-results/broken/rooms-Available-Rooms-TC-R-10df0-ription-is-cut-off-sideways-chromium/trace.zip`. The reruns are under `test-results/rerun-broken/`.

**Screenshot:** `.playwright-mcp/family-suite-broken.png`, captured during manual reproduction. It shows the description stopping at "a spaci" on a single line. The `.playwright-mcp/` folder is gitignored, so attach the file if you send this report.

**Manual reproduction (2026-11-30):** in the Playwright MCP browser, the description element measured `scrollWidth` 1546 px against `clientWidth` 301 px. Its computed style was `white-space: nowrap; overflow: hidden; text-overflow: clip`.

**Fixed app for comparison:** TC-ROOMS-06 passes on `booknow-fixed`. See `playwright-report/fixed`.

## Notes for the developer

This is analysis from reading the source, not observed behavior. In `booknow-broken/app.js`, `renderRooms()` adds the `overflow-bug` class to room id 3. That class in `style.css` overrides the description's line clamp.
