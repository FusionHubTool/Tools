"""Browser tests with third-party services mocked. Run from the project root:
python3 tests/browser_test.py   (needs Playwright and Chrome/Chromium)"""
import functools, http.server, json, shutil, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SHOTS = Path(sys.argv[1]) if len(sys.argv) > 1 else None

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{srv.server_port}/"
PAGES = sorted(str(p.relative_to(ROOT)) for p in ROOT.glob("*.html")) + sorted(str(p.relative_to(ROOT)) for p in ROOT.glob("tool/*.html"))
failures = []
mode = {"first_provider": "ok"}

def check(ok, label):
    if not ok: failures.append(label)

def mock(route):
    url = route.request.url
    if url.startswith(BASE): return route.continue_()
    def j(body, status=200):
        route.fulfill(status=status, content_type="application/json", headers={"access-control-allow-origin": "*"}, body=json.dumps(body))
    if "api6.ipify" in url: return route.abort()
    if "api.ipify" in url: return j({"ip": "8.8.4.4"})
    if "freeipapi" in url:
        if mode["first_provider"] == "fail": return j({}, 500)
        return j({"ipAddress": "8.8.8.8", "countryName": "<img src=x onerror=window.pwned=1>", "cityName": "Testville", "asn": "15169", "asnOrganization": "Test Org"})
    if "ipwho.is" in url:
        return j({"success": True, "ip": "8.8.8.8", "country": "Fallbackland", "connection": {"asn": 1, "isp": "Test ISP", "org": "Test Org"}})
    route.abort()

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=shutil.which("google-chrome"), args=["--no-sandbox"])
    def new(width, theme="dark"):
        ctx = browser.new_context(viewport={"width": width, "height": 800}, color_scheme=theme)
        ctx.add_init_script("try{localStorage.getItem('fh-consent')||localStorage.setItem('fh-consent','no');localStorage.setItem('fh-news','subscribed')}catch(e){}")
        ctx.route("**/*", mock)
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: m.type == "error" and "Failed to load resource" not in m.text and errors.append(m.text))
        return ctx, page, errors

    # Every page at three widths in both themes
    links = set()
    for width in (320, 768, 1100, 1440):
        for theme in ("dark", "light"):
            ctx, page, errors = new(width, theme)
            for path in PAGES:
                if path == "404.html": continue
                errors.clear()
                page.goto(BASE + path); page.wait_for_load_state("networkidle")
                over = page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
                check(over <= 0, f"overflow {over}px: {path} @{width}")
                check(not errors, f"console errors {path} @{width}: {errors}")
                if width == 1440 and theme == "dark":
                    check(page.locator("h1").count() == 1, f"h1 count: {path}")
                    ids = page.evaluate("[...document.querySelectorAll('[id]')].map(e=>e.id)")
                    check(len(ids) == len(set(ids)), f"duplicate ids: {path}")
                    unlabeled = page.evaluate("""[...document.querySelectorAll('input,textarea,select')].filter(e=>!e.labels.length&&!e.getAttribute('aria-label')).length""")
                    check(not unlabeled, f"unlabelled fields: {path}")
                    links.update(page.evaluate("[...document.querySelectorAll('a[href],link[href],script[src]')].map(e=>e.href||e.src)"))
            ctx.close()
    for url in links:
        if url.startswith(BASE):
            clean, _, frag = url[len(BASE):].partition("#")
            f = ROOT / (clean or "index.html")
            check(f.is_file(), f"broken link: {url}")
            if frag and f.suffix == ".html" and "=" not in frag:
                check(f'id="{frag}"' in f.read_text(), f"missing anchor: {url}")

    ctx, page, errors = new(1280)
    status = lambda: page.locator("#status")
    def done(kind="success"):
        page.wait_for_selector(f"#status[data-kind={kind}]", timeout=8000)
    def go(name):
        errors.clear(); page.goto(BASE + f"tool/{name}.html")
    def click(action): page.click(f"[data-action={action}]")

    go("IP"); done(); check(page.inner_text("#main-ip") == "8.8.4.4", "my ip")
    go("IPlo"); page.fill("#ip", "192.168.1.1"); page.click("#lookup-form [type=submit]"); done("error")
    page.fill("#ip", "8.8.8.8"); page.click("#lookup-form [type=submit]"); done()
    check("Testville" in page.inner_text("#result") and not page.evaluate("window.pwned"), "lookup / injection")
    mode["first_provider"] = "fail"; page.click("#lookup-form [type=submit]"); page.wait_for_selector("text=Fallbackland"); mode["first_provider"] = "ok"
    go("np"); page.fill("#ip", "8.8.8.8"); page.click("#lookup-form [type=submit]"); done(); check("Test ISP" in page.inner_text("#result"), "provider")
    go("net"); page.click("#run"); page.wait_for_selector("#result table", timeout=12000)
    check("Not tested" in page.inner_text("#result"), "safety honesty")
    for name in ("head", "securityheader"):
        go(name); check(page.is_visible("#no-api"), name + " no-api note")
        page.fill("#raw", "HTTP/2 200\ncontent-type: text/html\nx-content-type-options: nosniff"); page.click("#paste-form [type=submit]"); done()
        check("nosniff" in page.inner_text("#result"), name)
    go("json"); page.fill("#in", '{"a":1}'); click("format"); done(); check('"a": 1' in page.inner_text(".output"), "json")
    page.fill("#in", "{bad"); click("format"); done("error")
    go("base64"); page.fill("#in", "hi ✓"); click("encode"); done(); check(page.inner_text(".output") == "aGkg4pyT", "base64")
    go("url"); page.fill("#in", "a b&c"); click("encode"); done(); check(page.inner_text(".output") == "a%20b%26c", "url")
    go("uuid"); click("generate"); done(); check(len(page.inner_text(".output").split()) == 5, "uuid")
    go("hash"); page.fill("#in", "abc"); click("hash"); done(); check(page.inner_text(".output").startswith("ba7816bf8f01"), "sha256")
    go("jwt"); page.fill("#in", "eyJhbGciOiJIUzI1NiJ9.eyJleHAiOjF9.x"); click("decode"); done("warning"); check("expired" in page.inner_text("#result"), "jwt")
    go("regex"); page.fill("#pattern", "(\\d+)"); page.fill("#in", "a1 b22"); click("test"); done(); check(page.locator("#result mark").count() == 2, "regex")
    page.fill("#pattern", "(a+)+$"); page.fill("#in", "a" * 40 + "!"); click("test"); done("error")
    go("timestamp"); page.fill("#in", "0"); click("convert"); done(); check("1970-01-01T00:00:00.000Z" in page.inner_text("#result"), "timestamp")

    # Search, theme persistence, mobile menu
    page.goto(BASE); page.fill("#hero-search", "jwt"); check(page.locator("#hero-results a").count() == 1, "hero search")
    page.fill("#hero-search", "zzzz"); check("No tool" in page.inner_text("#hero-status"), "empty search")
    page.locator("body").click(position={"x": 5, "y": 300}); page.keyboard.press("/"); check(page.is_visible("#search-dialog"), "search shortcut"); page.keyboard.press("Escape")
    page.click("[data-theme-toggle]"); theme = page.get_attribute("html", "data-theme"); page.reload(); check(page.get_attribute("html", "data-theme") == theme == "light", "theme persists")
    ctx.close()
    ctx, page, errors = new(360); page.goto(BASE)
    page.click(".menu-btn"); check(page.is_visible("#menu"), "menu opens"); page.keyboard.press("Escape"); check(not page.is_visible("#menu"), "menu closes")
    if SHOTS:
        page.screenshot(path=str(SHOTS / "home-mobile.png"))
    ctx.close()

    # All tools filtering
    ctx, page, errors = new(1280); page.goto(BASE + "Tool.html")
    visible = lambda: page.locator(".tool-card:visible").count()
    check(visible() == 14, "14 cards"); page.click("[data-filter=security]"); check(visible() == 3, "category filter")
    page.click("[data-filter=all]"); page.fill("#filter", "token"); check(visible() >= 1 and visible() < 14, "text filter")
    page.fill("#filter", "zzzz"); check("No tool" in page.inner_text("#filter-status"), "empty filter")
    page.click(".nav__links a[href$='#dev']"); page.wait_for_timeout(300); check(visible() == 14, "nav link resets filter")
    # Header links and assistant, not yet switched on
    for name in ("about.html", "contact.html"):
        check(page.is_visible(f".nav__links a[href$='{name}']"), "header link " + name)
    page.click(".btn--ai"); check(page.is_visible("#assistant-off") and not page.is_visible("#assistant-on"), "assistant off state")
    page.fill("#assistant-search", "jwt"); check(page.locator("#assistant-search-results a").count() == 1, "assistant tool search")
    check(not errors, f"catalog errors {errors}"); ctx.close()

    # Assistant switched on (endpoint mocked); reply must render as text
    ctx, page, errors = new(360)
    ctx.route("**/js/config.js", lambda r: r.fulfill(content_type="text/javascript", body="window.FH_CONFIG={assistantApi:'https://api.test/assistant'}"))
    replies = [(200, {"reply": "<img src=x onerror=window.pwned=1> hello"}), (429, {"error": "Too many requests. Wait a minute."})]
    def answer(r):
        status, body = replies.pop(0)
        r.fulfill(status=status, content_type="application/json", headers={"access-control-allow-origin": "*", "access-control-allow-headers": "content-type"}, body=json.dumps(body))
    ctx.route("https://api.test/**", answer)
    page.goto(BASE); page.click(".btn--ai"); page.fill("#chat-input", "hi"); page.press("#chat-input", "Enter")
    page.wait_for_selector("text=hello"); check(not page.evaluate("window.pwned"), "assistant injection")
    page.fill("#chat-input", "again"); page.press("#chat-input", "Enter"); page.wait_for_selector("text=Too many requests"); check(page.input_value("#chat-input") == "again", "keeps unsent text")
    if SHOTS: page.screenshot(path=str(SHOTS / "assistant-mobile.png"))
    ctx.close()

    # Newsletter pop-up: waits for the consent answer, then remembers "No thanks"
    ctx = browser.new_context(viewport={"width": 390, "height": 800}); ctx.route("**/*", mock); page = ctx.new_page(); page.goto(BASE)
    page.wait_for_timeout(5000); check(page.locator(".news-pop").count() == 0, "popup waits for consent")
    page.get_by_role("button", name="Decline").click(); page.wait_for_selector(".news-pop", timeout=8000)
    if SHOTS: page.screenshot(path=str(SHOTS / "popup-mobile.png"))
    page.get_by_role("button", name="No thanks").click(); page.reload(); page.wait_for_timeout(5500); check(page.locator(".news-pop").count() == 0, "popup stays dismissed")
    ctx.close()

    if SHOTS:
        for theme, width, name in (("dark", 1280, "tools-dark"), ("light", 1280, "tools-light"), ("dark", 390, "tools-mobile")):
            ctx, page, _ = new(width, theme); page.goto(BASE + "Tool.html"); page.screenshot(path=str(SHOTS / f"{name}.png"), full_page=True); ctx.close()

    # Consent: no analytics request before the visitor allows it
    ctx = browser.new_context(); seen = []
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(BASE) else (seen.append(r.request.url), r.abort()))
    page = ctx.new_page(); page.goto(BASE); page.wait_for_load_state("networkidle")
    check(not seen, f"third-party request before consent: {seen}")
    page.get_by_role("button", name="Allow").click(); page.wait_for_timeout(500); check(any("googletagmanager" in u for u in seen), "analytics after consent")
    ctx.close()

    if SHOTS:
        for theme in ("dark", "light"):
            ctx, page, _ = new(1280, theme); page.goto(BASE); page.screenshot(path=str(SHOTS / f"home-{theme}.png")); 
            page.goto(BASE + "tool/securityheader.html"); page.fill("#raw", "content-type: text/html\nx-frame-options: DENY"); page.click("#paste-form [type=submit]")
            page.screenshot(path=str(SHOTS / f"tool-{theme}.png"), full_page=True); ctx.close()
    browser.close()

srv.shutdown()
print(f"{len(PAGES)} pages, {len(failures)} failure(s)")
print("\n".join(failures[:40]))
sys.exit(1 if failures else 0)
