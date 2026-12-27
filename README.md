# FusionHub 2.0

Free IP & network, cybersecurity and developer tools. Static HTML, CSS and JavaScript with no framework.

## Run locally
```
python3 -m http.server 8000
```
Open http://localhost:8000. Use a server rather than double-clicking files: the regex tester needs one.

## Edit and rebuild
HTML pages are generated. Edit `build/build.py`, not the `.html` files, then run:
```
FUSIONHUB_CONTACT_EMAIL="you@your-domain" python3 build/build.py
```
The variable is optional. Without it the site shows the feedback form and social links instead of an address.

| Path | Contents |
|---|---|
| `css/tokens.css` | Colours, type, spacing, radius, shadows (both themes) |
| `css/base.css`, `components.css`, `layout.css` | Elements; buttons, inputs, cards, results; navigation and page layouts. Breakpoint: 900px |
| `js/app.js` | Theme, menu, search, consent, chat |
| `js/lib.js` | Testable logic (validation, header analysis, encoding) |
| `js/tools/` | Tool behaviour |
| `js/config.js` | Public settings |
| `server/` | Optional header inspection endpoint |

## Add a developer tool
1. Add an entry to `TOOLS` in `build/build.py`.
2. Add a function with the same id to `tools` in `js/tools/dev.js`.
3. Add the id to `NEW` if wanted, rebuild and run the tests.

Cards, search, category page and sitemap update automatically.

## Deploy the site (GitHub Pages)
Back up the current repository, replace its contents with this folder, commit and push. Keep Pages set to deploy from the branch root. No build runs on the server.
If the address is not `/Tools/`, change `SITE` and the `404.html` base path in `build/build.py`, `server/wrangler.toml`, and `robots.txt`.

## Enable live header checking (optional)
Browsers cannot read other sites' headers, so this needs the small server in `server/` (Cloudflare Workers; you need your own account).
1. `cd server && npx wrangler deploy`
2. Set `headerApi` in `js/config.js` to the address it prints.
3. In Cloudflare, add a rate limiting rule for that address. The built-in limit (20/minute) is per server instance only.

## Tests
```
node --test tests/unit.test.mjs      # Node 20+
python3 tests/browser_test.py        # needs Playwright and Chrome
```
