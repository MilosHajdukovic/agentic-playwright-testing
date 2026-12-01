# BUG-008: The confirmation page shows no booking reference and no booking summary

**Severity:** High. For every booking, the guest gets no reference to quote and no record of what they booked. Two of the confirmation page's three required elements are missing.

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
3. On the **Superior Room** card, click **Select Room**.
4. Fill in:
   - First Name `John`
   - Last Name `Smith`
   - Email `john@example.com`
   - Phone `+1 234 567 8900`
   - Check-in 10 Jan 2027
   - Check-out 13 Jan 2027
   - Number of Guests `2`
5. Click **Book Now**.
6. On the confirmation page, look for the booking reference and the booking details.

## Expected result

From `requirements.md`, Confirmation Page:

- "Displays a unique booking reference in the format `BKN-` followed by 6 digits"
- "Summary: guest name, email, room, check-in, check-out, nights, total charged"

For this booking, the summary should show John Smith, john@example.com, Superior Room, 2027-01-10, 2027-01-13, 3 nights, and a total of $240.30 (3 × $80.10).

## Actual result

The page shows only these, in order:

- a check mark
- **"Booking Confirmed!"**
- "Your reservation has been placed. Check your email for details."
- a **Browse More Rooms** button

There is no reference and no summary. The elements `#confirm-ref` and `#confirm-summary` don't exist on the page.

## Evidence

**TC IDs that caught it.** All failed on `booknow-broken` in 5 out of 5 runs:

| TC ID | Failure |
|---|---|
| TC-CONF-02 | reference in `BKN-######` format. `#confirm-ref` is not found. |
| TC-CONF-03 | summary matches the booking. The Guest row with "John Smith" is not found. |
| TC-CONF-08 | two bookings get different references. There is no reference to compare. |
| TC-CONF-09 | second confirmation shows the second booking. The Guest row with "Anna Lee" is not found. |
| TC-BOOK-28 | double-clicking Book Now shows one confirmation. Expected 1 `#confirm-ref`, received 0. |

**Test code:** [tests/confirm.spec.ts](../tests/confirm.spec.ts) and [tests/booking.spec.ts](../tests/booking.spec.ts)

**Traces:** `test-results/broken/confirm-Confirmation-TC-CO-{97e58,90b79}-*/trace.zip`, `test-results/broken/confirm-Confirmation-secon-{6806a,d1d71}-*/trace.zip` and `test-results/broken/booking-Booking-Form-TC-BO-64fd1-*/trace.zip`. The reruns are under `test-results/rerun-broken/`.

**Page snapshot at failure:** each `error-context.md` shows "Booking Confirmed!" with no reference text and no summary rows.

**Screenshots:** none. The traces include screencast frames.

**Manual reproduction (2026-11-30):** I did steps 1 to 6 in the Playwright MCP browser. The confirmation text was exactly the list above, and the page had 0 `#confirm-ref` and 0 `#confirm-summary` elements.

**Fixed app for comparison:** all five tests pass on `booknow-fixed`, which shows "Booking Reference: BKN-######" and a full summary. See `playwright-report/fixed`.

## Notes for the developer

This is analysis from reading the source, not observed behavior. `booknow-broken/index.html` has no `#confirm-ref` or `#confirm-summary` elements. `app.js` has no `renderConfirmation()`, and no `lastBooking` is stored. Fixing BUG-007 alone won't add them.
