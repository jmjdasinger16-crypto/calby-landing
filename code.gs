// =============================================================
// Calby — Google Apps Script Backend  (code.gs)
// =============================================================
// Handles:
//   POST type:"application"    → written to the "Applications" sheet
//   POST type:"acceptance"     → written to the "Acceptances" sheet
//   POST type:"calby-connect"  → written to the "Calby Connect" sheet
//   POST type:"nursing-pk"     → written to the "Nursing PK Applications" sheet
//   POST type:"pageview"/"event" → written to the "Visits" sheet
//   GET  action:"read"         → returns JSON summary for admin dashboard
// =============================================================


var NOTIFICATION_EMAIL = "representativecalby@gmail.com";


// -------------------------------------------------------------
// doGet — admin dashboard data endpoint
// -------------------------------------------------------------
function doGet(e) {
  var params = (e && e.parameter) || {};
  if (params.action !== "read") {
    return jsonOut({ ok: true, message: "Calby Apps Script is alive." });
  }
  var days = parseInt(params.days || "0", 10);
  return jsonOut(readSummary(days));
}


// -------------------------------------------------------------
// doPost — entry point for all form submissions + visit tracking
// -------------------------------------------------------------
function doPost(e) {
  try {
    var raw    = e.parameter.payload || e.postData.contents;
    var parsed = JSON.parse(raw);
    var type   = parsed.type;
    var data   = parsed.data;

    if (type === "application") {
      handleApplication(data);
    } else if (type === "acceptance") {
      handleAcceptance(data);
    } else if (type === "calby-connect") {
      handleCalbyConnect(data);
    } else if (type === "nursing-pk") {
      handleNursingPK(data);
    } else if (type === "pageview" || type === "event") {
      writeVisit(parsed);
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
// NURSING-PK APPLICATION handler
// =============================================================
function handleNursingPK(d) {
  var sheet = getOrCreateSheet_("Nursing PK Applications", [
    "Timestamp", "First Name", "Last Name", "Email", "Phone",
    "Date of Birth", "Country", "City / Province",
    "Education Level", "Employment Status", "English Level",
    "Motivation", "US Goal", "How Did You Hear",
    "Contact Consent", "Paid", "Visitor ID", "Session ID", "Referrer URL"
  ]);

  sheet.appendRow([
    d.submittedAt    || new Date().toISOString(),
    d.firstName      || "",
    d.lastName       || "",
    d.email          || "",
    d.phone          || "",
    d.dob            || "",
    d.country        || "",
    d.address        || "",
    d.educationLevel || "",
    d.employment     || "",
    d.englishLevel   || "",
    d.motivation     || "",
    d.usGoal         || "",
    d.howDidYouHear  || "",
    d.contactConsent ? "Yes" : "No",
    d.paid           || "",
    d.visitorId      || "",
    d.sessionId      || "",
    d.referrerUrl    || ""
  ]);

  MailApp.sendEmail({
    to:      NOTIFICATION_EMAIL,
    subject: "\uD83E\uDE7A New Nursing PK Application \u2014 " + d.firstName + " " + d.lastName,
    body: [
      "A new Online Nursing Program (PK) application has been submitted.",
      "",
      "Name:          " + d.firstName + " " + d.lastName,
      "Email:         " + d.email,
      "Phone/WA:      " + d.phone,
      "Date of Birth: " + (d.dob || ""),
      "Country:       " + (d.country || ""),
      "Location:      " + (d.address || ""),
      "Education:     " + (d.educationLevel || ""),
      "English Level: " + (d.englishLevel || ""),
      "US Goal:       " + (d.usGoal || ""),
      "Heard via:     " + (d.howDidYouHear || ""),
      "",
      "Motivation:",
      d.motivation || "",
      "",
      "Submitted:     " + (d.submittedAt || "")
    ].join("\n")
  });
}


// =============================================================
// CALBY CONNECT handler
// =============================================================
function handleCalbyConnect(d) {
  var sheet = getOrCreateSheet_("Calby Connect", [
    "Timestamp", "First Name", "Last Name", "Email", "Phone", "Availability to Start"
  ]);

  sheet.appendRow([
    d.submittedAt  || new Date().toISOString(),
    d.firstName    || "",
    d.lastName     || "",
    d.email        || "",
    d.phone        || "",
    d.availability || ""
  ]);

  MailApp.sendEmail({
    to:      NOTIFICATION_EMAIL,
    subject: "\uD83C\uDF10 New Calby Connect Application \u2014 " + d.firstName + " " + d.lastName,
    body: [
      "A new Calby Connect virtual assistant application has been submitted.",
      "",
      "Name:         " + d.firstName + " " + d.lastName,
      "Email:        " + d.email,
      "Phone:        " + d.phone,
      "Availability: " + d.availability,
      "",
      "Submitted:    " + (d.submittedAt || "")
    ].join("\n")
  });
}


// =============================================================
// VISIT tracker writer
// =============================================================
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
    p.type       || "",
    p.name       || "",
    p.path       || "",
    p.title      || "",
    p.referrer   || "",
    p.search     || "",
    utm.utm_source   || "",
    utm.utm_medium   || "",
    utm.utm_campaign || "",
    p.visitorId  || "",
    p.sessionId  || "",
    p.userAgent  || "",
    p.language   || "",
    p.screen     || "",
    p.label      || "",
    p.href       || ""
  ]);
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
    d.submittedAt       || new Date().toISOString(),
    d.firstName         || "",
    d.lastName          || "",
    d.email             || "",
    d.phone             || "",
    d.city              || "",
    d.state             || "",
    d.zip               || "",
    d.programInterest   || "",
    d.currentlyEmployed || "",
    d.employer          || "",
    d.educationLevel    || "",
    d.howDidYouHear     || "",
    d.message           || "",
    d.consent ? "Yes" : "No"
  ]);

  MailApp.sendEmail({
    to:      NOTIFICATION_EMAIL,
    subject: "\uD83D\uDCCB New Calby Application \u2014 " + d.firstName + " " + d.lastName,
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
      "Timestamp", "First Name", "Last Name", "Email", "Phone",
      "Mailing Address", "Institution", "Program", "Start Date",
      "Payout Method",
      "Check Payee", "Check Address",
      "Bank Name", "Account Holder", "Routing Number", "Account Number", "Account Type",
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
      "E-Signature", "Sign Date",
      "Certified", "Terms Agreed", "Contact Consent"
    ]);
    sheet.setFrozenRows(1);
    formatHeader(sheet);
  }

  sheet.appendRow([
    d.submittedAt    || new Date().toISOString(),
    d.firstName      || "",
    d.lastName       || "",
    d.email          || "",
    d.phone          || "",
    d.mailingAddress || "",
    d.institution    || "",
    d.program        || "",
    d.startDate      || "",
    d.payoutMethod   || "",
    d.checkPayee     || "",
    d.checkAddress   || "",
    d.bankName       || "",
    d.accountHolder  || "",
    d.routingNumber  || "",
    d.accountNumber  || "",
    d.accountType    || "",
    d.ref1Name  || "", d.ref1Relationship  || "", d.ref1Phone  || "", d.ref1Email  || "", d.ref1Address  || "",
    d.ref2Name  || "", d.ref2Relationship  || "", d.ref2Phone  || "", d.ref2Email  || "", d.ref2Address  || "",
    d.ref3Name  || "", d.ref3Relationship  || "", d.ref3Phone  || "", d.ref3Email  || "", d.ref3Address  || "",
    d.ref4Name  || "", d.ref4Relationship  || "", d.ref4Phone  || "", d.ref4Email  || "", d.ref4Address  || "",
    d.ref5Name  || "", d.ref5Relationship  || "", d.ref5Phone  || "", d.ref5Email  || "", d.ref5Address  || "",
    d.ref6Name  || "", d.ref6Relationship  || "", d.ref6Phone  || "", d.ref6Email  || "", d.ref6Address  || "",
    d.ref7Name  || "", d.ref7Relationship  || "", d.ref7Phone  || "", d.ref7Address  || "",
    d.ref8Name  || "", d.ref8Relationship  || "", d.ref8Phone  || "", d.ref8Email  || "", d.ref8Address  || "",
    d.ref9Name  || "", d.ref9Relationship  || "", d.ref9Phone  || "", d.ref9Email  || "", d.ref9Address  || "",
    d.ref10Name || "", d.ref10Relationship || "", d.ref10Phone || "", d.ref10Email || "", d.ref10Address || "",
    d.eSignature     || "",
    d.signDate       || "",
    d.certify        ? "Yes" : "No",
    d.termsAgree     ? "Yes" : "No",
    d.contactConsent ? "Yes" : "No"
  ]);

  MailApp.sendEmail({
    to:      NOTIFICATION_EMAIL,
    subject: "\uD83D\uDCCB New Calby Grant Acceptance \u2014 " + d.firstName + " " + d.lastName,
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
// READ — admin dashboard summary
// =============================================================
function readSummary(days) {
  var visits      = readSheet_("Visits");
  var apps        = readSheet_("Applications");
  var connects    = readSheet_("Calby Connect");
  var nursingApps = readSheet_("Nursing PK Applications");

  var cutoff = days > 0 ? new Date(Date.now() - days * 24 * 60 * 60 * 1000) : null;

  function within(row) {
    if (!cutoff) return true;
    var t = new Date(row.timestamp || row.submittedAt || row.Timestamp);
    return !isNaN(t.getTime()) && t >= cutoff;
  }

  var v = visits.filter(within).map(function(r) {
    return {
      timestamp: toIso(r.timestamp),
      type:      r.type,
      name:      r.name,
      path:      r.path,
      title:     r.title,
      referrer:  r.referrer,
      utm: {
        utm_source:   r.utm_source,
        utm_medium:   r.utm_medium,
        utm_campaign: r.utm_campaign
      },
      visitorId: r.visitorId,
      sessionId: r.sessionId,
      label:     r.label,
      href:      r.href
    };
  });

  var a = apps.filter(within).map(function(r) {
    return {
      submittedAt: toIso(r.Timestamp || r.submittedAt),
      firstName:   r["First Name"]    || r.firstName   || "",
      lastName:    r["Last Name"]     || r.lastName    || "",
      email:       r.Email            || r.email       || "",
      phone:       r.Phone            || r.phone       || "",
      track:       r["Program Interest"] || r.track    || "",
      location:    [r.City || "", r.State || ""].filter(Boolean).join(", ") || r.location || "",
      zip:         r.ZIP              || r.zip         || ""
    };
  });

  var c = connects.filter(within).map(function(r) {
    return {
      submittedAt:  toIso(r.Timestamp || r.submittedAt),
      firstName:    r["First Name"]          || r.firstName    || "",
      lastName:     r["Last Name"]           || r.lastName     || "",
      email:        r.Email                  || r.email        || "",
      phone:        r.Phone                  || r.phone        || "",
      availability: r["Availability to Start"] || r.availability || ""
    };
  });

  var np = nursingApps.filter(within).map(function(r) {
    return {
      submittedAt:  toIso(r.Timestamp || r.submittedAt),
      firstName:    r["First Name"]        || "",
      lastName:     r["Last Name"]         || "",
      email:        r.Email               || "",
      phone:        r.Phone               || "",
      country:      r.Country             || "",
      address:      r["City / Province"]  || "",
      englishLevel: r["English Level"]    || "",
      usGoal:       r["US Goal"]          || "",
      paid:         r.Paid                || ""
    };
  });

  return { ok: true, visits: v, applications: a, calbyConnect: c, nursingPK: np };
}


// =============================================================
// Helpers
// =============================================================
function getOrCreateSheet_(name, headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var s  = ss.getSheetByName(name);
  if (!s) {
    s = ss.insertSheet(name);
    s.appendRow(headers);
    s.setFrozenRows(1);
    formatHeader(s);
  } else if (s.getLastRow() === 0) {
    s.appendRow(headers);
    s.setFrozenRows(1);
  }
  return s;
}


function readSheet_(name) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var s  = ss.getSheetByName(name);
  if (!s || s.getLastRow() < 2) return [];
  var values  = s.getDataRange().getValues();
  var headers = values.shift();
  return values.map(function(row) {
    var obj = {};
    headers.forEach(function(h, i) { obj[h] = row[i]; });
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


function formatHeader(sheet) {
  var header = sheet.getRange(1, 1, 1, sheet.getLastColumn());
  header.setFontWeight("bold");
  header.setBackground("#01696f");
  header.setFontColor("#ffffff");
  sheet.setColumnWidth(1, 180);
}
