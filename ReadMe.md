# Calby.edu Landing Page

Marketing landing page for Calby's free RN and LVN education programs. Static HTML/CSS/JS frontend served by a tiny Express server. Designed to deploy on **Railway**, but also works on GitHub Pages / Netlify / Vercel as pure static.

## What's in here

| File / folder | Purpose |
|---|---|
| `server.js` | Tiny Express server. Serves static files and generates `/config.js` from env vars. |
| `package.json` | Node dependencies and `npm start` entrypoint for Railway. |
| `railway.json` | Railway deploy config (Nixpacks build, healthcheck on `/healthz`). |
| `.env.example` | Template for the env vars Railway needs. |
| `index.html` | Main landing page with hero, program highlights, locations, CTA |
| `our-story.html` | Background on Calby and the mission behind the free program |
| `program.html` | Detailed curriculum, schedule, and certification requirements |
| `locations.html` | Partner college locations and clinical site info |
| `faq.html` | Common applicant questions answered |
| `apply.html` | Application form (post-Stripe redirect target) |
| `thank-you.html` | Confirmation shown after application submit |
| `admin.html` | Password-gated visit + applications dashboard |
| `404.html` | Custom not-found page |
| `config.js` | Static fallback only — Railway shadows this with env-var values |
| `css/styles.css` | All styles (design inspired by webb.edu) |
| `js/tracker.js` | Visit tracking, included on every page |
| `js/form.js` | Application form submission logic |
| `js/admin.js` | Admin dashboard logic |
| `apps-script/Code.gs` | Google Apps Script backend (form + tracking) |
| `apps-script/INSTRUCTIONS.md` | How to deploy the Apps Script |
| `docs/DEPLOYMENT.md` | Full deployment + configuration walkthrough |

## Quick start (Railway)

1. Push this folder to a new GitHub repo.
2. In Railway, **New Project -> Deploy from GitHub repo** and pick that repo.
3. In the Railway service's **Variables** tab, set:
   - `STRIPE_PAYMENT_LINK` (your Stripe Payment Link URL)
   - `APPS_SCRIPT_URL` (deployed Google Apps Script Web App URL)
   - `ADMIN_PASSWORD_HASH` (SHA-256 hex of your admin password)
4. Railway auto-builds with Nixpacks (`npm install` + `npm start`) and exposes a public URL.
5. Follow `apps-script/INSTRUCTIONS.md` to set up the Google Sheets backend (run this before step 3 so you have the URL).
6. See `docs/DEPLOYMENT.md` for the full walkthrough including custom domains and Stripe redirect setup.

## Local dev

```bash
npm install
cp .env.example .env  # then fill in values
npm start
# open http://localhost:3000
```

## How the pieces work together

```
[Visitor] ──> [Static pages on GitHub Pages]
                       │
            tracker.js logs every page view ──> [Google Apps Script] ──> [Google Sheet: Visits]
                       │
            Visitor clicks CTA ──> [Stripe Payment Link] ──> redirect ──> [apply.html]
                                                                            │
                                                                form.js POSTs to ──> [Google Apps Script] ──> [Google Sheet: Applications]
                                                                            │
                                                                            └──> emails you a copy
                       │
            You visit /admin.html ──> enter password ──> reads both sheets ──> dashboard
```

## License

See `LICENSE`.
