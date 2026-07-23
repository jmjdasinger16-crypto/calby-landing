// =========================================================
// server.js — Express server for Railway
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
  if (req.path.endsWith(".html") || req.path === "/") {
    res.setHeader("Cache-Control", "public, max-age=60");
  } else if (/\.(css|js|png|jpg|svg|ico|woff2?)$/.test(req.path)) {
    res.setHeader("Cache-Control", "public, max-age=86400");
  }
  next();
});

// --- dynamic config.js ----------------------------------------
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

// --- health check ---------------------------------------------
app.get("/healthz", (_req, res) => {
  res.json({ ok: true, env: {
    stripeConfigured: !!process.env.STRIPE_PAYMENT_LINK,
    appsScriptConfigured: !!process.env.APPS_SCRIPT_URL,
    adminConfigured: !!process.env.ADMIN_PASSWORD_HASH,
  }});
});

// --- admin data proxy (avoids CORS) ---------------------------
app.get("/api/admin-data", async (req, res) => {
  const url = process.env.APPS_SCRIPT_URL;
  if (!url) {
    return res.status(500).json({ ok: false, error: "APPS_SCRIPT_URL not set" });
  }
  const days = parseInt(req.query.days || "0", 10) || 0;
  const target = url + (url.indexOf("?") >= 0 ? "&" : "?")
    + "action=read&days=" + encodeURIComponent(days);
  try {
    const r = await fetch(target, { redirect: "follow" });
    const text = await r.text();
    res.type("application/json").send(text);
  } catch (err) {
    console.error("[admin-data proxy]", err);
    res.status(502).json({ ok: false, error: String(err) });
  }
});

// --- sitewide HTML styling ------------------------------------
// Serve every top-level HTML page through one small injector so the
// shared visual refresh applies consistently to current and future pages.
app.get(/^\/(?:[^/]+(?:\.html)?)?$/, (req, res, next) => {
  if (path.extname(req.path) && !req.path.endsWith(".html")) return next();

  const requested = req.path === "/" ? "index.html" : req.path.slice(1);
  const filename = requested.endsWith(".html") ? requested : `${requested}.html`;
  const filePath = path.join(ROOT, filename);

  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return next();

  let html = fs.readFileSync(filePath, "utf8");
  const refreshLink = '<link rel="stylesheet" href="/css/site-refresh.css">';
  if (!html.includes("/css/site-refresh.css")) {
    html = html.replace("</head>", `  ${refreshLink}\n</head>`);
  }

  res.type("html");
  res.setHeader("Cache-Control", "public, max-age=60");
  res.send(html);
});

// --- static files ---------------------------------------------
app.use(express.static(ROOT, {
  index: ["index.html"],
  extensions: ["html"],
}));

// --- 404 ------------------------------------------------------
app.use((req, res) => {
  const fourOhFour = path.join(ROOT, "404.html");
  if (fs.existsSync(fourOhFour)) {
    let html = fs.readFileSync(fourOhFour, "utf8");
    const refreshLink = '<link rel="stylesheet" href="/css/site-refresh.css">';
    if (!html.includes("/css/site-refresh.css")) {
      html = html.replace("</head>", `  ${refreshLink}\n</head>`);
    }
    res.status(404).type("html").send(html);
  } else {
    res.status(404).send("Not found");
  }
});

app.listen(PORT, () => {
  console.log(`Calby site listening on :${PORT}`);
  if (!process.env.STRIPE_PAYMENT_LINK)  console.warn("[warn] STRIPE_PAYMENT_LINK not set");
  if (!process.env.APPS_SCRIPT_URL)      console.warn("[warn] APPS_SCRIPT_URL not set");
  if (!process.env.ADMIN_PASSWORD_HASH)  console.warn("[warn] ADMIN_PASSWORD_HASH not set");
});
