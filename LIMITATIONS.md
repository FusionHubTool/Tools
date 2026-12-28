# Remaining limitations

1. The AI Assistant and live URL header checking are off until `server/worker.js` is deployed and `js/config.js` is filled in. Until then the assistant panel says so and offers tool search, and header tools accept pasted headers. Redeploy the Worker after changing the tool list so the assistant knows about new tools.
2. The Worker checks DNS before fetching, so it cannot fully prevent DNS rebinding. It is designed for Cloudflare; do not run it inside a private network.
3. No DNS-leak test. It needs your own authoritative DNS server that logs which resolvers query random subdomains.
4. Free IP services have rate limits (FreeIPAPI's is shared by all visitors: 60/minute) and can change or stop.
5. The Visme newsletter form and the Google feedback form could not be tested; check both, since the pop-up now sends people to the newsletter form.
10. The assistant has never run against the real model. Its answers can be wrong.
6. GitHub Pages cannot set HSTS, X-Frame-Options or other response headers of your choice. Pages carry a CSP meta tag only. A proxy such as Cloudflare can add the rest.
7. Privacy Policy and Terms need review by the owner, ideally a lawyer. The old policy describes accounts and purchases that do not exist.
8. No contact address is published unless you set one at build time.
9. MD5 is not offered. There is no minification or offline support.

## Removed, and why
| Removed | Reason |
|---|---|
| Surface/dark web bars, WebRTC/DNS/IP "status" | Results were not measured |
| Screenshot alert, right-click and selection blocking | No protection; harms accessibility |
| Star cursor, decorative art, old images, social SVG files, jQuery, Axios, Font Awesome | Unused or replaced. Outside links to old image files will break |
| Warning/policy banners | Ethical-use text moved to All tools and Terms; the ban threat was untrue without accounts |
| Botsonic chat widget | Botsonic is shutting down ([Writesonic](https://writesonic.com/ai-instructions)); replaced by the built-in assistant |
| `data/signup.html` | Unlinked page embedding an outside app with camera and location permission |
| `_config.yml`, `.github/pages.yml` | The headers they declared were never applied |

Everything is preserved in the original backup.
