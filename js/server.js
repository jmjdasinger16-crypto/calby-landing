// =========================================================
// server.js — minimal Express server for Railway
//
// What it does:
//   1. Generates /config.js dynamically from env vars so secrets
//      (Stripe link, Apps Script URL, admin password hash) live in
//      Railway's environment, NOT in git.
//   2. Serves every other file in this folder as static.
//   3. Sends a small set of security headers.
//   4. Falls back to 404.html for unknown paths.
//
// You don't need to touch this file in normal operation. Set the
// env vars in Railway and you're done.
// =========================================================

const express = require("express");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;

// --- security + cache headers ---------------------------------
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
  // light caching: HTML revalidates often, CSS/JS cached longer
  if (req.path.endsWith(".html") || req.path === "/") {
    res.setHeader("Cache-Control", "public, max-age=60");
  } else if (/\.(css|js|png|jpg|svg|ico|woff2?)$/.test(req.path)) {
    res.setHeader("Cache-Control", "public, max-age=86400");
  }
  next();
});

// --- dynamic config.js (must come before express.static) ------
app.get("/config.js", (_req, res) => {
  const cfg = {
    stripePaymentLink: process.env.STRIPE_PAYMENT_LINK || "STRIPE_PAYMENT_LINK_HERE",
    appsScriptUrl: process.env.APPS_SCRIPT_URL || "APPS_SCRIPT_WEB_APP_URL",
    adminPasswordHash: (process.env.ADMIN_PASSWORD_HASH || "ADMIN_PASSWORD_HASH").toLowerCase(),
    applicationFee: Number(process.env.APPLICATION_FEE || 20),
  };
  res.type("application/javascript");
  res.setHeader("Cache-Control", "no-store");
  res.send(`window.CALBY_CONFIG = ${JSON.stringify(cfg, null, 2)};`);
});

// --- health check (Railway likes one) -------------------------
app.get("/healthz", (_req, res) => {
  res.json({ ok: true, env: {
    stripeConfigured: !!process.env.STRIPE_PAYMENT_LINK,
    appsScriptConfigured: !!process.env.APPS_SCRIPT_URL,
    adminConfigured: !!process.env.ADMIN_PASSWORD_HASH,
  }});
});

// --- static files ---------------------------------------------
// `index: ["index.html"]` makes / serve index.html.
// `extensions: ["html"]` lets /apply resolve to apply.html.
app.use(express.static(ROOT, {
  index: ["index.html"],
  extensions: ["html"],
  setHeaders: (res, filePath) => {
    if (filePath.endsWith("config.js")) {
      // belt-and-suspenders: never serve the static config.js file
      // (the dynamic route above takes precedence anyway)
      res.setHeader("Cache-Control", "no-store");
    }
  }
}));

// --- 404 ------------------------------------------------------
app.use((req, res) => {
  const fourOhFour = path.join(ROOT, "404.html");
  if (fs.existsSync(fourOhFour)) {
    res.status(404).sendFile(fourOhFour);
  } else {
    res.status(404).send("Not found");
  }
});

// --------------------------------------------------------------
// (Optional) Stripe webhook example — uncomment + wire up if you
// want server-verified payments later instead of the ?paid=1 trick.
//
// const stripeSig = require("crypto");
// app.post("/api/stripe-webhook", express.raw({ type: "application/json" }), (req, res) => {
//   // verify req.headers['stripe-signature'] using process.env.STRIPE_WEBHOOK_SECRET
//   // on checkout.session.completed, write to a 'PaidSessions' sheet via Apps Script.
//   res.json({ received: true });
// });
// --------------------------------------------------------------

app.listen(PORT, () => {
  console.log(`Calby site listening on :${PORT}`);
  if (!process.env.STRIPE_PAYMENT_LINK)  console.warn("[warn] STRIPE_PAYMENT_LINK not set");
  if (!process.env.APPS_SCRIPT_URL)      console.warn("[warn] APPS_SCRIPT_URL not set");
  if (!process.env.ADMIN_PASSWORD_HASH)  console.warn("[warn] ADMIN_PASSWORD_HASH not set");
});
