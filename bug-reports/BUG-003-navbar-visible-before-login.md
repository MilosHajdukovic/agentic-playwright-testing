# BUG-003: The top navigation bar is visible on the login page before the user signs in

**Severity:** Medium. Every visitor sees the navigation before authenticating, and its "Rooms" link is a working way past the login page (see BUG-002). It doesn't expose data by itself.

## Environment

| | |
|---|---|
| App | `booknow-broken` at commit `a5118b9` |
| Browser | Chromium 156.0.8078.4 (Playwright 1.64.1) |
| URL | http://localhost:3000 (served with `npx serve booknow-broken -l 3000`) |
| Starting state | Fresh page load, logged out |

## Steps to reproduce

**Scenario A: fresh page**

1. Open http://localhost:3000.
2. Look at the top of the page, above the "Welcome Back" login card.

**Scenario B: after a reload**

1. Open http://localhost:3000 and sign in with the practice credentials from `.env.example`.
2. Reload the page. The login page is shown again.
3. Look at the top of the page.

## Expected result

From `requirements.md`, Login Page: "The top navigation bar is hidden until the user is authenticated".

The navigation bar should not be visible in either scenario.

## Actual result

In both scenarios, the navigation bar with the "BookNow" logo and a "Rooms" entry is visible above the login card.

## Evidence

**TC IDs that caught it.** Both failed on `booknow-broken` in 5 out of 5 runs:

| TC ID | Failure |
|---|---|
| TC-LOGIN-10 | nav bar is hidden on the login page before authentication. `expect(getByRole('navigation')).toBeHidden()` failed: Received: visible. |
| TC-LOGIN-18 | after a login and a reload, the same assertion fails. |

TC-LOGIN-17 (nav stays hidden after a failed login) also covers this. On broken it fails earlier, at its login-error check (BUG-001), so its nav assertion never runs.

**Test code:** [tests/login.spec.ts](../tests/login.spec.ts)

**Traces:** `test-results/broken/login-Login-TC-LOGIN-10-*/trace.zip` and `test-results/broken/login-Login-TC-LOGIN-18-*/trace.zip`. The reruns are under `test-results/rerun-broken/`.

**Page snapshot at failure:** both `error-context.md` files show the `navigation` element with "BookNow" and "Rooms" next to the "Welcome Back" heading.

**Screenshots:** none. The traces include screencast frames.

**Manual reproduction (2026-11-30):** in the Playwright MCP browser, `#main-navbar` was visible on a fresh load and after a reload. On `booknow-fixed` (http://localhost:3001) it was hidden on load.

**Fixed app for comparison:** both tests pass on `booknow-fixed`. See `playwright-report/fixed`.

## Notes for the developer

This is analysis from reading the source, not observed behavior. In `booknow-broken/index.html`, `<nav class="navbar" id="main-navbar">` is missing the `hidden` class that the fixed build has.
