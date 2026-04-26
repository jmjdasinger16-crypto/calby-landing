// =========================================================
// config.js — STATIC FALLBACK ONLY.
//
// On Railway, this file is shadowed by a dynamic route in
// server.js that builds CALBY_CONFIG from environment variables.
// You do not need to edit this file for Railway deployments.
//
// This file is only used if you:
//   - open the HTML files directly with file:// (no server), or
//   - host the project as pure static files (e.g. GitHub Pages),
//     in which case you must edit the values below.
// =========================================================

window.CALBY_CONFIG = {
  stripePaymentLink: "STRIPE_PAYMENT_LINK_HERE",
  appsScriptUrl: "APPS_SCRIPT_WEB_APP_URL",
  adminPasswordHash: "ADMIN_PASSWORD_HASH",
  applicationFee: 20,
};
