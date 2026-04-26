// =========================================================
// form.js — application form logic for apply.html
//
// 1. Gates the form behind ?paid=1 (Stripe redirect param).
// 2. On submit, POSTs to the Apps Script Web App as a form-encoded
//    payload (avoids CORS preflight). The Apps Script writes a row
//    to the "Applications" sheet and emails you a copy.
// 3. Redirects to thank-you.html on success.
// =========================================================

document.addEventListener("DOMContentLoaded", function () {
  var lock = document.getElementById("lock");
  var form = document.getElementById("apply-form");
  if (!lock || !form) return;

  // ---- payment gate ----
  var url = new URL(location.href);
  var paid = url.searchParams.get("paid") === "1";
  // (Optional) a Stripe Payment Link will also append `session_id` if Checkout
  // is configured to do so. We accept either.
  var stripeSession = url.searchParams.get("session_id");

  if (paid || stripeSession) {
    form.style.display = "block";
    document.getElementById("paid").value = stripeSession || "1";
  } else {
    lock.style.display = "block";
    return;
  }

  // ---- prefill hidden tracking fields ----
  document.getElementById("visitorId").value = window.calbyVisitorId || "";
  document.getElementById("sessionId").value = window.calbySessionId || "";
  document.getElementById("referrer").value = document.referrer || "";

  // ---- submit handler ----
  var btn = document.getElementById("submit-btn");
  var errBox = document.getElementById("form-error");

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    errBox.style.display = "none";

    if (!form.reportValidity()) return;

    var cfg = window.CALBY_CONFIG || {};
    var endpoint = cfg.appsScriptUrl;
    if (!endpoint || endpoint === "APPS_SCRIPT_WEB_APP_URL") {
      errBox.textContent = "Form endpoint is not configured. Email admissions@calby.edu and we'll capture your application manually.";
      errBox.style.display = "block";
      return;
    }

    btn.disabled = true;
    btn.textContent = "Submitting…";

    // Collect fields (FormData → plain object → JSON-encoded string)
    var data = {};
    new FormData(form).forEach(function (val, key) { data[key] = val; });
    data.acknowledge = !!form.acknowledge.checked;
    data.contactConsent = !!form.contactConsent.checked;
    data.submittedAt = new Date().toISOString();

    var body = new URLSearchParams();
    body.append("payload", JSON.stringify({
      type: "application",
      data: data,
    }));

    fetch(endpoint, {
      method: "POST",
      body: body,
      // No Content-Type header → URLSearchParams default is fine and
      // doesn't trigger a CORS preflight.
    }).then(function (r) {
      // Apps Script returns text/plain; we don't really need to parse it.
      if (window.calbyTrack) window.calbyTrack("application-submitted", { track: data.track, location: data.location });
      location.href = "thank-you.html";
    }).catch(function (err) {
      console.error(err);
      errBox.textContent = "We couldn't submit your application. Please check your connection and try again, or email admissions@calby.edu.";
      errBox.style.display = "block";
      btn.disabled = false;
      btn.textContent = "Submit application";
    });
  });
});
