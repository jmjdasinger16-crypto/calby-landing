// =========================================================
// acceptance-form.js — submit handler for acceptance-form.html
//
// POSTs to the same Google Apps Script Web App used by form.js
// but with type: "acceptance" so the script can route it to a
// separate "Acceptances" sheet tab and send you a different
// email notification.
//
// ---------- APPS SCRIPT CHANGES NEEDED ----------
// Open your Apps Script project (script.google.com) and add the
// following block inside your doPost(e) function, alongside the
// existing "application" type handler:
//
//   if (payload.type === "acceptance") {
//     var sheet = SpreadsheetApp.getActiveSpreadsheet()
//                   .getSheetByName("Acceptances");
//     if (!sheet) {
//       sheet = SpreadsheetApp.getActiveSpreadsheet().insertSheet("Acceptances");
//       sheet.appendRow([
//         "Timestamp", "Full Name", "Email", "Phone", "Mailing Address",
//         "Institution", "Program", "Start Date",
//         "Payout Method", "Check Payee", "Check Address",
//         "Bank Name", "Account Holder", "Routing", "Account Number", "Account Type",
//         "Ref1 Name", "Ref1 Rel", "Ref1 Phone", "Ref1 Email", "Ref1 Address",
//         "Ref2 Name", "Ref2 Rel", "Ref2 Phone", "Ref2 Email", "Ref2 Address",
//         "Ref3 Name", "Ref3 Rel", "Ref3 Phone", "Ref3 Email", "Ref3 Address",
//         "Ref4 Name", "Ref4 Rel", "Ref4 Phone", "Ref4 Email", "Ref4 Address",
//         "Ref5 Name", "Ref5 Rel", "Ref5 Phone", "Ref5 Email", "Ref5 Address",
//         "Ref6 Name", "Ref6 Rel", "Ref6 Phone", "Ref6 Email", "Ref6 Address",
//         "Ref7 Name", "Ref7 Rel", "Ref7 Phone", "Ref7 Email", "Ref7 Address",
//         "Ref8 Name", "Ref8 Rel", "Ref8 Phone", "Ref8 Email", "Ref8 Address",
//         "Ref9 Name", "Ref9 Rel", "Ref9 Phone", "Ref9 Email", "Ref9 Address",
//         "Ref10 Name", "Ref10 Rel", "Ref10 Phone", "Ref10 Email", "Ref10 Address",
//         "E-Signature", "Sign Date"
//       ]);
//     }
//     var d = payload.data;
//     sheet.appendRow([
//       d.submittedAt, d.firstName + " " + d.lastName, d.email, d.phone, d.mailingAddress,
//       d.institution, d.program, d.startDate,
//       d.payoutMethod, d.checkPayee, d.checkAddress,
//       d.bankName, d.accountHolder, d.routingNumber, d.accountNumber, d.accountType,
//       d.ref1Name, d.ref1Relationship, d.ref1Phone, d.ref1Email, d.ref1Address,
//       d.ref2Name, d.ref2Relationship, d.ref2Phone, d.ref2Email, d.ref2Address,
//       d.ref3Name, d.ref3Relationship, d.ref3Phone, d.ref3Email, d.ref3Address,
//       d.ref4Name, d.ref4Relationship, d.ref4Phone, d.ref4Email, d.ref4Address,
//       d.ref5Name, d.ref5Relationship, d.ref5Phone, d.ref5Email, d.ref5Address,
//       d.ref6Name, d.ref6Relationship, d.ref6Phone, d.ref6Email, d.ref6Address,
//       d.ref7Name, d.ref7Relationship, d.ref7Phone, d.ref7Email, d.ref7Address,
//       d.ref8Name, d.ref8Relationship, d.ref8Phone, d.ref8Email, d.ref8Address,
//       d.ref9Name, d.ref9Relationship, d.ref9Phone, d.ref9Email, d.ref9Address,
//       d.ref10Name, d.ref10Relationship, d.ref10Phone, d.ref10Email, d.ref10Address,
//       d.eSignature, d.signDate
//     ]);
//     MailApp.sendEmail({
//       to: Session.getActiveUser().getEmail(),
//       subject: "\uD83D\uDCCB New Calby Grant Acceptance — " + d.firstName + " " + d.lastName,
//       body: [
//         "A new grant acceptance form has been submitted.",
//         "",
//         "Name:        " + d.firstName + " " + d.lastName,
//         "Email:       " + d.email,
//         "Phone:       " + d.phone,
//         "Institution: " + d.institution,
//         "Program:     " + d.program,
//         "Start Date:  " + d.startDate,
//         "Payout:      " + d.payoutMethod,
//         "",
//         "Signed:      " + d.eSignature,
//         "Sign Date:   " + d.signDate,
//         "",
//         "Submitted:   " + d.submittedAt
//       ].join("\n")
//     });
//     return ContentService.createTextOutput("ok");
//   }
// =========================================================

