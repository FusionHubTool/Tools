# Testing report — FusionHub 2.0 (28 December 2026)

Environment: local HTTP server, headless Chrome. **All third-party services were mocked**: the test environment cannot reach them.

## Passed
- 7 unit tests: IP validation, header parsing and states, encoding/JWT/UUID/time, SSRF rejections, redirect re-validation, endpoint origin/method/body/rate limit.
- Browser run over 22 pages (404 excluded from layout checks) at 320, 768 and 1440px in dark and light: no horizontal overflow, no console errors.
- One h1 per page, no duplicate ids, all form fields labelled, no broken internal links or anchors.
- Every tool exercised, including invalid input, provider fallback, hostile text in API data (shown as text) and a runaway regex (stopped).
- Search, `/` shortcut, theme persistence, mobile menu and Escape.
- No third-party request on the homepage before analytics consent.

## Added in version 2.1
- Unit test for the assistant route (input validation, server-side instructions, missing configuration); 8 unit tests pass.
- Browser run repeated with an extra 1100px width: no overflow or console errors.
- All tools filtering, About and Contact header links, assistant panel switched off and switched on (endpoint mocked, including hostile text and a rate-limit error), newsletter pop-up timing and dismissal.

## Colour contrast (calculated)
Body, muted, link and status text meet 4.5:1 on all surfaces in both themes (light-theme green was darkened after measuring 4.44). Input and ghost-button borders meet 3:1.

## Performance
The homepage's HTML, CSS and scripts are about 50 KB uncompressed, with no web fonts or images, against roughly 6 MB of images in the old project. No Lighthouse run.

## Not tested
- Live responses from ipify, FreeIPAPI, ipwho.is, STUN, Analytics, Visme and Google Forms.
- The real Workers AI model.
- The Worker on Cloudflare.
- Firefox, Safari, physical phones, screen readers.
