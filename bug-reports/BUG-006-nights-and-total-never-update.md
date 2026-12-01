# BUG-006: Picking check-in and check-out dates doesn't update Nights or Estimated Total in the booking summary

**Severity:** High. For every stay longer than one night, the summary under-quotes the total. The guest is shown the price of one night whatever dates they pick.

## Environment

| | |
|---|---|
| App | `booknow-broken` at commit `a5118b9` |
| Browser | Chromium 156.0.8078.4 (Playwright 1.64.1) |
| URL | http://localhost:3000 (served with `npx serve booknow-broken -l 3000`) |
| Starting state | Fresh page load, logged out |

## Steps to reproduce

1. Open http://localhost:3000.
2. Sign in with the practice credentials from `.env.example`.
3. On the **Deluxe Room** card, click **Select Room**. The "Complete Your Booking" form opens.
4. Set **Check-in Date** to 10 January 2027.
5. Set **Check-out Date** to 13 January 2027.
6. Read **Nights** and **Estimated Total** in the Booking Summary panel.
7. Change **Check-out Date** to 15 January 2027 and read both values again.

## Expected result

From `requirements.md`, Booking Form:

- "Number of nights = check-out minus check-in (in days)"
- "Estimated total = discounted price per night × number of nights"

After step 6: Nights **3** and Estimated Total **$309.60** (3 × $103.20).

After step 7: Nights **5** and Estimated Total **$516.00**.

## Actual result

After both steps, Nights stays **1** and Estimated Total stays **$126.42**, the single-night price. That price is itself wrong (see BUG-005). The hint "Select dates above to calculate total" stays on screen after the dates are picked.

## Evidence

**TC IDs that caught it.** All failed on `booknow-broken` in 5 out of 5 runs:

| TC ID | Expected | Actual |
|---|---|---|
| TC-BOOK-04 | Nights `3` | `1` |
| TC-BOOK-05 | total `$309.60` | `$126.42` (also affected by BUG-005) |
| TC-BOOK-26 | Nights `3`, then `5`, after changing check-out (Superior Room) | `1` |
| TC-BOOK-35 (year boundary) | 3 nights | `1` |
| TC-BOOK-35 (leap day) | 2 nights | `1` |
| TC-BOOK-35 (DST start, Europe/Berlin) | 2 nights | `1` |

**Test code:** [tests/booking.spec.ts](../tests/booking.spec.ts)

**Traces:** `test-results/broken/booking-Booking-Form-TC-BO-{c783f,139fd,e7573,c0b2d,14841,93a0c}-*/trace.zip`. The reruns are under `test-results/rerun-broken/`.

**Screenshots:** none. The traces include screencast frames.

**Manual reproduction (2026-11-30):** I did steps 1 to 6 in the Playwright MCP browser. The summary read "Nights 1, Estimated Total $126.42".

**Fixed app for comparison:** all six tests pass on `booknow-fixed`. See `playwright-report/fixed`.

## Notes for the developer

This is analysis from reading the source, not observed behavior. The date inputs call `buggyUpdateTotal()`, which has an empty body. The summary always renders the fixed `_frozenNights = 1`. Fixing BUG-005 alone would change the total to $103.20, which is still wrong for a multi-night stay.
