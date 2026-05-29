// =============================================================
// Calby — Google Apps Script Backend  (code.gs)
// =============================================================
// Handles two submission types posted from the Calby website:
//
//   type: "application"  → written to the "Applications" sheet
//   type: "acceptance"   → written to the "Acceptances" sheet
//
// HOW TO DEPLOY
// -------------
// 1. Open script.google.com and paste this file into the editor.
// 2. Click Deploy → New deployment → Web app.
// 3. Set "Execute as" = Me, "Who has access" = Anyone.
// 4. Copy the Web App URL and paste it into config.js on your site:
//      window.CALBY_CONFIG = { appsScriptUrl: "PASTE_URL_HERE" };
// 5. Re-deploy (new version) any time you edit this file.
// =============================================================

var NOTIFICATION_EMAIL = "representativecalby@gmail.com";

// -------------------------------------------------------------
// doPost — entry point for all form submissions
// -------------------------------------------------------------
function doPost(e) {
  try {
    var raw     = e.parameter.payload || e.postData.contents;
    var parsed  = JSON.parse(raw);
    var type    = parsed.type;
    var data    = parsed.data;

    if (type === "application") {
      handleApplication(data);
    } else if (type === "acceptance") {
      handleAcceptance(data);
    } else {
      throw new Error("Unknown submission type: " + type);
    }

    return ContentService
      .createTextOutput(JSON.stringify({ result: "ok" }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    Logger.log("doPost error: " + err.message);
    return ContentService
      .createTextOutput(JSON.stringify({ result: "error", message: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// =============================================================
// APPLICATION handler
// =============================================================
function handleApplication(d) {
  var ss    = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Applications");

  if (!sheet) {
    sheet = ss.insertSheet("Applications");
    sheet.appendRow([
      "Timestamp", "First Name", "Last Name", "Email", "Phone",
      "City", "State", "ZIP", "Program Interest",
      "Currently Employed", "Employer", "Education Level",
      "How Did You Hear", "Message", "Consent"
    ]);
    sheet.setFrozenRows(1);
    formatHeader(sheet);
  }

  sheet.appendRow([
    d.submittedAt        || new Date().toISOString(),
    d.firstName          || "",
    d.lastName           || "",
    d.email              || "",
    d.phone              || "",
    d.city               || "",
    d.state              || "",
    d.zip                || "",
    d.programInterest    || "",
    d.currentlyEmployed  || "",
    d.employer           || "",
    d.educationLevel     || "",
    d.howDidYouHear      || "",
    d.message            || "",
    d.consent            ? "Yes" : "No"
  ]);

  MailApp.sendEmail({
    to:      NOTIFICATION_EMAIL,
    subject: "📋 New Calby Application — " + d.firstName + " " + d.lastName,
    body: [
      "A new grant application has been submitted.",
      "",
      "Name:      " + d.firstName + " " + d.lastName,
      "Email:     " + d.email,
      "Phone:     " + d.phone,
      "Location:  " + [d.city, d.state, d.zip].filter(Boolean).join(", "),
      "Program:   " + d.programInterest,
      "Heard via: " + d.howDidYouHear,
      "",
      "Submitted: " + (d.submittedAt || "")
    ].join("\n")
  });
}

// =============================================================
// ACCEPTANCE handler
// =============================================================
function handleAcceptance(d) {
  var ss    = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Acceptances");

  if (!sheet) {
    sheet = ss.insertSheet("Acceptances");
    sheet.appendRow([
      // ── Applicant ──────────────────────────────────────────
      "Timestamp", "First Name", "Last Name", "Email", "Phone",
      "Mailing Address", "Institution", "Program", "Start Date",
      // ── Payout ─────────────────────────────────────────────
      "Payout Method",
      "Check Payee", "Check Address",
      "Bank Name", "Account Holder", "Routing Number", "Account Number", "Account Type",
      // ── References (Name / Relationship / Phone / Email / Address) ──
      "Ref 1 Name",  "Ref 1 Relationship",  "Ref 1 Phone",  "Ref 1 Email",  "Ref 1 Address",
      "Ref 2 Name",  "Ref 2 Relationship",  "Ref 2 Phone",  "Ref 2 Email",  "Ref 2 Address",
      "Ref 3 Name",  "Ref 3 Relationship",  "Ref 3 Phone",  "Ref 3 Email",  "Ref 3 Address",
      "Ref 4 Name",  "Ref 4 Relationship",  "Ref 4 Phone",  "Ref 4 Email",  "Ref 4 Address",
      "Ref 5 Name",  "Ref 5 Relationship",  "Ref 5 Phone",  "Ref 5 Email",  "Ref 5 Address",
      "Ref 6 Name",  "Ref 6 Relationship",  "Ref 6 Phone",  "Ref 6 Email",  "Ref 6 Address",
      "Ref 7 Name",  "Ref 7 Relationship",  "Ref 7 Phone",  "Ref 7 Email",  "Ref 7 Address",
      "Ref 8 Name",  "Ref 8 Relationship",  "Ref 8 Phone",  "Ref 8 Email",  "Ref 8 Address",
      "Ref 9 Name",  "Ref 9 Relationship",  "Ref 9 Phone",  "Ref 9 Email",  "Ref 9 Address",
      "Ref 10 Name", "Ref 10 Relationship", "Ref 10 Phone", "Ref 10 Email", "Ref 10 Address",
      // ── Signature ──────────────────────────────────────────
      "E-Signature", "Sign Date",
      "Certified", "Terms Agreed", "Contact Consent"
    ]);
    sheet.setFrozenRows(1);
    formatHeader(sheet);
  }

  sheet.appendRow([
    // Applicant
    d.submittedAt        || new Date().toISOString(),
    d.firstName          || "",
    d.lastName           || "",
    d.email              || "",
    d.phone              || "",
    d.mailingAddress     || "",
    d.institution        || "",
    d.program            || "",
    d.startDate          || "",
    // Payout
    d.payoutMethod       || "",
    d.checkPayee         || "",
    d.checkAddress       || "",
    d.bankName           || "",
    d.accountHolder      || "",
    d.routingNumber      || "",
    d.accountNumber      || "",
    d.accountType        || "",
    // References
    d.ref1Name  || "", d.ref1Relationship  || "", d.ref1Phone  || "", d.ref1Email  || "", d.ref1Address  || "",
    d.ref2Name  || "", d.ref2Relationship  || "", d.ref2Phone  || "", d.ref2Email  || "", d.ref2Address  || "",
    d.ref3Name  || "", d.ref3Relationship  || "", d.ref3Phone  || "", d.ref3Email  || "", d.ref3Address  || "",
    d.ref4Name  || "", d.ref4Relationship  || "", d.ref4Phone  || "", d.ref4Email  || "", d.ref4Address  || "",
    d.ref5Name  || "", d.ref5Relationship  || "", d.ref5Phone  || "", d.ref5Email  || "", d.ref5Address  || "",
    d.ref6Name  || "", d.ref6Relationship  || "", d.ref6Phone  || "", d.ref6Email  || "", d.ref6Address  || "",
    d.ref7Name  || "", d.ref7Relationship  || "", d.ref7Phone  || "", d.ref7Email  || "", d.ref7Address  || "",
    d.ref8Name  || "", d.ref8Relationship  || "", d.ref8Phone  || "", d.ref8Email  || "", d.ref8Address  || "",
    d.ref9Name  || "", d.ref9Relationship  || "", d.ref9Phone  || "", d.ref9Email  || "", d.ref9Address  || "",
    d.ref10Name || "", d.ref10Relationship || "", d.ref10Phone || "", d.ref10Email || "", d.ref10Address || "",
    // Signature & consent
    d.eSignature     || "",
    d.signDate       || "",
    d.certify        ? "Yes" : "No",
    d.termsAgree     ? "Yes" : "No",
    d.contactConsent ? "Yes" : "No"
  ]);

  MailApp.sendEmail({
    to:      NOTIFICATION_EMAIL,
    subject: "📋 New Calby Grant Acceptance — " + d.firstName + " " + d.lastName,
    body: [
      "A new grant acceptance form has been submitted.",
      "",
      "Name:        " + d.firstName + " " + d.lastName,
      "Email:       " + d.email,
      "Phone:       " + d.phone,
      "Address:     " + (d.mailingAddress || ""),
      "Institution: " + (d.institution   || ""),
      "Program:     " + (d.program       || ""),
      "Start Date:  " + (d.startDate     || ""),
      "Payout:      " + (d.payoutMethod  || ""),
      "",
      "Signed:      " + (d.eSignature    || ""),
      "Sign Date:   " + (d.signDate      || ""),
      "",
      "Submitted:   " + (d.submittedAt   || "")
    ].join("\n")
  });
}

// =============================================================
// Helpers
// =============================================================

/**
 * Bold + background-color the header row of a sheet.
 */
function formatHeader(sheet) {
  var header = sheet.getRange(1, 1, 1, sheet.getLastColumn());
  header.setFontWeight("bold");
  header.setBackground("#01696f");
  header.setFontColor("#ffffff");
  sheet.setColumnWidth(1, 180); // Timestamp column wider
}
