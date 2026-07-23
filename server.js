// =========================================================
// server.js — Express server for Railway
// =========================================================

const express = require("express");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
  if (req.path.endsWith(".html") || req.path === "/") {
    res.setHeader("Cache-Control", "public, max-age=60");
  } else if (/\.(css|js|png|jpg|jpeg|svg|ico|woff2?)$/.test(req.path)) {
    res.setHeader("Cache-Control", "public, max-age=86400");
  }
  next();
});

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

app.get("/healthz", (_req, res) => {
  res.json({ ok: true, env: {
    stripeConfigured: !!process.env.STRIPE_PAYMENT_LINK,
    appsScriptConfigured: !!process.env.APPS_SCRIPT_URL,
    adminConfigured: !!process.env.ADMIN_PASSWORD_HASH,
  }});
});

app.get("/api/admin-data", async (req, res) => {
  const url = process.env.APPS_SCRIPT_URL;
  if (!url) return res.status(500).json({ ok: false, error: "APPS_SCRIPT_URL not set" });
  const days = parseInt(req.query.days || "0", 10) || 0;
  const target = url + (url.indexOf("?") >= 0 ? "&" : "?") + "action=read&days=" + encodeURIComponent(days);
  try {
    const r = await fetch(target, { redirect: "follow" });
    const text = await r.text();
    res.type("application/json").send(text);
  } catch (err) {
    console.error("[admin-data proxy]", err);
    res.status(502).json({ ok: false, error: String(err) });
  }
});

app.get(/^\/(?:[^/]+(?:\.html)?)?$/, (req, res, next) => {
  if (path.extname(req.path) && !req.path.endsWith(".html")) return next();
  const requested = req.path === "/" ? "index.html" : req.path.slice(1);
  const filename = requested.endsWith(".html") ? requested : `${requested}.html`;
  const filePath = path.join(ROOT, filename);
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) return next();

  let html = fs.readFileSync(filePath, "utf8");

  if (filename === "index.html") {
    const fixesLink = '<link rel="stylesheet" href="/css/pat-fixes.css">';
    if (!html.includes("/css/pat-fixes.css")) html = html.replace("</head>", `  ${fixesLink}\n</head>`);

    html = html.replace('<strong>50</strong><span>Eligible States</span>', '<strong>48</strong><span>Eligible States</span>');

    const oldMap = /<section class="map">[\s\S]*?<\/section>/;
    const cityList = `<section class="locations"><div class="wrap center"><h2>Nationwide Partner Network</h2><p>We partner with accredited institutions across the country to provide localized clinical rotations. Regional support is headquartered in Lubbock, TX.</p><div class="city-grid"><span>Seattle</span><span>San Francisco</span><span>Los Angeles</span><span>Denver</span><span>Lubbock, TX</span><span>Dallas</span><span>Chicago</span><span>Atlanta</span><span>New York</span><span>Washington, DC</span><span>Miami</span></div></div></section>`;
    html = html.replace(oldMap, cityList);
  } else {
    const refreshLink = '<link rel="stylesheet" href="/css/site-refresh.css">';
    if (!html.includes("/css/site-refresh.css")) html = html.replace("</head>", `  ${refreshLink}\n</head>`);
  }

  res.type("html");
  res.setHeader("Cache-Control", "public, max-age=60");
  res.send(html);
});

app.use(express.static(ROOT, { index: ["index.html"], extensions: ["html"] }));

app.use((req, res) => {
  const fourOhFour = path.join(ROOT, "404.html");
  if (fs.existsSync(fourOhFour)) {
    let html = fs.readFileSync(fourOhFour, "utf8");
    const refreshLink = '<link rel="stylesheet" href="/css/site-refresh.css">';
    if (!html.includes("/css/site-refresh.css")) html = html.replace("</head>", `  ${refreshLink}\n</head>`);
    res.status(404).type("html").send(html);
  } else res.status(404).send("Not found");
});

app.listen(PORT, () => {
  console.log(`Calby site listening on :${PORT}`);
  if (!process.env.STRIPE_PAYMENT_LINK) console.warn("[warn] STRIPE_PAYMENT_LINK not set");
  if (!process.env.APPS_SCRIPT_URL) console.warn("[warn] APPS_SCRIPT_URL not set");
  if (!process.env.ADMIN_PASSWORD_HASH) console.warn("[warn] ADMIN_PASSWORD_HASH not set");
});