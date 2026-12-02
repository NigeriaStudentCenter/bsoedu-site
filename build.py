#!/usr/bin/env python3
"""Build the static BSOE site into docs/.

The enquiry inbox is read from the BSOE_CONTACT_EMAIL environment variable,
so it lives in one place and is not hard-coded in the source:

    BSOE_CONTACT_EMAIL=you@yourdomain python3 build.py

Each file in src/pages/*.html starts with a metadata block:
<!--
path: /students/
title: Students & Graduates
description: ...
nav: students
-->
The rest is the page body, wrapped in the shared header and footer.
"""
import os, re, shutil, pathlib, html, sys

ROOT = pathlib.Path(__file__).parent
SRC, OUT = ROOT / "src", ROOT / "docs"
SITE = "https://bsoedu.org"
CONTACT_EMAIL = os.environ.get("BSOE_CONTACT_EMAIL", "").strip()
FORM_ENDPOINT = f"https://formsubmit.co/ajax/{CONTACT_EMAIL}" if CONTACT_EMAIL else ""
LIVE = os.environ.get("BSOE_LIVE") == "1"  # writes CNAME for bsoedu.org
# Sub-path for a preview copy, e.g. BSOE_BASE=/bsoedu-site on nigeriastudentcenter.github.io
BASE = os.environ.get("BSOE_BASE", "").rstrip("/")


def rebase(text):
    """Prefix root-relative links with BASE, and keep preview copies out of search engines."""
    if not BASE:
        return text
    text = re.sub(r'((?:href|src|content)=")/(?!/)', rf"\1{BASE}/", text)
    text = text.replace("url=/", f"url={BASE}/")
    return text.replace("<head>", '<head>\n  <meta name="robots" content="noindex">', 1)

NAV = [
    ("programs", "/programs/", "What we do"),
    ("courses", "/courses/", "Courses"),
    ("hr", "/hr-professionals/", "AI for HR"),
    ("business", "/business-owners/", "Entrepreneurs"),
    ("students", "/students/", "Students"),
    ("academy", "/ai-academy/", "AI Academy"),
    ("impact", "/impact/", "Impact"),
    ("about", "/about/", "About"),
]


# Old WordPress addresses -> new pages, so existing links keep working.
REDIRECTS = {
    "employability-support": "/students/",
    "finance": "/students/",
    "partnerships-credibility": "/bsoe/",
    "resources": "/programs/",
    "privacy-policy-2": "/privacy-policy/",
    "from-the-villa-to-the-village": "/impact/#return",
    "fuel-the-journey-donate-to-the-nigeria-student-ambassador": "/impact/#donate",
    "ai-employability-ai-agents-summit-nigerian-students-ambassador": "/impact/",
    "your-entrepreneur-score-results-next-step-plan": "/business-owners/",
}
for slug in ("start-your-ai-journey start-upskilling ai-for-hr-syllabus hr-ai-syllabus hr-business-partner "
             "hr-consulting-syllabus people-analytics learning-and-development-syllabus organisational-development-syllabus "
             "hr-generalist-syllabus compensation-and-benefits strategic-talent-acquisition digital-hr-syllabus "
             "hr-coordinator-syllabus people-data-and-data-insight-syllabus sourcing-and-recruitment hr-manager-syllabus").split():
    REDIRECTS[slug] = "/hr-professionals/"

for slug in ("the-next-evolutionof-the-hrbp-model 9-step-hrbp-capability-framework ai-risk-mitigation-cheat-sheet "
             "protecting-employee-data-guide hrbp-model-implementation-roadmap stakeholder-management-playbook "
             "article-hrs-ai-first-operating-model the-post-ai-hrbp-model hrbp-assessment-model ai-in-hr-cheat-sheet-collection "
             "83-ai-prompts-for-hr activity-report pilot-program-goal-2 pilot-program-review mitigation-risks carousel-page "
             "interactive-quiz ai-feasibility-quiz ai-application-activity").split():
    REDIRECTS[slug] = "/hr-professionals/"

# Old HR pages now live again at their original addresses (src/hr-library). Only the duplicates redirect.
_LIB = {p.stem for p in (pathlib.Path(__file__).parent / "src" / "hr-library").glob("*.html")}
for _s in [s for s in REDIRECTS if s in _LIB]:
    del REDIRECTS[_s]
REDIRECTS["the-next-evolutionof-the-hrbp-model"] = "/the-post-ai-hrbp-model/"
REDIRECTS["hr-ai-syllabus"] = "/ai-for-hr-syllabus/"

