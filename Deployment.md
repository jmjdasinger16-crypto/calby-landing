# Deployment guide

The site is a static HTML/CSS/JS frontend with a tiny Express server (`server.js`). The server's only job is to serve files and generate `/config.js` from environment variables, so secrets live in your hosting provider and never touch git.

## Recommended: Railway

### One-time setup

1. **Set up Apps Script first** (you'll need the Web App URL in step 4 below). Follow `apps-script/INSTRUCTIONS.md`.
2. **Set up your Stripe Payment Link** (see the Stripe section below). You'll need this URL in step 4.
3. **Push the project to GitHub.** Create a new repo and push everything in this folder to `main`.
4. **Create the Railway project.**
   - Go to https://railway.app and click **New Project -> Deploy from GitHub repo**.
   - Select your repo. Railway detects Node automatically (Nixpacks).
   - When the build finishes, the service will fail-soft because env vars aren't set yet. That's expected.
5. **Set environment variables.** In your Railway service, click **Variables** and add:

   | Name | Value |
   |---|---|
   | `STRIPE_PAYMENT_LINK` | `https://buy.stripe.com/...` (from Stripe) |
   | `APPS_SCRIPT_URL` | `https://script.google.com/macros/s/.../exec` |
   | `ADMIN_PASSWORD_HASH` | SHA-256 hex of your admin password (see below) |
   | `APPLICATION_FEE` | `20` (optional — only if you want to change the displayed fee) |

   To generate `ADMIN_PASSWORD_HASH`, paste this in any browser console and replace `your-password`:

   ```js
   crypto.subtle.digest('SHA-256', new TextEncoder().encode('your-password'))
     .then(b => console.log([...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')))
   ```

6. **Redeploy.** Railway redeploys automatically when you save variables. Click **Deployments** and wait for it to go green.
7. **Generate the public URL.** In the service's **Settings -> Networking**, click **Generate Domain**. You'll get a `*.up.railway.app` URL.
8. **Verify.**
   - Visit `/healthz` — you should see `{"ok":true,"env":{"stripeConfigured":true,...}}`.
   - Visit the home page, click around. Check the Google Sheet's `Visits` tab — rows should appear.
   - Visit `/admin.html` and sign in.

### Custom domain (calby.edu)

1. In Railway, **Settings -> Networking -> Custom Domain**, add `www.calby.edu`.
2. Railway shows you a CNAME target. In your DNS provider, create a `CNAME` record from `www` to that target.
3. For the apex `calby.edu`, set up DNS forwarding from `calby.edu` to `www.calby.edu` (or an ALIAS/ANAME if your DNS supports it).
4. Wait for SSL provisioning (Railway handles certs automatically).

### Future: dynamic Stripe verification

Right now the application form is unlocked via the `?paid=1` query param after the Stripe redirect. That's good enough but trivially bypassable. If you want to harden it: set up a Stripe webhook in `server.js` (a stub is left in place) that verifies the Checkout session signature, writes the session ID to a `PaidSessions` Google Sheet, and have `apply.html` check the session ID against that sheet before unlocking. This is a 30-minute upgrade if/when you want it.

## Alternative: GitHub Pages (no server)

If you ever want to drop the Node server and go pure static (e.g. for a backup mirror):

1. Edit `config.js` directly with real values for the three placeholders.
2. In your repo settings, **Pages -> Build and deployment -> Source: Deploy from a branch**, pick `main` / `(root)`.
3. GitHub will publish at `https://<your-username>.github.io/<repo>/`.
4. The Express server isn't used; the static `config.js` is served as-is. Be careful — committing real secrets to git is what we're avoiding by using Railway.

## Local dev

```bash
npm install
cp .env.example .env  # then fill in real values
npm start             # opens on http://localhost:3000
```

If you don't have a Stripe link or Apps Script URL handy, you can skip them — pages render with placeholder warnings in the console. The form won't submit successfully, but the UI flows are testable.

## Configuration checklist

| Variable | Where to get it |
|---|---|
| `STRIPE_PAYMENT_LINK` | From your Stripe dashboard — see the Stripe section below. |
| `APPS_SCRIPT_URL` | From `apps-script/INSTRUCTIONS.md` after deploying the script. |
| `ADMIN_PASSWORD_HASH` | SHA-256 hash of your chosen admin password (recipe above). |

Confirm none of the literal placeholder strings still appear in your code:

```bash
grep -R "STRIPE_PAYMENT_LINK_HERE\|APPS_SCRIPT_WEB_APP_URL\|ADMIN_PASSWORD_HASH" --exclude-dir=node_modules .
```

(It's fine if they appear in `config.js`, `server.js`, and `.env.example` — those are the fallback definitions.)

## Stripe setup

1. Sign in to Stripe and go to **Payment Links**.
2. Create a new product called "Calby Admission Application Fee", price $20 USD, one-time.
3. After creating the link, click **Edit** and set:
   - **After payment**: Redirect customers to your own page.
   - **Redirect URL**: `https://your-domain.com/apply.html?paid=1`
4. Save. Copy the URL (looks like `https://buy.stripe.com/abc123...`) into `config.js` as `stripePaymentLink`.
5. Optionally enable Stripe receipt emails so applicants get an email confirmation of their $20 payment.

## How the visitor flow works

```
index.html  →  Stripe Payment Link  →  apply.html?paid=1  →  Form submit  →  thank-you.html
                                              │
                                              └→ Apps Script writes to Google Sheet
                                                 + emails admissions@calby.edu
```

Visit tracking is independent: every page (except `admin.html`) loads `tracker.js`, which silently posts a beacon to the same Apps Script.

## Updating content

- Headline and hero copy live at the top of `index.html`.
- Curriculum modules are the `<li class="timeline-item">` items in `program.html`.
- FAQ Q&A lives in `faq.html` as `<details>` elements — paste new ones in the same format.
- Site colors and fonts are at the top of `css/styles.css` in the `:root` block.

## Going further

- **Newsletter signups**: add a small form on `index.html` that POSTs `{ type: "newsletter", email }` to the same Apps Script and write a third sheet for it.
- **Real analytics**: drop a Google Analytics 4 snippet in the `<head>` of each page if you want a richer reporting layer alongside the custom dashboard.
- **Translations**: clone the HTML files into `/es/` for Spanish — the partner-college student bodies skew bilingual.
