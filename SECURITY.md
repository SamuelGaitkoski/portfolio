# Security

Audit of 2026-11-28 and what protects the site. Re-run the checks below after big changes.

The site is static (Astro, `output: 'static'`): no database, no logins, no stored visitor data. The only
server code is the contact form endpoint, `api/email/send.ts`, which emails the message to the site owner
through SMTP.

## What protects the site

| Area | How |
|---|---|
| Secrets | SMTP credentials live only in Vercel environment variables and are read on the server (`process.env.SMTP_*`). Nothing secret is bundled into the site. `.env*` is ignored at the repo root and in `frontend/`; no env file has ever been committed. |
| Contact form input | The API accepts only `POST` with a JSON body, rejects posts whose `Origin` is another site, and requires `name` (≤100), `subject` (≤150) and `message` (≤5000) as non-empty strings. The form mirrors the limits with `maxlength`. Visitor text only goes into the plain-text email body; the subject and recipient are fixed. |
| Bots | Hidden honeypot field `website`; posts that fill it get a fake success and no email. |
| Rate limit | Vercel Firewall rule "Contact form rate limit": 5 `POST`s to `/api/email/send` per IP every 10 minutes, enforced since 2026-11-28. |
| SMTP | `requireTLS` on port 587 (or TLS from the start on 465), so the password is never sent in plain text. |
| Headers (root `vercel.json`) | `Content-Security-Policy` (only this site's own scripts, styles, fonts and images; no frames, no plugins; forms post only here), `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` (camera, mic, location, payment, USB off). Vercel adds HSTS. |
| HTML from content | `set:html` is only fed text written in the repo at build time, never visitor input. |
| Dependencies | Dependabot alerts and security-fix pull requests are on; `.github/dependabot.yml` adds weekly npm and monthly GitHub Actions updates. CodeQL default setup scans every push. |

Only the root `vercel.json` is read by Vercel (the project uses its `builds`/`routes`); `frontend/vercel.json`
and `frontend/public/_headers` are ignored, so headers go in the root file.

## Known leftovers

- `frontend/` is on Astro 5. `npm audit` still lists Astro (and sharp, zod, esbuild, picomatch through it):
  the fixes are in Astro 7. The advisories hit server rendering, the dev server and image processing of
  untrusted files; this site is pre-rendered from its own files, so the live exposure is low. The upgrade
  also drops `@astrojs/tailwind`, so it needs Tailwind wired through PostCSS and a visual check of every page.
- The CSP allows `'unsafe-inline'` scripts because of Astro's inline theme and view-transition scripts.
  Hashes would tighten it.
- `npm test` in `frontend/` can't run: `jsdom` is not installed.
- Private vulnerability reporting is off: turn it on in GitHub → Settings → Advanced Security.

## Reporting a vulnerability

Please don't open a public issue. Use GitHub's private vulnerability reporting on this repository (Security
tab → Report a vulnerability) once it's enabled, or contact the owner through the site's contact form.

## Checks to run

- `npm audit --omit=dev` in the root and in `frontend/` — nothing critical/high outside the Astro note above.
- `curl -sI https://www.samuelgda.com/` — the headers above are present.
- `/security-review` in Claude Code before merging changes to `api/` or the contact form.
- `gitleaks detect` — scans the code and history for committed secrets.
