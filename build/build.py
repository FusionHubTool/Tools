#!/usr/bin/env python3
"""Generates every HTML page from one shell. Run: python3 build/build.py
Set FUSIONHUB_CONTACT_EMAIL to publish a contact address on the site."""
import json
import os
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://fusionhubtool.github.io/Tools/"
CONTACT = os.environ.get("FUSIONHUB_CONTACT_EMAIL", "").strip()
FORM = "https://docs.google.com/forms/d/e/1FAIpQLScdlri0SO1yDa0R-x8VRi0rmgI1Y1nAxaucRtaj_Dt0McDmpQ/viewform"
NEWS = "https://forms.visme.co/formsPlayer/n08wgnj4-subscribe-form"

def mail_link():
    if CONTACT:
        return f'<a href="mailto:{escape(CONTACT)}">{escape(CONTACT)}</a>'
    return f'<a href="{FORM}" rel="noopener">Use the feedback form</a>'

def icon(paths, size=22):
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
            f'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{paths}</svg>')

I = {
 "globe": '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
 "pin": '<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
 "server": '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
 "shield": '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.500-1-8-4-8-9V6z"/><path d="m9 12 2 2 4-4"/>',
 "list": '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
 "lock": '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
 "code": '<path d="m8 7-5 5 5 5M16 7l5 5-5 5"/>',
 "braces": '<path d="M8 3H7a2 2 0 0 0-2 2v5l-2 2 2 2v5a2 2 0 0 0 2 2h1M16 3h1a2 2 0 0 1 2 2v5l2 2-2 2v5a2 2 0 0 1-2 2h-1"/>',
 "link": '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
 "hash": '<path d="M5 9h15M4 15h15M10 3 8 21M16 3l-2 18"/>',
 "key": '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3"/>',
 "clock": '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 "search": '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
 "sun": '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>',
 "menu": '<path d="M4 7h16M4 12h16M4 17h16"/>',
 "spark": '<path d="M12 3l2 5.500L19.500 10.500 14 12.500 12 18l-2-5.500-5.500-2L10 8.500z"/><path d="M19 16v5M16.500 18.500h5"/>',
}

CATS = {
 "network": ("IP & Network Tools", "globe", "Find your public address and learn about networks."),
 "security": ("Cybersecurity Tools", "shield", "Check what your browser and a website reveal."),
 "dev": ("Developer Tools", "code", "Format, encode and inspect data without leaving your browser."),
}

def buttons(*pairs, clear=True):
    out = [f'<button type="button" class="btn{"" if i == 0 else " btn--ghost"}" data-action="{a}">{t}</button>' for i, (a, t) in enumerate(pairs)]
    if clear:
        out.append('<button type="button" class="btn btn--ghost" data-action="clear">Clear</button>')
    return f'<div class="btn-row">{"".join(out)}</div>'

def area(label, ph="", id="in"):
    return f'<div class="field"><label for="{id}">{label}</label><textarea class="input" id="{id}" placeholder="{escape(ph)}" spellcheck="false"></textarea></div>'

def lookup(button):
    return f'''<form id="lookup-form" novalidate><div class="field"><label for="ip">IP address</label>
<input class="input" id="ip" type="text" placeholder="8.8.8.8 or 2001:4860:4860::8888" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="status"></div>
<div class="btn-row"><button class="btn" type="submit">{button}</button><a href="IP.html">Find my own IP</a></div></form>'''

def header_tool(verb):
    return f'''<form id="url-form" novalidate><div class="field"><label for="url">Website address</label>
<input class="input" id="url" type="text" inputmode="url" placeholder="https://example.com" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="status"></div>
<button class="btn" type="submit">{verb}</button></form>
<p class="note" id="no-api" hidden>Live URL checking is not switched on for this site: browsers do not let one website read another’s headers. Paste the headers below instead.</p>
<details id="paste-box" open><summary>Analyse pasted headers</summary>
<form id="paste-form">{area("Response headers", "Run:  curl -sIL https://example.com  and paste the output here", "raw")}
<button class="btn" type="submit">Analyse headers</button></form></details>'''

