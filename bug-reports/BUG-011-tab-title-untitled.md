# BUG-011: The browser tab title reads "Untitled" on every page

**Severity:** Low. It's cosmetic, but it affects every page: the tab, bookmarks and browser history don't identify the app.

## Environment

| | |
|---|---|
| App | `booknow-broken` at commit `a5118b9` |
| Browser | Chromium 156.0.8078.4 (Playwright 1.64.1) |
| URL | http://localhost:3000 (served with `npx serve booknow-broken -l 3000`) |
| Starting state | Fresh page load, logged out |

## Steps to reproduce

1. Open http://localhost:3000 and read the browser tab title.
2. Sign in with the practice credentials from `.env.example`, then read the tab title on Available Rooms.
3. Click **Select Room** on any card, then read the tab title on the booking form.

## Expected result

From `requirements.md`, Available Rooms: "Browser tab title: 'BookNow — Hotel Room Booking'".

The tab should read "BookNow — Hotel Room Booking" on every page.

## Actual result

The tab reads **"Untitled"** on the login page, Available Rooms and the booking form. The confirmation page reads "Untitled" too. I checked that during the BUG-008 walkthrough.

## Evidence

**TC ID that caught it:** TC-ROOMS-07 (browser tab title on every page). It failed on `booknow-broken` in 5 out of 5 runs.

**Failure message:** `expect(page).toHaveTitle('BookNow — Hotel Room Booking')` failed on the first page checked, the login page. Received: "Untitled".

**Test code:** [tests/rooms.spec.ts](../tests/rooms.spec.ts)

**Trace:** `test-results/broken/rooms-Available-Rooms-TC-R-09419--Room-Booking-on-every-page-chromium/trace.zip`. The reruns are under `test-results/rerun-broken/`.

**Screenshots:** none. The trace includes screencast frames.

**Manual reproduction (2026-11-30):** in the Playwright MCP browser, `document.title` was "Untitled" on the login, rooms, booking and confirmation pages. On `booknow-fixed` (http://localhost:3001) it was "BookNow — Hotel Room Booking".

**Fixed app for comparison:** TC-ROOMS-07 passes on `booknow-fixed`. See `playwright-report/fixed`.

## Notes for the developer

This is analysis from reading the source, not observed behavior. `booknow-broken/index.html` has `<title>Untitled</title>`.
