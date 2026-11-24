# bsoedu.org

Static rebuild of the BSOE website (replaces the WordPress site on GoDaddy).

- Edit pages in `src/pages/*.html`, shared layout in `src/template.html`, styles in `src/style.css`.
- Build: `BSOE_CONTACT_EMAIL=<inbox> python3 build.py` → `docs/`. The inbox is kept out of the source on purpose.
- Old WordPress URLs redirect to the new pages (see `REDIRECTS` in `build.py`).
- Enquiry form posts to FormSubmit; the first real submission sends an activation email to the inbox (check M365 quarantine).
- Go live: `BSOE_LIVE=1` writes the CNAME; host on GitHub Pages from `main:/docs`, then point bsoedu.org DNS at GitHub Pages (keep the M365 MX/SPF records).