LOCAL = "Runs entirely in your browser. Your input is not uploaded."
# id: (file, category, icon, name, short description, keywords, privacy note, form, scripts, help, related)
TOOLS = {
 "my-ip": ("IP", "network", "globe", "My IP Address", "See the public IP address websites see.", "what is my ip ipv4 ipv6",
   "Your browser asks ipify.org for your address when this page opens. ipify therefore sees your IP.",
   '<button class="btn btn--ghost btn--sm" type="button" id="refresh">Check again</button>', ["network"],
   "<p>This is the address your connection presents to the internet. Behind a VPN or proxy you will see its address. Devices on your own network usually have different private addresses.</p>", ["ip-location", "provider", "safety"]),
 "ip-location": ("IPlo", "network", "pin", "IP Location Lookup", "Approximate country, region and city for an IP.", "geolocation lookup where",
   "The address you enter is sent to FreeIPAPI, or to ipwho.is if the first is unavailable.",
   lookup("Look up location"), ["network"],
   "<p>Locations come from registry and network data. Country is usually right; city and coordinates can be far off, especially on mobile networks and VPNs. They never identify a person or a street address.</p>", ["provider", "my-ip", "safety"]),
 "provider": ("np", "network", "server", "Network Provider", "Find the ISP or organisation behind an IP.", "isp asn jio airtel broadband organisation",
   "The address you enter is sent to ipwho.is, or to FreeIPAPI if the first is unavailable.",
   lookup("Find provider"), ["network"],
   "<p>The ASN identifies the network that announces the address. It may be a hosting company or VPN rather than a home internet provider.</p>", ["ip-location", "my-ip", "safety"]),
 "safety": ("net", "security", "shield", "Network Safety Checker", "See which addresses your browser reveals.", "webrtc leak vpn privacy",
   "Starting the check contacts ipify.org and Google’s public STUN server (stun.l.google.com). Both see your IP address.",
   '<button class="btn" type="button" id="run">Start check</button>', ["connection"],
   "<p>WebRTC, used for calls in the browser, can reveal addresses that differ from those of normal web requests.</p><p>This is a limited check, not a security audit. It cannot detect DNS leaks, confirm that a VPN works, or find malware or breached data.</p>", ["my-ip", "security-headers", "ip-location"]),
 "headers": ("head", "security", "list", "HTTP Header Checker", "Read a web server’s response headers.", "response server content-type curl",
   "Pasted headers stay in your browser. When live checking is enabled, the URL you enter is sent to the FusionHub inspection service, which requests it. Do not enter private or tokenised links.",
   header_tool("Check headers"), ["headers"],
   "<p>Headers describe a response: its type, caching rules, server and security policies. A server can return different headers for other paths, methods or visitors.</p>", ["security-headers", "url", "safety"]),
 "security-headers": ("securityheader", "security", "lock", "Security Header Checker", "Check six common browser security headers.", "csp hsts x-frame-options referrer permissions",
   "Pasted headers stay in your browser. When live checking is enabled, the URL you enter is sent to the FusionHub inspection service, which requests it. Do not enter private or tokenised links.",
   header_tool("Check security headers"), ["headers"],
   "<p><b>Present</b> means the header was found. <b>Review</b> means its value looks weak. <b>Missing</b> means it was not in this response. There is no grade: headers are one layer and do not show whether a site is safe.</p>", ["headers", "safety", "jwt"]),
 "json": ("json", "dev", "braces", "JSON Formatter", "Format, minify and validate JSON.", "validator pretty print beautify", LOCAL,
   area("JSON", '{"hello": "world"}') + buttons(("format", "Format"), ("minify", "Minify"), ("validate", "Validate")), ["dev"],
   "<p>Uses the browser’s standard JSON parser, so comments and trailing commas are invalid. Integers beyond 2<sup>53</sup> lose precision when reformatted.</p>", ["jwt", "base64", "url"]),
 "base64": ("base64", "dev", "code", "Base64 Encoder / Decoder", "Convert text to and from Base64.", "encode decode base64url", LOCAL,
   area("Input") + '<div class="field"><label class="check"><input type="checkbox" id="urlsafe"> URL-safe output</label></div>' + buttons(("encode", "Encode"), ("decode", "Decode")), ["dev"],
   "<p>Base64 is an encoding, not encryption. Anyone can decode it. Text is treated as UTF-8.</p>", ["url", "jwt", "hash"]),
 "url": ("url", "dev", "link", "URL Encoder / Decoder", "Percent-encode or decode URL text.", "encodeuricomponent query string", LOCAL,
   area("Input") + buttons(("encode", "Encode"), ("decode", "Decode")), ["dev"],
   "<p>Encoding is for one component, such as a query value, so characters like <code>/ ? &amp;</code> are escaped too. Decoding leaves <code>+</code> unchanged.</p>", ["base64", "json", "headers"]),
 "uuid": ("uuid", "dev", "key", "UUID Generator", "Create random version 4 UUIDs.", "guid unique id", LOCAL,
   '<div class="field"><label for="count">How many (1–100)</label><input class="input" id="count" type="number" min="1" max="100" value="5"></div>' + buttons(("generate", "Generate"), clear=False), ["dev"],
   "<p>Generated with the browser’s cryptographic random source.</p>", ["hash", "timestamp", "json"]),
 "hash": ("hash", "dev", "hash", "Hash Generator", "SHA-1, SHA-256, SHA-384 and SHA-512 of text.", "checksum digest sha", LOCAL,
   area("Text") + '<div class="field"><label for="algo">Algorithm</label><select class="input" id="algo"><option>SHA-256</option><option>SHA-384</option><option>SHA-512</option><option>SHA-1</option></select></div>' + buttons(("hash", "Generate hash")), ["dev"],
   "<p>A hash is a fingerprint of the input. SHA-1 is broken for security use. None of these is suitable on its own for storing passwords.</p>", ["base64", "uuid", "jwt"]),
 "jwt": ("jwt", "dev", "lock", "JWT Decoder", "Read a token’s header and claims.", "json web token bearer auth", LOCAL + " Even so, treat live tokens as passwords.",
   area("Token", "eyJhbGciOi…") + buttons(("decode", "Decode")), ["dev"],
   "<p>Decoding does not verify the signature. Only your server, with the right key, can decide whether a token is genuine.</p>", ["base64", "json", "timestamp"]),
 "regex": ("regex", "dev", "search", "Regex Tester", "Try JavaScript regular expressions.", "regular expression match pattern", LOCAL,
   '<div class="field"><label for="pattern">Pattern (without slashes)</label><input class="input" id="pattern" type="text" spellcheck="false" autocapitalize="off" placeholder="(\\d{4})-(\\d{2})"></div><div class="field"><label for="flags">Flags</label><input class="input" id="flags" type="text" value="g" maxlength="8" autocapitalize="off"></div>' + area("Test text") + buttons(("test", "Test")), ["dev"],
   "<p>Uses JavaScript syntax, which differs from PCRE, Python and others. Patterns that run longer than two seconds are stopped.</p>", ["json", "url", "timestamp"]),
 "timestamp": ("timestamp", "dev", "clock", "Timestamp Converter", "Convert Unix time and dates.", "unix epoch date utc iso", LOCAL,
   '<div class="field"><label for="in">Timestamp or date</label><input class="input" id="in" type="text" placeholder="1767225600 or 2026-01-01T00:00:00Z"></div>' + buttons(("convert", "Convert"), ("now", "Use current time")), ["dev"],
   "<p>The unit is inferred from the number’s size. A date without a time zone is read as local time, except a plain <code>YYYY-MM-DD</code>, which is read as UTC.</p>", ["uuid", "jwt", "json"]),
}
POPULAR = ["ip-location", "safety", "my-ip", "provider", "headers", "security-headers"]
NEW = ["json", "base64", "url", "uuid", "hash", "jwt", "regex", "timestamp"]

