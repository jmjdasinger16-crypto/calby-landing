/**
 * Calby — Apps Script backend
 *
 * Single Web App handling three jobs:
 *   1. POST: receive visit/event tracking pings from tracker.js
 *   2. POST: receive application form submissions from form.js
 *   3. GET:  return JSON summary for the admin dashboard
 *
 * Storage: a single Google Sheet bound to this script with two tabs:
 *   - "Visits"        (header row created automatically)
 *   - "Applications"  (header row created automatically)
 *
 * Setup steps live in INSTRUCTIONS.md next to this file.
 */

// ----- CONFIG -----
// Set the email that should receive a copy of every application.
// You can leave this blank to skip email notifications.
var NOTIFY_EMAIL = "admissions@calby.edu";

// Set this to "true" once you're confident the script is working,
// to require a shared secret on GET requests for the admin dashboard.
// If true, the admin's config.js URL needs to include &key=<ADMIN_KEY>.
// (For now we leave it off; the dashboard is gated client-side.)
var REQUIRE_ADMIN_KEY = false;
var ADMIN_KEY = "change-me";

// ----- ENTRY POINTS -----

function doPost(e) {
  try {
    var raw = (e && e.parameter && e.parameter.payload) || (e && e.postData && e.postData.contents) || "";
    var payload = typeof raw === "string" ? JSON.parse(raw) : raw;

    if (!payload || !payload.type) {
      return jsonOut({ ok: false, error: "Missing type" });
    }

    if (payload.type === "application") {
      writeApplication(payload.data || {});
      return jsonOut({ ok: true, kind: "application" });
    }

    // Treat everything else (pageview, event) as a visit
    writeVisit(payload);
    return jsonOut({ ok: true, kind: payload.type });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function doGet(e) {
  var params = (e && e.parameter) || {};
  if (REQUIRE_ADMIN_KEY && params.key !== ADMIN_KEY) {
    return jsonOut({ ok: false, error: "Unauthorized" });
  }
  if (params.action !== "read") {
    return jsonOut({ ok: true, message: "Calby Apps Script is alive." });
  }
  var days = parseInt(params.days || "0", 10);
  return jsonOut(readSummary(days));
}

// ----- WRITES -----

function writeVisit(p) {
  var sheet = getOrCreateSheet_("Visits", [
    "timestamp", "type", "name", "path", "title", "referrer", "search",
    "utm_source", "utm_medium", "utm_campaign",
    "visitorId", "sessionId", "userAgent", "language", "screen",
    "label", "href"
  ]);
  var utm = p.utm || {};
  sheet.appendRow([
    new Date(),
    p.type || "",
    p.name || "",
    p.path || "",
    p.title || "",
    p.referrer || "",
    p.search || "",
    utm.utm_source || "",
    utm.utm_medium || "",
    utm.utm_campaign || "",
    p.visitorId || "",
    p.sessionId || "",
    p.userAgent || "",
    p.language || "",
    p.screen || "",
    p.label || "",
    p.href || ""
  ]);
}

function writeApplication(d) {
  var sheet = getOrCreateSheet_("Applications", [
    "submittedAt", "firstName", "lastName", "email", "phone", "dob",
    "address", "zip", "track", "location", "education", "employment",
    "motivation", "support", "referral", "acknowledge", "contactConsent",
    "visitorId", "sessionId", "referrer", "stripeSession"
  ]);
  sheet.appendRow([
    new Date(),
    d.firstName || "",
    d.lastName || "",
    d.email || "",
    d.phone || "",
    d.dob || "",
    d.address || "",
    d.zip || "",
    d.track || "",
    d.location || "",
    d.education || "",
    d.employment || "",
    d.motivation || "",
    d.support || "",
    d.referral || "",
    !!d.acknowledge,
    !!d.contactConsent,
    d.visitorId || "",
    d.sessionId || "",
    d.referrer || "",
    d.paid || ""
  ]);

  // Email notification
  if (NOTIFY_EMAIL) {
    var subject = "New Calby application — " + (d.firstName || "") + " " + (d.lastName || "");
    var lines = [
      "A new application has been submitted on calby.edu.",
      "",
      "Name: " + (d.firstName || "") + " " + (d.lastName || ""),
      "Email: " + (d.email || ""),
      "Phone: " + (d.phone || ""),
      "DOB: " + (d.dob || ""),
      "Address: " + (d.address || ""),
      "ZIP: " + (d.zip || ""),
      "",
      "Track: " + (d.track || ""),
      "Location: " + (d.location || ""),
      "Education: " + (d.education || ""),
      "Employment: " + (d.employment || ""),
      "Referral: " + (d.referral || ""),
      "",
      "Why nursing:",
      d.motivation || "",
      "",
      "Support needed:",
      d.support || "",
      "",
      "Acknowledged terms: " + (!!d.acknowledge),
      "Contact consent: " + (!!d.contactConsent),
      "",
      "Visitor ID: " + (d.visitorId || ""),
      "Stripe session: " + (d.paid || "")
    ];
    try {
      MailApp.sendEmail(NOTIFY_EMAIL, subject, lines.join("\n"));
    } catch (err) {
      // MailApp may have a daily quota; log and continue.
      Logger.log("Email failed: " + err);
    }
  }
}

// ----- READS -----

function readSummary(days) {
  var visits = readSheet_("Visits");
  var apps = readSheet_("Applications");

  var cutoff = days > 0 ? new Date(Date.now() - days * 24 * 60 * 60 * 1000) : null;

  function within(row) {
    if (!cutoff) return true;
    var t = new Date(row.timestamp || row.submittedAt);
    return !isNaN(t.getTime()) && t >= cutoff;
  }

  var v = visits.filter(within).map(function (r) {
    return {
      timestamp: toIso(r.timestamp),
      type: r.type,
      name: r.name,
      path: r.path,
      title: r.title,
      referrer: r.referrer,
      utm: { utm_source: r.utm_source, utm_medium: r.utm_medium, utm_campaign: r.utm_campaign },
      visitorId: r.visitorId,
      sessionId: r.sessionId,
      label: r.label,
      href: r.href
    };
  });

  var a = apps.filter(within).map(function (r) {
    return {
      submittedAt: toIso(r.submittedAt),
      firstName: r.firstName,
      lastName: r.lastName,
      email: r.email,
      phone: r.phone,
      track: r.track,
      location: r.location,
      zip: r.zip,
      education: r.education,
      employment: r.employment,
      referral: r.referral
    };
  });

  return { ok: true, visits: v, applications: a };
}

// ----- HELPERS -----

function getOrCreateSheet_(name, headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var s = ss.getSheetByName(name);
  if (!s) {
    s = ss.insertSheet(name);
    s.appendRow(headers);
    s.setFrozenRows(1);
  } else if (s.getLastRow() === 0) {
    s.appendRow(headers);
    s.setFrozenRows(1);
  }
  return s;
}

function readSheet_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var s = ss.getSheetByName(name);
  if (!s || s.getLastRow() < 2) return [];
  var values = s.getDataRange().getValues();
  var headers = values.shift();
  return values.map(function (row) {
    var obj = {};
    headers.forEach(function (h, i) { obj[h] = row[i]; });
    return obj;
  });
}

function toIso(v) {
  if (!v) return "";
  if (v instanceof Date) return v.toISOString();
  var d = new Date(v);
  return isNaN(d.getTime()) ? String(v) : d.toISOString();
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
