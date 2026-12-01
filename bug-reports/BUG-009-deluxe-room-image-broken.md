# BUG-009: The Deluxe Room card shows no image because its image fails to load

**Severity:** Medium. One of the four rooms is shown without a photo, which is a required card element. The room can still be booked.

## Environment

| | |
|---|---|
| App | `booknow-broken` at commit `a5118b9` |
| Browser | Chromium 156.0.8078.4 (Playwright 1.64.1) |
| URL | http://localhost:3000 (served with `npx serve booknow-broken -l 3000`) |
| Starting state | Fresh page load, logged out. Internet access is needed, because room images come from images.unsplash.com. |

## Steps to reproduce

1. Open http://localhost:3000.
2. Sign in with the practice credentials from `.env.example`. The Available Rooms page opens.
3. Look at the image area of the **Deluxe Room** card (the first card), and compare it with the other three cards.

## Expected result

From `requirements.md`, Available Rooms: "Each card: room name, description, image, …".

The Deluxe Room card should show a room photo, like the other cards.

## Actual result

The Deluxe Room image area shows no photo. The other three cards show their photos.

## Evidence

**TC ID that caught it:** TC-ROOMS-05 (every room card image loads). It failed on `booknow-broken` in 5 out of 5 runs.

**Failure message:** "Deluxe Room image should load (naturalWidth > 0)". Received 0.

**Test code:** [tests/rooms.spec.ts](../tests/rooms.spec.ts)

**Trace:** `test-results/broken/rooms-Available-Rooms-TC-R-1d760-every-room-card-image-loads-chromium/trace.zip`. The trace's network log shows a request to `https://images.unsplash.com/BROKEN_LINK_404/hotel-deluxe.jpg` that got no response (status −1). The other three images in the same trace returned 200. The reruns are under `test-results/rerun-broken/`.

**Screenshots:** none. The trace includes screencast frames.

**Manual reproduction (2026-11-30):** in the Playwright MCP browser, the Deluxe Room `<img>` had `src="https://images.unsplash.com/BROKEN_LINK_404/hotel-deluxe.jpg"`, `complete: true` and `naturalWidth: 0`, which means it finished loading with no image.

**Fixed app for comparison:** TC-ROOMS-05 passes on `booknow-fixed`. See `playwright-report/fixed`.

## Notes for the developer

This is analysis from reading the source, not observed behavior. The Deluxe Room entry in the `ROOMS` array in `booknow-broken/app.js` has an invalid `img` URL. This `<img>` also has no `alt` attribute. That is tracked separately as open question TC-ROOMS-13, not as part of this bug.