def io(a, b):
    return f'<span class="io"><span>{a}</span><i></i><b>{b}</b></span>'

def art(body):
    return f'<svg class="art" viewBox="0 0 240 110" fill="none" stroke="currentColor" stroke-width="1.5">{body}</svg>'

# Decorative examples of what each tool works with. Values are true or documentation-reserved.
SPEC = {
 "my-ip": '<span class="octets"><b>203</b><b>0</b><b>113</b><b>7</b></span><small>example address</small>',
 "ip-location": art('<path opacity=".3" d="M0 28h240M0 55h240M0 82h240M40 0v110M80 0v110M120 0v110M160 0v110M200 0v110"/><ellipse cx="120" cy="80" rx="46" ry="13" opacity=".45"/><ellipse cx="120" cy="80" rx="22" ry="6"/><path fill="currentColor" stroke="none" d="M120 82c-10-14-19-24-19-36a19 19 0 0 1 38 0c0 12-9 22-19 36zm0-29a7 7 0 1 0 0-14 7 7 0 0 0 0 14z"/>'),
 "provider": art('<path stroke-dasharray="4 5" d="M50 55h50M140 55h50"/><rect x="14" y="40" width="36" height="28" rx="4"/><path d="M24 76h16"/><rect x="100" y="32" width="40" height="46" rx="6" fill="currentColor" fill-opacity=".18"/><path d="M110 44h20M110 55h20M110 66h20"/><circle cx="210" cy="55" r="20"/><path d="M190 55h40M210 35c9 9 9 31 0 40M210 35c-9 9-9 31 0 40"/>'),
 "safety": art('<circle cx="120" cy="55" r="50" opacity=".25"/><circle cx="120" cy="55" r="36" opacity=".45"/><circle cx="120" cy="55" r="22" opacity=".7"/><path fill="currentColor" fill-opacity=".2" d="M120 39l14 5v10c0 9-6 14-14 17-8-3-14-8-14-17V44z"/><path d="m114 54 4 4 8-8"/><g fill="currentColor" stroke="none"><circle cx="161" cy="30" r="4"/><circle cx="76" cy="74" r="4"/></g>'),
 "headers": '<span class="code"><b>HTTP/2 200</b><br><em>content-type:</em> text/html<br><em>cache-control:</em> max-age=600</span>',
 "security-headers": '<span class="pills"><b>CSP</b><b>HSTS</b><b>X-Frame-Options</b><b>Referrer-Policy</b><b>Permissions-Policy</b><b>nosniff</b></span>',
 "json": '<span class="code">{<br>&nbsp;&nbsp;<em>"name"</em>: "FusionHub",<br>&nbsp;&nbsp;<em>"free"</em>: true<br>}</span>',
 "base64": io("Hi", "SGk="),
 "url": io("a b&amp;c", "a%20b%26c"),
 "uuid": '<span class="code big">3f2b8c1e-9a47-<br><em>4</em>d6e-b0f5-<br>7c21d8e4a913</span>',
 "hash": io("abc", "ba7816bf8f01…"),
 "jwt": '<span class="code jwt"><b>eyJhbGciOiJIUzI1NiJ9</b><br>.<em>eyJzdWIiOiIxIn0</em><br>.<i>c2lnbmF0dXJl</i></span>',
 "regex": '<span class="code big"><em>\\d{4}</em><br>since <mark>2026</mark></span>',
 "timestamp": io("0", "1970-01-01"),
}