document.addEventListener("DOMContentLoaded", function () {
  var form = document.getElementById("acceptance-form");
  if (!form) return;

  var btn    = document.getElementById("submit-btn");
  var errBox = document.getElementById("form-error");

  function activePayoutTab() {
    var active = document.querySelector(".payout-tab-btn.active");
    return active ? active.dataset.tab : "check";
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    errBox.style.display = "none";

    if (!form.reportValidity()) return;

    var cfg      = window.CALBY_CONFIG || {};
    var endpoint = cfg.appsScriptUrl;

    if (!endpoint || endpoint === "APPS_SCRIPT_WEB_APP_URL") {
      errBox.textContent = "Form endpoint is not configured. Please email representativecalby@gmail.com and we will capture your acceptance manually.";
      errBox.style.display = "block";
      return;
    }

    btn.disabled    = true;
    btn.textContent = "Submitting\u2026";

    var raw = {};
    new FormData(form).forEach(function (val, key) { raw[key] = val; });

    var tab = activePayoutTab();

    var data = {
      firstName:      raw.firstName      || "",
      lastName:       raw.lastName       || "",
      email:          raw.email          || "",
      phone:          raw.phone          || "",
      mailingAddress: raw.mailingAddress || "",
      institution:    raw.institution    || "",
      program:        raw.program        || "",
      startDate:      raw.startDate      || "",

      payoutMethod:  tab,
      checkPayee:    tab === "check" ? (raw.checkPayee   || "") : "",
      checkAddress:  tab === "check" ? (raw.checkAddress || "") : "",
      bankName:      tab === "bank"  ? (raw.bankName       || "") : "",
      accountHolder: tab === "bank"  ? (raw.accountHolder  || "") : "",
      routingNumber: tab === "bank"  ? (raw.routingNumber  || "") : "",
      accountNumber: tab === "bank"  ? (raw.accountNumber  || "") : "",
      accountType:   tab === "bank"  ? (raw.accountType    || "") : "",

      ref1Name: raw.ref1Name||"", ref1Relationship: raw.ref1Relationship||"", ref1Phone: raw.ref1Phone||"", ref1Email: raw.ref1Email||"", ref1Address: raw.ref1Address||"",
      ref2Name: raw.ref2Name||"", ref2Relationship: raw.ref2Relationship||"", ref2Phone: raw.ref2Phone||"", ref2Email: raw.ref2Email||"", ref2Address: raw.ref2Address||"",
      ref3Name: raw.ref3Name||"", ref3Relationship: raw.ref3Relationship||"", ref3Phone: raw.ref3Phone||"", ref3Email: raw.ref3Email||"", ref3Address: raw.ref3Address||"",
      ref4Name: raw.ref4Name||"", ref4Relationship: raw.ref4Relationship||"", ref4Phone: raw.ref4Phone||"", ref4Email: raw.ref4Email||"", ref4Address: raw.ref4Address||"",
      ref5Name: raw.ref5Name||"", ref5Relationship: raw.ref5Relationship||"", ref5Phone: raw.ref5Phone||"", ref5Email: raw.ref5Email||"", ref5Address: raw.ref5Address||"",
      ref6Name: raw.ref6Name||"", ref6Relationship: raw.ref6Relationship||"", ref6Phone: raw.ref6Phone||"", ref6Email: raw.ref6Email||"", ref6Address: raw.ref6Address||"",
      ref7Name: raw.ref7Name||"", ref7Relationship: raw.ref7Relationship||"", ref7Phone: raw.ref7Phone||"", ref7Email: raw.ref7Email||"", ref7Address: raw.ref7Address||"",
      ref8Name: raw.ref8Name||"", ref8Relationship: raw.ref8Relationship||"", ref8Phone: raw.ref8Phone||"", ref8Email: raw.ref8Email||"", ref8Address: raw.ref8Address||"",
      ref9Name: raw.ref9Name||"", ref9Relationship: raw.ref9Relationship||"", ref9Phone: raw.ref9Phone||"", ref9Email: raw.ref9Email||"", ref9Address: raw.ref9Address||"",
      ref10Name: raw.ref10Name||"", ref10Relationship: raw.ref10Relationship||"", ref10Phone: raw.ref10Phone||"", ref10Email: raw.ref10Email||"", ref10Address: raw.ref10Address||"",

      eSignature:     raw.eSignature  || "",
      signDate:       raw.signDate    || "",
      certify:        !!form.certify.checked,
      termsAgree:     !!form.termsAgree.checked,
      contactConsent: !!form.contactConsent.checked,
      submittedAt:    new Date().toISOString()
    };

    var body = new URLSearchParams();
    body.append("payload", JSON.stringify({ type: "acceptance", data: data }));

    fetch(endpoint, { method: "POST", body: body })
      .then(function () {
        location.href = "acceptance-thank-you.html";
      })
      .catch(function (err) {
        console.error(err);
        errBox.textContent = "We couldn\u2019t submit your form. Please check your connection and try again, or email representativecalby@gmail.com.";
        errBox.style.display = "block";
        btn.disabled    = false;
        btn.textContent = "Submit Acceptance Form";
      });
  });
});
