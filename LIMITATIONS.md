# Remaining limitations

1. Live URL header checking is off until `server/worker.js` is deployed. Paste mode works now.
2. The Worker checks DNS before fetching, so it cannot fully prevent DNS rebinding. It is designed for Cloudflare; do not run it inside a private network.
3. No DNS-leak test. It needs your own authoritative DNS server that logs which resolvers query random subdomains.
4. Free IP services have rate limits (FreeIPAPI's is shared by all visitors: 60/minute) and can change or stop.
5. The Botsonic and Visme services and both forms may no longer be active; check each one. The Contact page has no Content-Security-Policy so the chat widget can load.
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
| `data/signup.html` | Unlinked page embedding an outside app with camera and location permission |
| `_config.yml`, `.github/pages.yml` | The headers they declared were never applied |

Everything is preserved in the original backup.