def href(tid):
    return f"tool/{TOOLS[tid][0]}.html"

def card(tid, base="", h="h3"):
    f, cat, ic, name, desc, kw = TOOLS[tid][:6]
    words = escape(f"{name} {desc} {kw} {CATS[cat][0]}".lower())
    return (f'<article class="tool-card cat-{cat}" data-words="{words}"><div class="spec" aria-hidden="true">{SPEC[tid]}</div>'
            f'<div class="tool-card__body"><{h}><a class="stretch" href="{base}{href(tid)}">{name}</a></{h}><p>{desc}</p>'
            f'<div class="card__meta"><span class="tag">{CATS[cat][0]}</span><span class="card__go" aria-hidden="true">Open tool</span></div></div></article>')

def row(tid):
    f, cat, ic, name, desc = TOOLS[tid][:5]
    return (f'<li class="row cat-{cat}"><span class="icon-box">{icon(I[ic])}</span><div><h3><a class="stretch" href="{href(tid)}">{name}</a></h3>'
            f'<p>{desc}</p></div></li>')

def grid(ids, base="", h="h3", kind=""):
    return f'<div class="tool-grid {kind}">{"".join(card(i, base, h) for i in ids)}</div>'

def in_cat(c):
    return [i for i, t in TOOLS.items() if t[1] == c]

LOGO = icon('<path d="M12 2 3 7v10l9 5 9-5V7z"/><path d="M12 8v8M8 10v4M16 10v4"/>', 26)

