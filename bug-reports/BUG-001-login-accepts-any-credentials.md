# BUG-001: Sign In opens the Available Rooms page for wrong, empty or malformed credentials, and no error is shown

**Severity:** Critical. Anyone gets past the login page with any input or no input at all. That defeats authentication, the first step of the core flow, for every user.

## Environment

| | |
|---|---|
| App | `booknow-broken` at commit `a5118b9` |
| Browser | Chromium 156.0.8078.4 (Playwright 1.64.1) |
| URL | http://localhost:3000 (served with `npx serve booknow-broken -l 3000`) |
| Starting state | Fresh page load. The app keeps no session, so every load starts on the login page. |

## Steps to reproduce

Each scenario starts from a fresh load of http://localhost:3000. Reload the page between scenarios.

**Scenario A: wrong password**

1. Open http://localhost:3000. The "Welcome Back" login page is shown.
2. In **Email Address**, type the email from the practice credentials in `.env.example`.
3. In **Password**, type `wrongpass123`.
4. Click **Sign In**.

**Scenario B: both fields empty**

1. Open http://localhost:3000.
2. Leave **Email Address** and **Password** empty.
3. Click **Sign In**.

**Scenario C: malformed email**

1. Open http://localhost:3000.
2. In **Email Address**, type `guestbooknow.com`. Also try `guest@` and `@booknow.com`.
3. In **Password**, type the password from the practice credentials in `.env.example`.
4. Click **Sign In**.

## Expected result

From `requirements.md`, Login Page:

- "Failed login shows an error message and stays on the login page"
- "Empty fields must be rejected with an error message"
- "Email must be a valid format (contains @ and a domain)"

In every scenario, the login page should stay visible and an error message should appear. The Available Rooms page should not open.

## Actual result

In every scenario, the login page disappears and the **Available Rooms** page opens with the room grid. No error message is shown at any point. The same happens for a registered-looking email that isn't the practice account (`wrong@booknow.com` with the correct password), and for an empty email or an empty password alone.

## Evidence

**TC IDs that caught it.** All failed on `booknow-broken`, and each failed in 5 out of 5 runs (the first run, a JSON re-run, and `--repeat-each=3`):

| TC ID | Input |
|---|---|
| TC-LOGIN-04 | correct email, wrong password |
| TC-LOGIN-05 | unregistered email, correct password |
| TC-LOGIN-06 | both fields empty |
| TC-LOGIN-07 | empty password |
| TC-LOGIN-08 | empty email |
| TC-LOGIN-09 ×3 | `guestbooknow.com`, `guest@`, `@booknow.com` |
| TC-LOGIN-17 | wrong password (fails at its first step, so its nav bar check never ran) |
| TC-LOGIN-20 | wrong password, then the correct one (fails at its first step, so the retry was never tested) |

**Test code:** [tests/login.spec.ts](../tests/login.spec.ts). Every case asserts through `expectLoginRejected`, which first waits for `#login-error` to be visible.

**Failure message, same in every case:** `expect(locator('#login-error')).toBeVisible()` timed out after 5000 ms. Received: hidden.

**Traces:** `test-results/broken/login-Login-TC-LOGIN-0{4,5,6,7,8,9}-*/trace.zip` and `test-results/broken/login-Login-TC-LOGIN-{17,20}-*/trace.zip`. Open one with `npx playwright show-trace <path>`. The 3× rerun traces are under `test-results/rerun-broken/`.

**Page snapshot at failure:** the `error-context.md` file next to each trace. Every one shows the heading "Available Rooms" and the navigation bar, and none shows a login error. This confirms the app was settled on the wrong page, not caught halfway through a transition.

**Screenshots:** none. The suite doesn't save standalone screenshots. The traces include screencast frames instead.

**Manual reproduction (2026-11-30):** I walked through scenarios A and B in the Playwright MCP browser against http://localhost:3000. Both opened Available Rooms with no error.

**Fixed app for comparison:** the same tests pass on `booknow-fixed` (http://localhost:3001). See the HTML report at `playwright-report/fixed`. There, a wrong or empty login stays on the login page and shows an error.

## Notes for the developer

This is analysis from reading the source, not observed behavior. The Sign In button calls `buggyLogin()` in `booknow-broken/app.js`. Its failure branch (`user !== … || pass !== …`) calls `showPage('rooms')` instead of showing `#login-error`. It also has no check for empty fields or email format. Two related defects are reported separately:

- **Root cause #2:** `isLoggedIn` is never set, and `showPage` has no auth guard.
- **Root cause #3:** the navigation bar is visible before login.

Fixing this bug alone won't close either of them.
