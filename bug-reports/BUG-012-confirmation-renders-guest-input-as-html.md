# BUG-012: The confirmation summary renders HTML typed into the guest name instead of showing it as text

**Severity:** Medium. A guest name containing `<` or `>` is shown altered, and user input is injected into the page as markup, which is an HTML-injection risk. The impact is limited for now: input reaches only the same user's page in the same session, because there is no backend or persistence.

**Also present in booknow-fixed.** This defect is in both builds, so it's a @known-defect candidate. TC-CONF-14 already carries that tag.

## Environment

| | |
|---|---|
| App | `booknow-fixed` at commit `a5118b9`. It can't be observed on `booknow-broken`, where the confirmation summary doesn't render at all (BUG-008). |
| Browser | Chromium 156.0.8078.4 (Playwright 1.64.1) |
| URL | http://localhost:3001 (served with `npx serve booknow-fixed -l 3001`) |
| Starting state | Fresh page load, logged out |

## Steps to reproduce

1. Open http://localhost:3001.
2. Sign in with the practice credentials from `.env.example`.
3. On the **Superior Room** card, click **Select Room**.
4. Fill in:
   - First Name `Anna`
   - Last Name `O'Brien <i>Test</i>`, typed exactly as shown, including the angle brackets
   - Email `john@example.com`
   - Phone `+1 234 567 8900`
   - Check-in 10 Jan 2027
   - Check-out 13 Jan 2027
   - Number of Guests `2`
5. Click **Book Now**.
6. Read the **Guest** row in the Booking Details summary.

## Expected result

From `requirements.md`, Confirmation Page: "Summary: guest name, email, room, …".

The Guest row should show the name exactly as entered: `Anna O'Brien <i>Test</i>`.

## Actual result

The Guest row shows `Anna O'Brien Test`, with "Test" in italics. The `<i>` tags were interpreted as markup: the summary contains a real `<i>` element and the angle brackets are gone.

## Evidence

**TC ID that caught it:** TC-CONF-14 (confirmation shows guest names with HTML characters as plain text), tagged `@regression @known-defect`. It failed on `booknow-fixed` in 5 out of 5 runs (the first run, a JSON re-run, and `--repeat-each=3`). It also fails on `booknow-broken`, but there it's because of BUG-008: no summary is rendered.

**Failure message:** expected the Guest row to contain `Anna O'Brien <i>Test</i>`. Received "GuestAnna O'Brien Test".

**Test code:** [tests/confirm.spec.ts](../tests/confirm.spec.ts) (TC-CONF-14, line 218)

**Traces:**
- `test-results/fixed/confirm-Confirmation-TC-CO-b0a0a-ML-characters-as-plain-text-chromium/trace.zip`
- the reruns, under `test-results/rerun-fixed/`
- the broken-app run, at `test-results/broken/confirm-Confirmation-TC-CO-b0a0a-ML-characters-as-plain-text-chromium/`

**Page snapshot at failure:** the fixed-app `error-context.md` shows the Guest row text as "Anna O'Brien Test".

**Screenshots:** none. The trace includes screencast frames.

**Manual reproduction (2026-11-30):** I did steps 1 to 6 in the Playwright MCP browser against http://localhost:3001. The Guest row's HTML was `<span>Guest</span><span>Anna O'Brien <i>Test</i></span>`, and `#confirm-summary` contained 1 `<i>` element.

## Notes for the developer

This is analysis from reading the source, not observed behavior. `renderConfirmation()` in `booknow-fixed/app.js` builds `#confirm-summary` with `innerHTML` and inserts `fname`, `lname` and `email` unescaped. Setting the values with `textContent`, or escaping them, would fix it.

I only verified a harmless tag (`<i>`). I didn't test whether a script payload such as an `onerror` attribute would run.