def shell(path, title, desc, body, current="", scripts=(), tool="", base=None, robots="", popup=True):
    b = "../" * path.count("/") if base is None else base
    def nav(label, url, key):
        cur = ' aria-current="page"' if key == current else ""
        return f'<li><a href="{b}{url}"{cur}>{label}</a></li>'
    canon = SITE + ("" if path == "index.html" else path)
    full = title if "FusionHub" in title else f"{title} · FusionHub"
    csp = ("default-src 'self'; script-src 'self' https://www.googletagmanager.com; style-src 'self'; "
           "img-src 'self' data: https://*.google-analytics.com https://www.googletagmanager.com; connect-src 'self' https:; "
           "worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'")
    csp_tag = f'<meta http-equiv="Content-Security-Policy" content="{csp}">\n'
    js = "".join(f'<script src="{b}js/{s}.js" defer></script>\n' for s in ["config", "tools-index", "app", "assistant", "lib", *scripts])
    base_tag = '<base href="/Tools/">\n' if path == "404.html" else ""
    skip = "404.html#main" if path == "404.html" else "#main"
    return f'''<!doctype html>
<html lang="en" class="no-js" data-theme="dark" data-base="{b}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
{csp_tag}{base_tag}<title>{escape(full)}</title>
<meta name="description" content="{escape(desc)}">
<meta name="referrer" content="strict-origin-when-cross-origin">
{robots}<link rel="canonical" href="{canon}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="FusionHub">
<meta property="og:title" content="{escape(full)}">
<meta property="og:description" content="{escape(desc)}">
<meta property="og:url" content="{canon}">
<meta property="og:image" content="{SITE}favicon/android-chrome-512x512.png">
<meta name="twitter:card" content="summary">
<link rel="icon" type="image/png" sizes="32x32" href="{b}favicon/favicon-32x32.png">
<link rel="apple-touch-icon" href="{b}favicon/apple-touch-icon.png">
<link rel="manifest" href="{b}favicon/site.webmanifest">
<script src="{b}js/theme.js"></script>
<link rel="stylesheet" href="{b}css/tokens.css">
<link rel="stylesheet" href="{b}css/base.css">
<link rel="stylesheet" href="{b}css/components.css">
<link rel="stylesheet" href="{b}css/layout.css">
{js}</head>
<body{f' data-tool="{tool}"' if tool else ""}{"" if popup else " data-no-popup"}>
<a class="skip" href="{skip}">Skip to content</a>
<header class="site-header"><nav class="container nav" aria-label="Main">
<a class="brand" href="{b}index.html">{LOGO}<span>FusionHub</span></a>
<div class="nav__menu" id="menu"><ul class="nav__links">
{nav("Home", "index.html", "home")}{nav("IP &amp; Network", "Tool.html#network", "network")}{nav("Cybersecurity", "Tool.html#security", "security")}{nav("Developer", "Tool.html#dev", "dev")}{nav("About", "about.html", "about")}{nav("Contact", "contact.html", "contact")}
<li class="nav__extra"><a href="{b}Privacy.html">Privacy Policy</a></li><li class="nav__extra"><a href="{b}terms.html">Terms</a></li>
</ul></div>
<button type="button" class="btn btn--ai" data-assistant-open aria-haspopup="dialog" aria-label="AI Assistant">{icon(I["spark"], 20)}<span>AI Assistant</span></button>
<button type="button" class="btn btn--ghost btn--icon" data-search-open aria-label="Search tools">{icon(I["search"], 20)}</button>
<button type="button" class="btn btn--ghost btn--icon" data-theme-toggle aria-label="Switch theme">{icon(I["sun"], 20)}</button>
<button type="button" class="btn btn--ghost btn--icon menu-btn" aria-label="Menu" aria-expanded="false" aria-controls="menu">{icon(I["menu"], 20)}</button>
</nav></header>
<dialog id="search-dialog" aria-label="Search tools">
<label for="dialog-search">Search tools</label><input class="input" id="dialog-search" type="search" autocomplete="off">
<p class="hint" id="dialog-status" role="status"></p><ul class="search-results" id="dialog-results"></ul>
<button type="button" class="btn btn--ghost btn--sm" data-search-close>Close</button></dialog>
<dialog id="assistant" class="drawer" aria-labelledby="assistant-h">
<div class="drawer__head"><h2 id="assistant-h">AI Assistant</h2><button type="button" class="btn btn--ghost btn--sm" data-assistant-close>Close</button></div>
<div id="assistant-off" hidden><p>The AI assistant isn’t switched on yet. You can still find the right tool here.</p>
<label for="assistant-search">What do you need to do?</label><input class="input" id="assistant-search" type="search" autocomplete="off" placeholder="Try “IP” or “token”">
<p class="hint" id="assistant-search-status" role="status"></p><ul class="search-results" id="assistant-search-results" hidden></ul>
<p><a href="{b}contact.html">Contact us</a></p></div>
<div id="assistant-on" hidden><p class="hint">AI answers can be wrong. Messages are sent to FusionHub’s assistant service on Cloudflare. Don’t paste passwords, tokens or private data.</p>
<div class="chat-log" id="chat-log" role="log" aria-live="polite" tabindex="0"></div>
<form id="chat-form"><label class="sr-only" for="chat-input">Your question</label><textarea class="input" id="chat-input" rows="2" maxlength="1000" placeholder="Ask about a tool, IP addresses or web security"></textarea>
<button class="btn" type="submit">Send</button></form></div></dialog>
<main id="main">
{body}
</main>
<footer class="site-footer"><div class="container">
<div class="news-band"><div><h2>Get the FusionHub newsletter</h2><p class="muted">The signup form opens in a new tab.</p></div>
<a class="btn" href="{NEWS}" target="_blank" rel="noopener" data-subscribe>Subscribe</a></div>
<div class="footer-grid">
<div><h2>FusionHub</h2><p class="muted">Free internet, security and developer tools. No account needed.</p></div>
<div><h2>Tools</h2><ul><li><a href="{b}Tool.html#network">IP &amp; Network</a></li><li><a href="{b}Tool.html#security">Cybersecurity</a></li><li><a href="{b}Tool.html#dev">Developer</a></li></ul></div>
<div><h2>Company</h2><ul><li><a href="{b}about.html">About</a></li><li><a href="{b}contact.html">Contact</a></li><li><a href="https://sites.google.com/view/fusionhubtool/home" rel="noopener">Blog</a></li></ul></div>
<div><h2>Legal</h2><ul><li><a href="{b}Privacy.html">Privacy Policy</a></li><li><a href="{b}terms.html">Terms</a></li><li><button type="button" class="btn btn--ghost btn--sm" data-consent-open hidden>Analytics choice</button></li></ul></div>
<div><h2>Follow</h2><ul><li><a href="https://github.com/fusionhubtool" rel="noopener">GitHub</a></li><li><a href="https://x.com/fusionhub_ind" rel="noopener">X (Twitter)</a></li><li><a href="https://instagram.com/fusionhubtools" rel="noopener">Instagram</a></li></ul></div>
</div>
<p class="footer-bottom">© Atheros Intelligence Ltd. 2026. All rights reserved.</p>
</div></footer>
</body>
</html>
'''