LIB_BAR = """<div class="bsoe-libbar" style="all:initial;display:block;background:#2a1747;font-family:Inter,Arial,Helvetica,sans-serif;position:relative;z-index:50">
<div style="max-width:1200px;margin:0 auto;padding:10px 18px;display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;justify-content:space-between">
<a href="/" style="all:unset;cursor:pointer;display:flex;align-items:center;gap:10px;color:#fff;font-weight:700;font-size:16px"><img src="/assets/logo-256.png" alt="" width="30" height="30" style="border-radius:50%;background:#fff">BSOE</a>
<span style="display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;font-size:14px">
<a href="/hr-resources/" style="all:unset;cursor:pointer;color:#f3e8ff">&larr; AI for HR library</a>
<a href="/hr-professionals/" style="all:unset;cursor:pointer;color:#f3e8ff">AI for HR programmes</a>
<a href="/contact/?for=HR" style="all:unset;cursor:pointer;background:linear-gradient(135deg,#c9a24a,#ecd9a3);color:#2a1747;font-weight:700;padding:8px 14px;border-radius:999px">Book a free call</a></span></div></div>
"""
LIB_FOOT = """<div style="all:initial;display:block;background:#2a1747;color:#e9ddf7;font-family:Inter,Arial,Helvetica,sans-serif;font-size:13px;text-align:center;padding:18px">
&copy; The British School of Outdoor Education (BSOE) &middot; <a href="/privacy-policy/" style="color:#e9ddf7">Privacy</a> &middot; <a href="/hr-resources/" style="color:#e9ddf7">AI for HR library</a></div>
"""

REDIRECT_PAGE = """<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>Moved | BSOE</title>
<meta name="robots" content="noindex"><link rel="canonical" href="{site}{to}"><meta http-equiv="refresh" content="0; url={to}">
</head><body><p>This page has moved to <a href="{to}">{site}{to}</a>.</p></body></html>
"""


def parse(p):
    text = p.read_text()
    m = re.match(r"<!--(.*?)-->\s*", text, re.S)
    meta = dict(
        (k.strip(), v.strip())
        for k, v in (line.split(":", 1) for line in m.group(1).strip().splitlines())
    )
    return meta, text[m.end():]


def nav_html(active):
    out = []
    for key, href, label in NAV:
        cur = ' aria-current="page"' if key == active else ""
        out.append(f'<a href="{href}"{cur}>{label}</a>')
    return "\n          ".join(out)


def build():
    if not CONTACT_EMAIL:
        print("WARNING: BSOE_CONTACT_EMAIL is not set; the enquiry form and email link are disabled in this build.", file=sys.stderr)
    template = (SRC / "template.html").read_text()
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    shutil.copytree(ROOT / "assets", OUT / "assets")
    for f in ("style.css", "site.js"):
        shutil.copy(SRC / f, OUT / "assets" / f)
    email_link = (
        f'<a href="mailto:{CONTACT_EMAIL}">{CONTACT_EMAIL}</a>' if CONTACT_EMAIL else '<a href="/contact/">Use our enquiry form</a>'
    )
    urls = []
    for p in sorted((SRC / "pages").glob("*.html")):
        meta, body = parse(p)
        is_home, is_404 = meta["path"] == "/", meta["path"] == "/404/"
        full_title = "BSOE | Practical AI, Employability & Enterprise Training" if is_home else f"{meta['title']} | BSOE"
        page = (
            template.replace("{{TITLE}}", html.escape(full_title))
            .replace("{{DESCRIPTION}}", html.escape(meta["description"]))
            .replace("{{CANONICAL}}", SITE + meta["path"])
            .replace("{{NAV}}", nav_html(meta.get("nav", "")))
            .replace("{{BODY}}", body)
            .replace("{{EMAIL_LINK}}", email_link)
            .replace("{{FORM_ENDPOINT}}", FORM_ENDPOINT)
        )
        dest = OUT / "404.html" if is_404 else OUT / meta["path"].strip("/") / "index.html"
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(rebase(page))
        if not is_404:
            urls.append(SITE + meta["path"])
    for p in sorted((SRC / "hr-library").glob("*.html")):
        meta, rest = parse(p)
        styles, body = rest.split("<!--BODY-->", 1)
        # Old pages were designed for desktop: let wide tables scroll on phones instead of the whole page.
        body = re.sub(r"<table\b", '<div class="bsoe-tablewrap"><table', body).replace("</table>", "</table></div>")
        styles += '\n<style>.bsoe-tablewrap{max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}@media (max-width:700px){body *{min-width:0}.cover,.section{max-width:100%;box-sizing:border-box}.page{box-sizing:border-box}}</style>'
        page = (f'<!doctype html>\n<html lang="en-GB">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n'
                f'<title>{html.escape(meta["title"])} | BSOE</title>\n<meta name="description" content="{html.escape(meta["description"])}">\n'
                f'<link rel="canonical" href="{SITE}{meta["path"]}">\n<link rel="icon" href="/assets/favicon.png">\n{styles.strip()}\n</head>\n<body>\n{LIB_BAR}{body}\n{LIB_FOOT}</body>\n</html>\n')
        dest = OUT / meta["path"].strip("/") / "index.html"
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(rebase(page))
        urls.append(SITE + meta["path"])
    for slug, to in REDIRECTS.items():
        d = OUT / slug
        d.mkdir(parents=True, exist_ok=True)
        (d / "index.html").write_text(rebase(REDIRECT_PAGE.format(site=SITE, to=to)))
    (OUT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f"  <url><loc>{u}</loc></url>\n" for u in urls)
        + "</urlset>\n"
    )
    (OUT / "robots.txt").write_text(
        "User-agent: *\nDisallow: /\n" if BASE else f"User-agent: *\nAllow: /\nSitemap: {SITE}/sitemap.xml\n"
    )
    (OUT / ".nojekyll").write_text("")
    if LIVE:
        (OUT / "CNAME").write_text("bsoedu.org\n")
    print(f"Built {len(urls)} pages into {OUT}")


if __name__ == "__main__":
    build()
