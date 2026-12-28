# FusionHub — Project Audit (Stage 1)

Audited: the uploaded `Tools-main.zip` (source dated April 2024). Findings come from reading the source; the old site's live third-party services could not be called from the audit environment.

## 1. Architecture
Static, multi-page HTML/CSS/JS for GitHub Pages (`fusionhubtool.github.io/Tools/`). No build step, package manifest or backend. Header, side menu, footer and widget snippets are copy-pasted into each page. Links are absolute URLs to the live site, so local copies and forks load production files.

## 2. Page inventory
| File | Purpose | State |
|---|---|---|
| `index.html` | Landing page | Menu links wrong or broken |
| `Tool.html` | Tool list, alerts, newsletter, feedback | Works partly |
| `tool/IP.html` | My IP | Works if ipify responds |
| `tool/IPlo.html` | IP lookup | Legacy API URL, XSS risk |
| `tool/np.html` | Network provider | Minimal |
| `tool/net.html` | "Security Checker" | Results not genuine |
| `tool/head.html` | HTTP headers | Blocked by CORS for most sites |
| `tool/securityheader.html` | Security headers | Reads one header; blocked by CORS |
| `about.html` | About | No viewport, unstyled |
| `contact.html` | Social buttons | Star cursor effect |
| `Privacy.html` | Generated policy template | Fragment with no document shell; describes accounts and purchases that don't exist |
| `error.html` | Decorative "403" page | Links a missing `style3.css` |
| `data/signup.html` | Budibase iframe with camera and location permissions | Linked from nowhere |

## 3. Feature inventory
My IP (ipify, IPv4 only) · IP location lookup · network provider lookup · "network safety" check · header viewer · HSTS viewer · newsletter form · feedback form · AI chat widget · analytics · social links · dismissible warnings.
There is **no** search, theme switch, or developer tool. `IPlo.html` links to a `tool/location` geolocation tool that does not exist.

## 4. External services
| Service | Used for | Note |
|---|---|---|
| api.ipify.org | Public IP | |
| freeipapi.com/api/json | IP lookup | Current documented endpoint is `free.freeipapi.com/api/v1/json` |
| ipinfo.io | Provider, safety check | Unauthenticated |
| ipleak.net/json | Safety check | Code expects `isLeaking`/`ip_leak` fields; not confirmed to exist |
| stun.l.google.com | WebRTC | Contacted on page load without notice |
| Google Analytics `G-78MDV74DXC` | Analytics | Loaded without consent |
| Botsonic (Writesonic) | Chat widget | Service is shutting down (checked 28 Dec 2026; a dashboard notice quoted by a competitor gives 31 Dec). Removed in 2.0 |
| Visme | Newsletter | Full-page embed |
| Google Forms | Feedback | iframe |
| Budibase | `data/signup.html` | |
| cdnjs, ajax.googleapis, code.jquery.com, Google Fonts | Font Awesome, jQuery (unused), Axios (unused) | |

## 5. Bugs
**Misleading results (highest priority)**
1. `mainnet.js`: "surface web" and "dark web" progress bars are computed from whether the ISP name contains "VPN"/"Proxy". No dark-web check exists.
2. The progress width is set on the outer container, not the bar.
3. WebRTC "Secure/Vulnerable" compares against one hardcoded IP (`103.86.98.0`).
4. IP leak shows "Secure" whenever the expected field is absent.
5. DNS leak: inline script uses Node's `require`, which throws in every browser.

**Broken functionality**
- Header checkers `fetch`/XHR other origins; CORS blocks or hides headers. The security tool then prints `Strict-Transport-Security: null`, which reads as "missing".
- `getElementById("main")` does not exist, so the menu scripts throw on open and close.
- Invalid `<meta charset=""UTF-8>` on five pages; duplicated viewport and title tags; `securityheader.html` has content after `</html>`.
- Only `IP.html` has a basic loading text; no validation or useful errors.

**Broken links**
- `instagram.com/...` and `x.com/...` without `https://` (relative 404s); empty YouTube link.
- About links to `/Tool/about.html` and `/Contact.html`; tool pages link to `/tool/IPlo.html` outside `/Tools/`.
- `apple-touch-icon` and manifest icon paths point at the domain root.
- "Pricing", "Terms", "Licenses", "Status" point at README or the fake 403 page. No Terms page exists.

## 6. Security and privacy
- `IPlo.html` writes API data and the input into `innerHTML` / the URL unescaped. `head.html` writes header values into `innerHTML`.
- Screenshot warnings, right-click and text-selection blocking: no security value, harm accessibility.
- Analytics and chat load before consent. The About text says no data is stored, which omits analytics and third parties.
- Warning banner threatens account bans; there are no accounts.
- `_config.yml` and `.github/pages.yml` declare security headers that GitHub Pages does not apply; the repeated `headers:` key also overwrites itself. `pages.yml` is outside `.github/workflows/`, so it is not a workflow.
- Third-party scripts without integrity hashes.

## 7. Compatibility, accessibility, performance, SEO
Fixed-position decorations overflow on phones; menu trigger is a `span` (no keyboard access); images lack alt text; links wrap buttons; `overflow:hidden` can clip content. Images total about 6 MB. No descriptions or meaningful Open Graph data; duplicate titles.

## 8. Technical debt
Duplicated markup and styles, conflicting global CSS files, unused libraries and images, README is a profile page rather than project documentation.

## 9. Recommendations
1. Remove simulated results; report only what is measured.
2. Add a small SSRF-protected server endpoint for header inspection, with a paste-headers mode that needs no server.
3. One design system and one page template.
4. Consent before analytics; chat only on request and away from tool inputs.
5. Relative links, validated input, safe DOM rendering.
6. The About page and README publish two different contact e-mail addresses. Owner to confirm which is correct.
