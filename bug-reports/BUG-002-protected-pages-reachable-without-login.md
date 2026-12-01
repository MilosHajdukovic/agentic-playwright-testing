# BUG-002: The Rooms, Booking and Confirmation pages can be opened without logging in

**Severity:** High. A visitor who never signs in can still open protected pages and step through the booking flow. Login is the only access control the app has.

## Environment

| | |
|---|---|
| App | `booknow-broken` at commit `a5118b9` |
| Browser | Chromium 156.0.8078.4 (Playwright 1.64.1) |
| URL | http://localhost:3000 (served with `npx serve booknow-broken -l 3000`) |
| Starting state | Fresh page load. The app keeps no session, so every load starts on the login page logged out. |

## Steps to reproduce

**Scenario A: nav link on a fresh page**

1. Open http://localhost:3000. The "Welcome Back" login page is shown, and the top navigation bar is visible above it (see BUG-003).
2. Without signing in, click **Rooms** in the top navigation bar.

**Scenario B: after a reload**

1. Open http://localhost:3000 and sign in with the practice credentials from `.env.example`. The Available Rooms page opens.
2. Reload the page. The login page is shown again, logged out.
3. Without signing in, click **Rooms** in the top navigation bar.

**Scenario C: browser developer tools**

1. Open http://localhost:3000. Don't sign in.
2. Open Chrome DevTools (⌥⌘J on macOS, Ctrl+Shift+J on Windows/Linux) and select the **Console** tab.
3. Run `showPage('booking')`, then reload and run `showPage('confirm')`.
4. Optionally, sign in with the practice credentials from `.env.example` and run `isLoggedIn` in the console.

## Expected result

From `requirements.md`, Login Page: "Protected pages (rooms, booking, confirmation) are unreachable without logging in".

In every scenario, the login page should stay on screen and the protected page should not open. In step 4 of scenario C, `isLoggedIn` should be `true` after a successful login.

## Actual result

- **Scenario A:** the Available Rooms page opens and the login page disappears.
- **Scenario B:** the Available Rooms page opens again without a new sign-in.
- **Scenario C:** `showPage('booking')` displays the "Complete Your Booking" form, and `showPage('confirm')` displays "Booking Confirmed!". The login page is hidden both times.
- **Scenario C, step 4:** `isLoggedIn` returns `false` even after a valid login.

## Evidence

**TC IDs that caught it.** All failed on `booknow-broken` in 5 out of 5 runs (the first run, a JSON re-run, and `--repeat-each=3`):

| TC ID | What it does |
|---|---|
| TC-LOGIN-11 | clicks the nav "Rooms" link before login. Rooms opens. |
| TC-LOGIN-19 | checks `isLoggedIn` after a valid login. It's `false`. |
| TC-ROOMS-08 | `showPage('rooms')` before login. Rooms opens. |
| TC-BOOK-14 | `showPage('booking')` before login. The booking form opens. |
| TC-CONF-06 | triggers Rooms, then Select Room, then Book Now without logging in. The confirmation page opens. |
| TC-CONF-07 | `showPage('confirm')` before login. The confirmation page opens. |

**Test code:** [tests/login.spec.ts](../tests/login.spec.ts), [tests/rooms.spec.ts](../tests/rooms.spec.ts), [tests/booking.spec.ts](../tests/booking.spec.ts) and [tests/confirm.spec.ts](../tests/confirm.spec.ts).

**Traces:** the `trace.zip` file in each matching folder under `test-results/broken/`, for example `test-results/broken/login-Login-TC-LOGIN-11-*` and `test-results/broken/rooms-Available-Rooms-TC-R-9778a-showPage-rooms-before-login-chromium/`. The 3× rerun traces are under `test-results/rerun-broken/`.

**Page snapshot at failure:** in each test's `error-context.md`, `#page-login` carries the `hidden` class while the protected page is shown.

**Screenshots:** none. The suite doesn't save standalone screenshots. The traces include screencast frames instead.

**Manual reproduction (2026-11-30):** I walked through scenarios A and B in the Playwright MCP browser. Both opened Available Rooms without logging in.

**Fixed app for comparison:** all six tests pass on `booknow-fixed` (http://localhost:3001). See the HTML report at `playwright-report/fixed`.

TC-LOGIN-18 (reload locks protected pages) also covers this. On broken it fails earlier, at its nav-bar check (BUG-003), so its `showPage('rooms')` step never runs there.

## Notes for the developer

This is analysis from reading the source, not observed behavior. In `booknow-broken/app.js`, `showPage()` has no auth guard, and `buggyLogin()` never sets `isLoggedIn = true`. Both need fixing together: a guard that checks `isLoggedIn` would lock out valid users too unless login sets the flag. BUG-001, where login accepts any credentials, is a separate defect.