def write(path, *a, **k):
    (ROOT / path).write_text(shell(path, *a, **k), encoding="utf-8")

def crumbs(*items, base=""):
    lis = [f'<li><a href="{base}index.html">Home</a></li>'] + [f'<li><a href="{base}{u}">{t}</a></li>' if u else f'<li aria-current="page">{t}</li>' for t, u in items]
    return f'<nav class="crumbs" aria-label="Breadcrumb"><ol>{"".join(lis)}</ol></nav>'

def simple(path, title, desc, html, **k):
    k.setdefault("popup", False)
    k.setdefault("current", path.split(".")[0].lower())
    write(path, title, desc, f'<div class="container page page--narrow">{crumbs((title, None), base=k.get("base") or "")}<h1>{title}</h1><div class="prose">{html}</div></div>', **k)

def heading(c):
    name, ic, desc = CATS[c]
    return (f'<div class="section__head"><span class="icon-box">{icon(I[ic])}</span>'
            f'<div><h2 id="{c}-h">{name}</h2><p>{desc}</p></div></div>')

def sections():
    """Full catalogue: each category has its own layout."""
    return "".join(f'<section class="section zone cat-{c}" id="{c}" aria-labelledby="{c}-h">{heading(c)}{grid(in_cat(c), kind="tool-grid--" + c)}</section>' for c in CATS)

def overview():
    """Homepage: compact lists, so the page does not repeat the large cards."""
    return "".join(f'<section class="section cat-{c}" id="{c}" aria-labelledby="{c}-h">{heading(c)}<ul class="rows">{"".join(row(i) for i in in_cat(c))}</ul>'
                   f'<p><a href="Tool.html#{c}">View all {CATS[c][0]}</a></p></section>' for c in CATS)

