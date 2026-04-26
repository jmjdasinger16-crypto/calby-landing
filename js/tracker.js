// =========================================================
// tracker.js — site-wide visit tracking
// Loaded on every page (including admin) but the admin page
// passes ?admin=1 to the page url and we skip those visits.
//
// Sends a beacon to the Apps Script endpoint with:
//   - page path
//   - page title
//   - referrer
//   - utm parameters (if present)
//   - a stable per-visitor anonymous id stored in localStorage
//   - timestamp (server adds its own, this is a hint)
//
// Also exports window.calbyTrack(eventName, props) for click /
// form-submit tracking from other scripts.
// =========================================================

(function () {
  if (!window.CALBY_CONFIG) {
    console.warn("[tracker] CALBY_CONFIG missing — make sure config.js is loaded first.");
    return;
  }
  var endpoint = window.CALBY_CONFIG.appsScriptUrl;
  if (!endpoint || endpoint === "APPS_SCRIPT_WEB_APP_URL") {
    console.warn("[tracker] appsScriptUrl is a placeholder — visits will not be logged.");
    return;
  }

  // skip tracking on the admin page itself
  if (location.pathname.endsWith("/admin.html") || location.pathname === "/admin") {
    return;
  }

  // anonymous, persistent visitor id (random uuid v4-ish)
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      var r = (Math.random() * 16) | 0;
      var v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  var STORAGE_KEY = "calby_visitor_id";
  var SESSION_KEY = "calby_session_id";

  var visitorId;
  try {
    visitorId = localStorage.getItem(STORAGE_KEY);
    if (!visitorId) {
      visitorId = uuid();
      localStorage.setItem(STORAGE_KEY, visitorId);
    }
  } catch (_) {
    visitorId = uuid(); // private mode etc.
  }

  var sessionId;
  try {
    sessionId = sessionStorage.getItem(SESSION_KEY);
    if (!sessionId) {
      sessionId = uuid();
      sessionStorage.setItem(SESSION_KEY, sessionId);
    }
  } catch (_) {
    sessionId = uuid();
  }

  function utmParams() {
    var p = new URLSearchParams(location.search);
    var out = {};
    ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"].forEach(function (k) {
      if (p.has(k)) out[k] = p.get(k);
    });
    return out;
  }

  function send(payload) {
    payload.visitorId = visitorId;
    payload.sessionId = sessionId;
    payload.userAgent = navigator.userAgent;
    payload.language = navigator.language;
    payload.screen = window.innerWidth + "x" + window.innerHeight;
    payload.timestamp = new Date().toISOString();

    // Use a form-encoded body to avoid CORS preflight (Apps Script-friendly).
    var body = new URLSearchParams();
    body.append("payload", JSON.stringify(payload));

    // Prefer sendBeacon so navigation away doesn't kill the request.
    if (navigator.sendBeacon) {
      var blob = new Blob([body.toString()], { type: "application/x-www-form-urlencoded" });
      navigator.sendBeacon(endpoint, blob);
    } else {
      fetch(endpoint, {
        method: "POST",
        body: body,
        // no custom headers, keeps the request simple to avoid preflight
        keepalive: true,
      }).catch(function () { /* swallow */ });
    }
  }

  // --- pageview ---
  send({
    type: "pageview",
    path: location.pathname,
    search: location.search,
    title: document.title,
    referrer: document.referrer || "",
    utm: utmParams(),
  });

  // --- click events on tracked elements (data-track="event-name") ---
  document.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest("[data-track]");
    if (!el) return;
    send({
      type: "event",
      name: el.getAttribute("data-track"),
      path: location.pathname,
      label: (el.textContent || "").trim().slice(0, 80),
      href: el.getAttribute("href") || "",
    });
  }, { capture: true });

  // expose a manual API for forms etc.
  window.calbyTrack = function (name, props) {
    send({
      type: "event",
      name: name,
      path: location.pathname,
      props: props || {},
    });
  };

  // also expose visitor id so apply.html can attach it to the application
  window.calbyVisitorId = visitorId;
  window.calbySessionId = sessionId;
})();
