# BUG-005: Discounted prices are too high on every room card and in the booking summary

**Severity:** High. Every room shows the wrong price and the booking total is built on it, so customers are quoted more than the advertised discount allows.

## Environment

| | |
|---|---|
| App | `booknow-broken` at commit `a5118b9` |
| Browser | Chromium 156.0.8078.4 (Playwright 1.64.1) |
| URL | http://localhost:3000 (served with `npx serve booknow-broken -l 3000`) |
| Starting state | Fresh page load, logged out |

## Steps to reproduce

1. Open http://localhost:3000.
2. Sign in with the practice credentials from `.env.example`. The Available Rooms page opens.
3. On each room card, read the struck-through price, the green "% OFF" badge and the large green discounted price.
4. On the **Deluxe Room** card, click **Select Room**.
5. In the **Booking Summary** panel, read **Price per night**.

## Expected result

From `requirements.md`, Available Rooms: "Discounted price = price × (1 − discount% / 100), shown to two decimals". The booking summary should show the same price per night.

| Room | Price | Discount | Expected discounted price |
|---|---|---|---|
| Deluxe Room | $129 | 20% OFF | **$103.20**/night |
| Superior Room | $89 | 10% OFF | **$80.10**/night |
| Family Suite | $199 | 15% OFF | **$169.15**/night |
| Penthouse Suite | $299 | 5% OFF | **$284.05**/night |

After step 5, Price per night should be **$103.20**.

## Actual result

| Room | Discounted price shown |
|---|---|
| Deluxe Room | $126.42/night |
| Superior Room | $88.11/night |
| Family Suite | $196.01/night |
| Penthouse Suite | $297.50/night |

After step 5, Price per night shows **$126.42**. Each shown price is only a tenth of the advertised discount off the original. For example, Deluxe gets 2% off instead of 20%.

## Evidence

**TC IDs that caught it.** All failed on `booknow-broken` in 5 out of 5 runs:

| TC ID | Expected | Actual |
|---|---|---|
| TC-ROOMS-04 | Deluxe card `$103.20/night` (formula checked on every card) | `$126.42/night` |
| TC-BOOK-03 | summary price per night `$103.20` | `$126.42` |
| TC-BOOK-17 | 1-night total `$103.20` | `$126.42` |
| TC-BOOK-36 | Penthouse price per night after switching rooms `$284.05` | `$297.50` |

TC-BOOK-05 and TC-BOOK-35 are also affected (their totals use this price), but they're reported under BUG-006.

**Test code:** [tests/rooms.spec.ts](../tests/rooms.spec.ts) and [tests/booking.spec.ts](../tests/booking.spec.ts)

**Traces:** `test-results/broken/rooms-Available-Rooms-TC-R-6abd0-s-price-×-1-−-discount-1*/trace.zip` and `test-results/broken/booking-Booking-Form-TC-BO-{691b9,40be3,77278}-*/trace.zip`. The reruns are under `test-results/rerun-broken/`.

**Screenshots:** none. The traces include screencast frames.

**Manual reproduction (2026-11-30):** in the Playwright MCP browser, I read the four cards and got exactly the values in the Actual table, and the booking summary showed $126.42 for Deluxe Room.

**Fixed app for comparison:** all four tests pass on `booknow-fixed`. See `playwright-report/fixed`.

## Notes for the developer

This is analysis from reading the source, not observed behavior. `calcDiscountedBuggy()` in `booknow-broken/app.js` divides the discount by `1000` instead of `100`.
