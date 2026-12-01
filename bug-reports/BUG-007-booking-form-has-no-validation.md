# BUG-007: Book Now confirms a booking with empty or invalid fields and shows no field errors

**Severity:** Critical. Every booking can be confirmed with no guest details, an invalid email or phone, impossible dates or zero guests. The booking data the flow produces can't be trusted.

## Environment

| | |
|---|---|
| App | `booknow-broken` at commit `a5118b9` |
| Browser | Chromium 156.0.8078.4 (Playwright 1.64.1) |
| URL | http://localhost:3000 (served with `npx serve booknow-broken -l 3000`) |
| Starting state | Fresh page load, logged out |

## Steps to reproduce

**Common setup (repeat before each scenario):**

1. Open http://localhost:3000.
2. Sign in with the practice credentials from `.env.example`.
3. On the **Deluxe Room** card, click **Select Room**. The "Complete Your Booking" form opens.

**Scenario A: empty form**

4. Leave every field as it is: all empty, with Number of Guests at its default of 1.
5. Click **Book Now**.

**Scenario B: invalid email**

4. Fill in First Name `John`, Last Name `Smith`, Email `johnexample.com`, Phone `+1 234 567 8900`, Check-in 10 Jan 2027, Check-out 13 Jan 2027, Number of Guests `2`.
5. Click **Book Now**.

**Scenario C: check-out before check-in**

4. Fill in the same values as scenario B, but with Email `john@example.com`, Check-in 14 Jan 2027 and Check-out 10 Jan 2027.
5. Click **Book Now**.

## Expected result

From `requirements.md`, Booking Form:

- "All fields required — empty submission rejected with per-field errors"
- "Email: valid format"
- "Phone: digits (spaces, +, -, parentheses allowed), at least 7 characters"
- "Check-out date must be **after** the check-in date"
- "Number of Guests: minimum 1"

Confirmation Page: "Shown after a successful booking".

In every scenario, the form should stay on screen with an error under each invalid field, and the confirmation page should not open.

## Actual result

In every scenario, the form disappears and the **"Booking Confirmed!"** page opens. No field error is shown at any point.

## Evidence

**TC IDs that caught it.** All failed on `booknow-broken` in 5 out of 5 runs. Each one ended on "Booking Confirmed!" when it should have stayed on the form:

| TC ID | Input |
|---|---|
| TC-BOOK-07 | every field empty, Guests cleared too |
| TC-CONF-05 | every field empty, Guests left at 1 |
| TC-BOOK-08 ×7 | one required field left blank (fname, lname, email, phone, checkin, checkout, guests) |
| TC-BOOK-09 ×2 | email `johnexample.com`, `john@` |
| TC-BOOK-21 | email of spaces only |
| TC-BOOK-10 ×2 | phone `abcdefg`, `123#456*789` |
| TC-BOOK-11 | phone `12345` (5 characters) |
| TC-BOOK-20 row B | phone `123456` (6 characters) |
| TC-BOOK-22 | phone of spaces only |
| TC-BOOK-12 | check-out 4 days before check-in |
| TC-BOOK-16 | check-out on the same day as check-in |
| TC-BOOK-13 | guests `-3` |
| TC-BOOK-18 | guests `0` |
| TC-BOOK-37 | blank first name. The first submit is already confirmed, so the "correct and resubmit" part never runs. |
| TC-BOOK-38 | empty form, Book Now double-clicked |

**Failure message (most cases):** `expect(getByRole('heading', { name: 'Complete Your Booking' })).toBeVisible()` failed. TC-CONF-05 fails on `#err-fname` not being visible.

**Test code:** [tests/booking.spec.ts](../tests/booking.spec.ts), shared check `expectBookingRejected` at line 32, and [tests/confirm.spec.ts](../tests/confirm.spec.ts)

**Traces:** the `trace.zip` file in each `test-results/broken/booking-Booking-Form-TC-BO-*` folder for the TC IDs above, and in `test-results/broken/confirm-Confirmation-TC-CO-315d5-reach-the-confirmation-page-chromium/`. The reruns are under `test-results/rerun-broken/`.

**Page snapshot at failure:** every `error-context.md` for these tests shows the heading "Booking Confirmed!" and no booking form.

**Screenshots:** none. The traces include screencast frames.

**Manual reproduction (2026-11-30):** I walked through scenarios A, B and C in the Playwright MCP browser. All three opened "Booking Confirmed!" with no field errors.

**Fixed app for comparison:** all of these tests pass on `booknow-fixed`. See `playwright-report/fixed`.

## Notes for the developer

This is analysis from reading the source, not observed behavior. Book Now calls `buggyPlaceBooking()`, whose whole body is `showPage('confirm')`. No field is read or validated. BUG-008, the missing booking reference and summary, has the same entry point but is reported separately.
