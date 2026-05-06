/**
 * gtag.js — Google Ads global site tag + conversion helpers
 *
 * SETUP: Replace the two placeholder values below with your real IDs
 * from Google Ads → Tools → Conversions → your conversion action.
 *
 *   CALBY_AW_ID          – Your Google Ads account tag  (format: AW-XXXXXXXXXX)
 *   CALBY_CONV_LABEL     – Your conversion label        (format: XXXXXXXXXXXXXXXXXXX)
 *
 * These are intentionally not hardcoded here so the file can be committed
 * to a public repo without exposing billing-linked IDs.
 * Set them as Railway environment variables and inject via config.js,
 * or replace the placeholders below after creating your conversion action.
 */

(function () {
  // ── Pull IDs from config.js window globals, or fall back to placeholders ──
  var AW_ID     = window.CALBY_AW_ID      || 'AW-REPLACE_ME';
  var CONV_LABEL = window.CALBY_CONV_LABEL || 'REPLACE_CONV_LABEL';

  // ── 1. Load gtag.js script from Google ──
  var script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + AW_ID;
  document.head.appendChild(script);

  // ── 2. Init gtag dataLayer ──
  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', AW_ID);

  // ── 3. Helper: fire a conversion event ──
  window.calbyFireConversion = function (value, currency) {
    gtag('event', 'conversion', {
      send_to: AW_ID + '/' + CONV_LABEL,
      value: value || 20.0,
      currency: currency || 'USD',
      transaction_id: 'calby-' + Date.now()
    });
  };

  // ── 4. Click-conversion: fires when any apply/CTA button is clicked ──
  //    This is the "intent" signal — not a completed payment, but a clear
  //    hand-raise. Use this as your primary optimisation signal at launch
  //    since Stripe payment completions happen off-site.
  document.addEventListener('DOMContentLoaded', function () {
    var CTA_SELECTOR = 'a[href*="apply.html"], .btn-primary, .sticky-cta a';
    document.querySelectorAll(CTA_SELECTOR).forEach(function (el) {
      el.addEventListener('click', function () {
        if (window.calbyFireConversion) {
          window.calbyFireConversion(20.0, 'USD');
        }
      });
    });
  });
})();
