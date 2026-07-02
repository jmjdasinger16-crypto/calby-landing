// =============================================================
// Calby code.gs ADDITIONS — Online Nursing Program (PK)
// =============================================================
// HOW TO USE:
//   1. Open your Google Apps Script project (code.gs)
//   2. In doPost(), add this INSIDE the if/else chain, before the
//      final "throw new Error" line:
//
//        } else if (type === "nursing-pk") {
//          handleNursingPK(data);
//        }
//
//   3. Paste the handleNursingPK() function below anywhere in the script.
//   4. Optionally update readSummary() per the comments at the bottom.
//   5. Re-deploy the script as a new version (Deploy > Manage Deployments).
// =============================================================


// =============================================================
// NURSING-PK APPLICATION HANDLER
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
// UPDATED doPost() — full replacement
// Replace your current doPost() with this to include nursing-pk:
// =============================================================
/*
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
    } else if (type === "nursing-pk") {        // NEW
      handleNursingPK(data);                   // NEW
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
*/


// =============================================================
// OPTIONAL: Add nursingPK to readSummary() return value
// Inside readSummary(), add after the 'connects' block:
// =============================================================
/*
  var nursingApps = readSheet_("Nursing PK Applications");
  var np = nursingApps.filter(within).map(function(r) {
    return {
      submittedAt:  toIso(r.Timestamp || r.submittedAt),
      firstName:    r["First Name"]        || "",
      lastName:     r["Last Name"]         || "",
      email:        r.Email                || "",
      phone:        r.Phone                || "",
      country:      r.Country              || "",
      address:      r["City / Province"]   || "",
      englishLevel: r["English Level"]     || "",
      usGoal:       r["US Goal"]           || ""
    };
  });

  // Then update the return statement:
  return { ok: true, visits: v, applications: a, calbyConnect: c, nursingPK: np };
*/
