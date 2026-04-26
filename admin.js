// =========================================================
// admin.js — admin dashboard logic
//
// Auth: client-side SHA-256 password gate. This is a deterrent,
// not a security boundary. The dashboard reads data from the
// Apps Script Web App, which itself is a public webhook. Don't
// put PII you wouldn't already trust to a Google Sheet here.
//
// Data: GET ?action=read&type=summary|applications|visits to the
// Apps Script endpoint. The script returns JSON.
// =========================================================

(function () {
  var SESSION_KEY = "calby_admin_session";

  // ---- elements ----
  var loginGate = document.getElementById("login-gate");
  var dashboard = document.getElementById("dashboard");
  var pwInput = document.getElementById("pw");
  var loginBtn = document.getElementById("login-btn");
  var loginErr = document.getElementById("login-error");
  var refresh = document.getElementById("refresh");
  var logoutBtn = document.getElementById("logout");
  var rangeSel = document.getElementById("range");

  // ---- helpers ----
  function sha256(text) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)).then(function (buf) {
      var bytes = new Uint8Array(buf);
      var hex = "";
      for (var i = 0; i < bytes.length; i++) {
        hex += bytes[i].toString(16).padStart(2, "0");
      }
      return hex;
    });
  }

  function showDashboard() {
    loginGate.style.display = "none";
    dashboard.style.display = "block";
    loadData();
  }

  function showLogin() {
    loginGate.style.display = "block";
    dashboard.style.display = "none";
  }

  // ---- auth flow ----
  if (sessionStorage.getItem(SESSION_KEY) === "1") {
    showDashboard();
  } else {
    showLogin();
  }

  loginBtn.addEventListener("click", function () {
    var cfg = window.CALBY_CONFIG || {};
    var expected = (cfg.adminPasswordHash || "").toLowerCase();
    if (!expected || expected === "admin_password_hash") {
      loginErr.textContent = "Admin password is not configured. Set adminPasswordHash in config.js.";
      loginErr.style.display = "block";
      return;
    }
    sha256(pwInput.value || "").then(function (hash) {
      if (hash === expected) {
        sessionStorage.setItem(SESSION_KEY, "1");
        showDashboard();
      } else {
        loginErr.style.display = "block";
      }
    });
  });
  pwInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") loginBtn.click();
  });
  logoutBtn.addEventListener("click", function () {
    sessionStorage.removeItem(SESSION_KEY);
    location.reload();
  });
  refresh.addEventListener("click", loadData);
  rangeSel.addEventListener("change", loadData);

  // ---- data load ----
  function loadData() {
    var cfg = window.CALBY_CONFIG || {};
    var endpoint = cfg.appsScriptUrl;
    if (!endpoint || endpoint === "APPS_SCRIPT_WEB_APP_URL") {
      alert("appsScriptUrl is not configured. Set it in config.js.");
      return;
    }
    var days = rangeSel.value;
    var url = endpoint + (endpoint.indexOf("?") >= 0 ? "&" : "?")
      + "action=read&days=" + encodeURIComponent(days);

    setText("kpi-visits", "…");
    setText("kpi-uniques", "…");
    setText("kpi-apps", "…");
    setText("kpi-conv", "…");

    fetch(url, { method: "GET", credentials: "omit" })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        render(data);
      })
      .catch(function (err) {
        console.error(err);
        alert("Couldn't load data from Apps Script. Check the URL and that the script is deployed as 'Anyone'.");
      });
  }

  function setText(id, t) {
    var el = document.getElementById(id);
    if (el) el.textContent = t;
  }

  // ---- render ----
  function render(data) {
    var visits = data.visits || [];
    var apps = data.applications || [];

    // KPIs
    var pageviews = visits.filter(function (v) { return v.type === "pageview"; });
    var uniques = new Set(pageviews.map(function (v) { return v.visitorId; }));
    setText("kpi-visits", pageviews.length.toLocaleString());
    setText("kpi-uniques", uniques.size.toLocaleString());
    setText("kpi-apps", apps.length.toLocaleString());
    var conv = pageviews.length ? (apps.length / uniques.size * 100).toFixed(1) + "%" : "—";
    setText("kpi-conv", conv);

    // Top pages
    var pageCounts = countBy(pageviews, function (v) { return v.path || "/"; });
    fillTable("pages-table", topN(pageCounts, 10), pageviews.length, function (k) { return k; });
    setText("pages-meta", pageviews.length.toLocaleString() + " total page views");

    // Top events
    var events = visits.filter(function (v) { return v.type === "event"; });
    var evCounts = countBy(events, function (v) { return v.name || "(unknown)"; });
    fillTable("events-table", topN(evCounts, 10), events.length, function (k) { return k; });

    // Top referrers
    var refs = pageviews.map(function (v) {
      var r = (v.referrer || "").trim();
      if (!r) return "(direct)";
      try { return new URL(r).hostname; } catch (_) { return r; }
    });
    var refCounts = {};
    refs.forEach(function (h) { refCounts[h] = (refCounts[h] || 0) + 1; });
    fillTable("ref-table", topN(refCounts, 10), pageviews.length, function (k) { return k; });

    // Applications
    var appsBody = document.querySelector("#apps-table tbody");
    appsBody.innerHTML = "";
    apps.slice().reverse().forEach(function (a) {
      var tr = document.createElement("tr");
      tr.innerHTML =
        "<td>" + escapeHtml(fmtDate(a.submittedAt)) + "</td>" +
        "<td>" + escapeHtml((a.firstName || "") + " " + (a.lastName || "")) + "</td>" +
        "<td><a href='mailto:" + escapeHtml(a.email || "") + "'>" + escapeHtml(a.email || "") + "</a></td>" +
        "<td>" + escapeHtml(a.phone || "") + "</td>" +
        "<td><span class='tag'>" + escapeHtml(a.track || "") + "</span></td>" +
        "<td>" + escapeHtml(a.location || "") + "</td>" +
        "<td>" + escapeHtml(a.zip || "") + "</td>";
      appsBody.appendChild(tr);
    });
    setText("apps-meta", apps.length + " application" + (apps.length === 1 ? "" : "s"));

    // Recent visits
    var visitsBody = document.querySelector("#visits-table tbody");
    visitsBody.innerHTML = "";
    visits.slice(-50).reverse().forEach(function (v) {
      var tr = document.createElement("tr");
      var what = v.type === "event" ? (v.name || "") : (v.path || "");
      tr.innerHTML =
        "<td>" + escapeHtml(fmtDate(v.timestamp)) + "</td>" +
        "<td><span class='tag'>" + escapeHtml(v.type || "") + "</span></td>" +
        "<td>" + escapeHtml(what) + "</td>" +
        "<td><span class='muted'>" + escapeHtml((v.visitorId || "").slice(0, 8)) + "</span></td>" +
        "<td>" + escapeHtml(shortRef(v.referrer)) + "</td>" +
        "<td>" + escapeHtml(((v.utm && v.utm.utm_source) || "")) + "</td>";
      visitsBody.appendChild(tr);
    });
  }

  function countBy(arr, fn) {
    var out = {};
    arr.forEach(function (x) { var k = fn(x); out[k] = (out[k] || 0) + 1; });
    return out;
  }
  function topN(map, n) {
    return Object.keys(map).map(function (k) {
      return [k, map[k]];
    }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, n);
  }
  function fillTable(id, rows, total, label) {
    var body = document.querySelector("#" + id + " tbody");
    body.innerHTML = "";
    rows.forEach(function (r) {
      var pct = total ? (r[1] / total * 100) : 0;
      var tr = document.createElement("tr");
      tr.innerHTML =
        "<td>" + escapeHtml(label(r[0])) + "</td>" +
        "<td>" + r[1].toLocaleString() + "</td>" +
        "<td><span class='bar' style='width:" + Math.max(2, pct).toFixed(1) + "%;'></span> " + pct.toFixed(1) + "%</td>";
      body.appendChild(tr);
    });
    if (!rows.length) {
      body.innerHTML = "<tr><td colspan='3' class='muted' style='text-align:center; padding:20px;'>No data yet.</td></tr>";
    }
  }

  function fmtDate(s) {
    if (!s) return "";
    var d = new Date(s);
    if (isNaN(d.getTime())) return s;
    return d.toLocaleString();
  }
  function shortRef(r) {
    if (!r) return "(direct)";
    try { return new URL(r).hostname; } catch (_) { return r; }
  }
  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
})();
