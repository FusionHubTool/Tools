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
| `js/assistant.js`, `js/catalog.js` | Assistant panel; All tools filtering |
| `js/config.js` | Public settings |
| `server/` | Optional header inspection endpoint |

## Add a developer tool
1. Add an entry to `TOOLS` and its card example to `SPEC` in `build/build.py`.
2. Add a function with the same id to `tools` in `js/tools/dev.js`.
3. Add the id to `NEW` if wanted, rebuild and run the tests.

Cards, search, category page and sitemap update automatically.

## Deploy the site (GitHub Pages)
Back up the current repository, replace its contents with this folder, commit and push. Keep Pages set to deploy from the branch root. No build runs on the server.
If the address is not `/Tools/`, change `SITE` and the `404.html` base path in `build/build.py`, `server/wrangler.toml`, and `robots.txt`.

## Switch on the AI Assistant and live header checking
Both run on the small server in `server/` (Cloudflare Workers; you need your own account). The assistant uses Cloudflare Workers AI, so no API key goes in the website.
1. `cd server && npx wrangler deploy`
2. In `js/config.js`, set `assistantApi` to the printed address followed by `/assistant`, and `headerApi` to the printed address. Either can be left empty.
3. In Cloudflare, add a rate limiting rule for that address. The built-in limit (20/minute for each route) is per server instance only.

Workers AI's free plan allows 10,000 Neurons a day and then stops answering until 00:00 UTC ([pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)). The model is set in `server/worker.js`; override it with an `AI_MODEL` variable if Cloudflare retires it.

## Newsletter pop-up
It links to `newsletterUrl` in `js/config.js`. Set it to an empty string to turn the pop-up off. "No thanks" hides it for 30 days.

## Tests
```
node --test tests/unit.test.mjs      # Node 20+
python3 tests/browser_test.py        # needs Playwright and Chrome
```