def main():
    index = [{"name": t[3], "desc": t[4], "keywords": t[5], "category": CATS[t[1]][0], "url": href(i)} for i, t in TOOLS.items()]
    (ROOT / "js/tools-index.js").write_text("window.FH_TOOLS = " + json.dumps(index, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")

    why = [("No account", "Open a tool and use it."), ("Honest results", "Tools report only what they actually check, and say what they cannot."),
           ("Local where possible", "The developer tools process your input in the browser. Network tools state which service they contact."),
           ("Your choice on analytics", "Google Analytics loads only if you allow it.")]
    home = f'''<section class="hero"><div class="container hero__inner">
<h1>Everything You Need for a Better Internet.</h1>
<p>Explore powerful internet utilities, security diagnostics, and developer tools — all in one place.</p>
<div class="hero__search"><label class="sr-only" for="hero-search">Search tools</label>
<input class="input" id="hero-search" type="search" placeholder="Search tools: IP, JSON, headers…" autocomplete="off">
<p class="hint" id="hero-status" role="status"></p><ul class="search-results" id="hero-results" hidden></ul></div>
<div class="btn-row"><a class="btn" href="Tool.html">Browse all tools</a><a class="btn btn--ghost" href="tool/IP.html">What is my IP?</a></div>
</div></section>
<div class="container">
<section class="section" aria-labelledby="popular-h"><h2 id="popular-h">Popular tools</h2>{grid(POPULAR)}</section>
{overview()}
<section class="section" aria-labelledby="new-h"><h2 id="new-h">New in version 2.0</h2><p class="muted">Eight developer tools: {", ".join(f'<a href="{href(i)}">{TOOLS[i][3]}</a>' for i in NEW)}.</p></section>
<section class="section" aria-labelledby="why-h"><h2 id="why-h">Why use FusionHub</h2><div class="grid">{"".join(f'<div class="card"><h3>{a}</h3><p>{b}</p></div>' for a, b in why)}</div></section>
</div>'''
    write("index.html", "FusionHub — Free IP, security and developer tools", "Free internet utilities, security diagnostics and developer tools. No account needed.", home, current="home")
    (ROOT / "server/tools.js").write_text("export default " + json.dumps([{k: t[k] for k in ("name", "desc", "category", "url")} for t in index], ensure_ascii=False) + ";\n", encoding="utf-8")

    chips = [("all", "All", len(TOOLS))] + [(c, CATS[c][0], len(in_cat(c))) for c in CATS]
    bar = "".join(f'<button type="button" class="chip cat-{k}" data-filter="{k}" aria-pressed="{"true" if k == "all" else "false"}">{t} <span>{n}</span></button>' for k, t, n in chips)
    write("Tool.html", "All tools", "Browse every FusionHub tool: IP and network, cybersecurity and developer utilities.",
          f'''<div class="container page">{crumbs(("All tools", None))}<div class="catalog-head"><h1>Pick a tool. Get an answer.</h1>
<p class="lead">{len(TOOLS)} free tools, no account. Use them lawfully and only on systems and data you are allowed to inspect.</p>
<div class="filters js-only"><label class="sr-only" for="filter">Filter tools</label><input class="input" id="filter" type="search" placeholder="Filter by name or task" autocomplete="off">
<div class="chips" role="group" aria-label="Category">{bar}</div></div><p class="hint" id="filter-status" role="status"></p></div>{sections()}</div>''', scripts=["catalog"])

    for tid, (f, cat, ic, name, desc, kw, privacy, form, scripts, help_, related) in TOOLS.items():
        body = f'''<div class="container page page--narrow cat-{cat}">{crumbs((CATS[cat][0], f"Tool.html#{cat}"), (name, None), base="../")}
<div class="tool-head"><div><h1>{name}</h1><p class="lead">{desc}</p></div><div class="spec" aria-hidden="true">{SPEC[tid]}</div></div><p class="note">{privacy}</p>
<section class="panel tool" aria-label="{name}">{form}
<noscript><p class="status" data-kind="error">This tool needs JavaScript.</p></noscript>
<div class="status" id="status" role="status" data-kind=""></div><div class="result" id="result" hidden></div></section>
<section class="prose" aria-labelledby="about-h"><h2 id="about-h">Understanding the results</h2>{help_}</section>
<section class="section" aria-labelledby="rel-h"><h2 id="rel-h">Related tools</h2>{grid(related, "../")}</section></div>'''
        write(f"tool/{f}.html", name, f"{desc} Free on FusionHub, no account needed.", body, current=cat, scripts=["tools/common", *[f"tools/{s}" for s in scripts]], tool=tid)

    simple("about.html", "About FusionHub", "What FusionHub is and how its tools work.", '''<p>FusionHub is a free collection of internet tools in three groups: IP and network, cybersecurity and developer utilities.</p>
<h2>How the tools work</h2><p>Developer tools run in your browser. Network tools need outside services, and each tool page names the service before or as you use it.</p>
<h2>Limits</h2><p>IP locations are estimates. Header and connection checks are narrow observations, not security audits.</p>
<h2>Feedback</h2><p><a href="contact.html">Contact us</a> with problems or suggestions.</p>''')

    simple("contact.html", "Contact", "Contact FusionHub, send feedback or subscribe to the newsletter.", f'''<section class="panel"><h2>Reach us</h2>
<p>{mail_link()}</p><p><a href="https://github.com/fusionhubtool">GitHub</a> · <a href="https://x.com/fusionhub_ind">X</a> · <a href="https://instagram.com/fusionhubtools">Instagram</a></p></section>
<section class="panel"><h2>Feedback and newsletter</h2><p>Both forms are hosted by third parties and open in a new tab.</p><div class="btn-row">
<a class="btn" href="{FORM}" target="_blank" rel="noopener">Send feedback</a><a class="btn btn--ghost" href="{NEWS}" target="_blank" rel="noopener">Subscribe to newsletter</a></div></section>
<section class="panel"><h2>AI Assistant</h2><p>Ask which tool to use or what a result means.</p>
<button type="button" class="btn btn--ghost" data-assistant-open>Open the assistant</button></section>''')

    old = (ROOT / "build/privacy-original.html").read_text(encoding="utf-8")
    simple("Privacy.html", "Privacy Policy", "How FusionHub handles your information.", f'''<section class="panel"><h2>What the current site does</h2>
<ul><li>No accounts. FusionHub’s own pages do not save what you type into tools.</li>
<li>Your theme and analytics choice are saved in your browser’s local storage.</li>
<li>Google Analytics loads only if you allow it.</li>
<li>Network tools contact ipify.org, FreeIPAPI, ipwho.is or Google’s STUN server, as stated on each page. Live header checks, if enabled, send the URL to FusionHub’s inspection service.</li>
<li>The host (GitHub Pages) and these services may log your IP address under their own policies.</li>
<li>If you use the AI Assistant when it is switched on, your messages are sent to FusionHub’s service and processed by Cloudflare Workers AI. FusionHub does not save the conversation.</li>
<li>Your answer to the newsletter pop-up is remembered in local storage. Feedback (Google Forms) and newsletter signup (Visme) are third-party services you open yourself.</li></ul></section>
<p class="note">The policy below is the earlier published text, last updated February 29, 2024. It refers to accounts and purchases that the site does not have and is awaiting the owner’s review.</p>{old}''')

    simple("terms.html", "Terms of Use", "Terms for using FusionHub tools.", f'''<p class="note">Draft for review by the site owner. It has not been checked by a lawyer.</p>
<h2>Acceptable use</h2><p>Use the tools lawfully. Do not use them to harass, spy on or harm others, or to access systems without permission.</p>
<h2>No warranty</h2><p>Tools are provided as they are. Results, including IP locations and security observations, can be incomplete or wrong. Do not rely on them alone for important decisions.</p>
<h2>Third-party services</h2><p>Some tools depend on outside services with their own terms and limits, and may become unavailable.</p>
<h2>Contact</h2><p><a href="contact.html">Contact page</a></p>''')

    simple("error.html", "Access denied", "You do not have access to this page.", '<p>Error 403. You do not have permission to view that page.</p><p><a class="btn" href="index.html">Go to the homepage</a></p>', robots='<meta name="robots" content="noindex">\n')
    simple("404.html", "Page not found", "That page does not exist.", '<p>The address may be mistyped, or the page has moved.</p><p><a class="btn" href="Tool.html">Browse all tools</a></p>', base="", robots='<meta name="robots" content="noindex">\n')

    urls = ["", "Tool.html", "about.html", "contact.html", "Privacy.html", "terms.html", *[href(i) for i in TOOLS]]
    (ROOT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(f"<url><loc>{SITE}{u}</loc></url>\n" for u in urls) + "</urlset>\n", encoding="utf-8")

if __name__ == "__main__":
    main()
