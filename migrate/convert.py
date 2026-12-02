#!/usr/bin/env python3
"""One-off: turn the old WordPress HR pages (migrate/raw/*.json, from the WP REST API)
into standalone pages in src/hr-library/<slug>.html.

Each old page was a complete HTML document pasted into WordPress, with its own CSS and
script. We keep that design and behaviour, remove WordPress wrappers and leftover
editing notes, fix dead links, and let build.py add the BSOE bar, footer and metadata.
Run once; after that, edit src/hr-library/*.html directly.
"""
import html, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW, OUT = ROOT / "migrate" / "raw", ROOT / "src" / "hr-library"
FORM = "https://forms.office.com/Pages/ResponsePage.aspx?id=iBFpdp2b7ke7Wir-xS9NXkpgLZIEiUNDtHJNCjHCrCFUNjY2UEI0T1pKUUFTQUk4MTI2MUFJTVhINC4u"

# The same content is published at two addresses; keep one and redirect the other.
DUPLICATES = {"the-next-evolutionof-the-hrbp-model": "the-post-ai-hrbp-model", "hr-ai-syllabus": "ai-for-hr-syllabus"}

# "View Course" buttons on the course map pointed nowhere.
COURSE_LINKS = {
    "HR Business Partner 2.0": "/hr-business-partner/",
    "Artificial Intelligence for HR": "/ai-for-hr-syllabus/",
    "HR Consulting": "/hr-consulting-syllabus/",
    "People Analytics": "/people-analytics/",
    "Learning &amp; Development": "/learning-and-development-syllabus/",
    "Organizational Development": "/organisational-development-syllabus/",
    "HR Generalist": "/hr-generalist-syllabus/",
    "Compensation &amp; Benefits": "/compensation-and-benefits/",
    "Strategic Talent Acquisition": "/strategic-talent-acquisition/",
    "HR Coordinator": "/hr-coordinator-syllabus/",
    "People Data &amp; Business Insights": "/people-data-and-data-insight-syllabus/",
    "Sourcing and Recruitment": "/sourcing-and-recruitment/",
    "HR Manager": "/hr-manager-syllabus/",
}
NO_SYLLABUS = "/contact/?for=HR"  # Talent Management has no syllabus page

TITLES = {"article-hrs-ai-first-operating-model": "HR's AI-First Operating Model",
          "stakeholder-management-playbook": "Stakeholder Management Playbook",
          "people-data-and-data-insight-syllabus": "People Data and Business Insight Syllabus",
          "sourcing-and-recruitment": "Sourcing and Recruitment Syllabus"}


def fix_course_map(body):
    def card(m):
        a = m.group(0)
        name = re.search(r"<h4>(.*?)</h4>", a)
        to = COURSE_LINKS.get(name.group(1).strip(), NO_SYLLABUS) if name else NO_SYLLABUS
        return a.replace('href="#"', f'href="{to}"')
    return re.sub(r"(?s)<article\b.*?</article>", card, body)


def convert(slug, d):
    c = d["content"]["rendered"]
    start, end = c.find("<!DOCTYPE"), c.rfind("</html>")
    doc = c[start:end + 7] if start >= 0 else c
    tail = c[end + 7:] if slug == "start-your-ai-journey" else ""
    head = re.search(r"(?s)<head>(.*?)</head>", doc).group(1)
    styles = "\n".join(re.findall(r"(?s)<style[^>]*>.*?</style>", head))
    body = re.search(r"(?s)<body[^>]*>(.*)</body>", doc).group(1)

    body = re.sub(r"(?s)<!--.*?-->", "", body)                     # editing notes
    body = body.replace("https://bsoedu.org/", "/")
    body = re.sub(r'\sdata-link-placeholder="[^"]*"', "", body)
    body = re.sub(r'(?s)<div class="footer-note">[^<]*attached image[^<]*</div>', "", body)
    body = re.sub(r'(?s)<div class="cover-foot">[^<]*placeholders[^<]*</div>', "", body)
    body = body.replace("Employee data guide placeholder", "Employee data guide")
    body = re.sub(r'(?s)<img[^>]*src="YOUR_[A-Z_]+"[^>]*/?>', "", body)  # image never supplied
    body = body.replace("BOOK_A_CALL_LINK", "/contact/?for=HR")
    body = re.sub(r"https://forms\.office\.com/Pages/DesignPageV2\.aspx\?[^\"']*", FORM, body)  # editor link -> public form
    if slug == "start-upskilling":
        body = fix_course_map(body)
        body = body.replace('<section class="section">\n      <div class="section-head">\n        <div class="pill">C. Course Catalogue</div>', '<section class="section" id="courses">\n      <div class="section-head">\n        <div class="pill">C. Course Catalogue</div>', 1)
        tabs = {"journey": ("/start-your-ai-journey/", "Open Start Your AI Journey"),
                "upskilling": ("#courses", "See the 15 courses below"),
                "articles": ("/hr-resources/#guides", "Read the guides and articles"),
                "newsletter": ("/contact/?for=HR", "Ask us about updates"),
                "syllabus": (FORM, "Request the syllabus")}
        for k, (to, label) in tabs.items():
            body = re.sub(r'(?s)(id="panel-%s".*?)<a href="#" class="tab-link">Click to view course</a>' % k,
                          lambda m: m.group(1) + f'<a href="{to}" class="tab-link">{label}</a>', body, count=1)
    if slug == "start-your-ai-journey":
        body = re.sub(r'<a href="#" class=<"[^"]+"><Start Your AI Journey></a>', f'<a href="{FORM}" class="btn btn-primary">Start your AI journey</a>', body)
        body = re.sub(r'<a href="#" class=<"[^"]+"><Download the syllabus></a>', '<a href="#download-syllabus" class="btn btn-secondary">Download the syllabus</a>', body)
        dl = re.search(r'(?s)<div id="download-syllabus".*?</div>\s*</div>\s*</div>', tail).group(0)
        dl = re.sub(r'\sclass="[^"]*"', "", dl).replace("<div id=", '<div class="lg-download" id=', 1)
        body += "\n" + dl.replace("<a ", '<a class="btn btn-primary" ', 1)
        styles += "\n<style>.lg-download{max-width:1200px;margin:0 auto 48px;padding:28px 18px;font-family:Arial,Helvetica,sans-serif}.lg-download .btn{background:#0f4d3c;color:#fff}</style>"
    assert 'href="#"' not in body, slug
    title = TITLES.get(slug, html.unescape(d["title"]["rendered"]))
    text = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", re.sub(r"(?s)<(script|style).*?</\1>", "", body))).strip()
    desc = html.unescape(text)[:155].rsplit(" ", 1)[0]
    meta = f"<!--\npath: /{slug}/\ntitle: {title}\ndescription: {desc}\nmodified: {d['modified'][:10]}\n-->\n"
    return meta + styles + "\n<!--BODY-->\n" + body.strip() + "\n"


OUT.mkdir(parents=True, exist_ok=True)
for f in sorted(RAW.glob("*.json")):
    slug = f.stem
    if slug in DUPLICATES:
        continue
    (OUT / f"{slug}.html").write_text(convert(slug, json.load(open(f))[0]))
print("converted", len(list(OUT.glob("*.html"))), "pages; duplicates redirected:", DUPLICATES)
