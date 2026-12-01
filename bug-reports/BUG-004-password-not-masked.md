# BUG-004: The Password field on the login page shows typed characters in plain text

**Severity:** High. Every user's password is readable on screen by anyone nearby, and in screenshots or screen shares. This breaks an explicit security requirement.

## Environment

| | |
|---|---|
| App | `booknow-broken` at commit `a5118b9` |
| Browser | Chromium 156.0.8078.4 (Playwright 1.64.1) |
| URL | http://localhost:3000 (served with `npx serve booknow-broken -l 3000`) |
| Starting state | Fresh page load, logged out |

## Steps to reproduce

1. Open http://localhost:3000. The "Welcome Back" login page is shown.
2. Click the **Password** field.
3. Type `wrongpass123`, or the password from the practice credentials in `.env.example`.

## Expected result

From `requirements.md`, Login Page: "Password field must mask input characters".

Each typed character should show as a dot or bullet.

## Actual result

The password appears as readable text (`wrongpass123`) in the field.

## Evidence

**TC ID that caught it:** TC-LOGIN-03 (password field masks typed characters). It failed on `booknow-broken` in 5 out of 5 runs.

**Failure message:** `expect(getByLabel('Password')).toHaveAttribute('type', 'password')` failed. Received: `"text"`.

**Test code:** [tests/login.spec.ts](../tests/login.spec.ts)

**Trace:** `test-results/broken/login-Login-TC-LOGIN-03-re-f0070-ield-masks-typed-characters-chromium/trace.zip`. The reruns are under `test-results/rerun-broken/`.

**Screenshots:** none. The trace includes screencast frames.

**Manual reproduction (2026-11-30):** in the Playwright MCP browser, the accessibility snapshot showed the Password textbox containing the readable text `wrongpass123`, and the input's `type` was `text`. On `booknow-fixed` (http://localhost:3001) it was `password`.

**Fixed app for comparison:** TC-LOGIN-03 passes on `booknow-fixed`. See `playwright-report/fixed`.

## Notes for the developer

This is analysis from reading the source, not observed behavior. In `booknow-broken/index.html`, `<input type="text" id="login-pass">` should be `type="password"`.
