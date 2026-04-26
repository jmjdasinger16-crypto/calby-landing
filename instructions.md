# Apps Script setup

This directory contains the Google Apps Script that powers your form submissions and visit tracking. Set it up once, then paste the resulting URL into `config.js`.

## 1. Create the spreadsheet

1. Go to https://sheets.google.com and create a blank spreadsheet.
2. Rename it something like **Calby Tracking**.
3. The script will auto-create two tabs the first time data arrives: `Visits` and `Applications`. You don't need to add columns yourself.

## 2. Open the script editor

1. With the sheet open, click `Extensions -> Apps Script`.
2. Delete the placeholder `function myFunction() {}` from the editor.
3. Open `Code.gs` in this folder, copy the full contents, and paste it into the Apps Script editor.
4. Update the constants at the top of the file:
   - `NOTIFY_EMAIL` — set to the email address that should receive a copy of every application. Leave as `""` to disable email.
   - `REQUIRE_ADMIN_KEY` / `ADMIN_KEY` — leave as-is for now.
5. Save the file (`File -> Save` or `Ctrl+S`). Name the project something like **Calby Backend**.

## 3. Authorize Mail

The first time the script runs, Google will ask you to authorize it to send mail on your behalf. Run any function once (e.g. `readSummary`) from the script editor's Run menu and accept the OAuth prompt. (You'll only need to do this once.)

## 4. Deploy as a Web App

1. In the Apps Script editor, click `Deploy -> New deployment`.
2. Click the gear icon next to "Select type" and pick **Web app**.
3. Description: `Calby v1` (or anything).
4. Execute as: **Me** (your Google account).
5. Who has access: **Anyone**. (This is required so visits can be logged anonymously without forcing visitors to log in. The script doesn't expose anything sensitive — it only writes to your sheet and reads back JSON for the dashboard.)
6. Click **Deploy**.
7. Copy the **Web app URL** (looks like `https://script.google.com/macros/s/AKfycbz.../exec`).

## 5. Wire it into the site

Open `config.js` at the project root and replace the placeholder:

```js
appsScriptUrl: "PASTE-YOUR-WEB-APP-URL-HERE",
```

Commit and redeploy the static site. That's it.

## 6. Test it end-to-end

1. Visit `index.html` in your deployed site (or open it locally with a tiny server like `python -m http.server`).
2. Click around — you should see rows appear in the `Visits` tab within a few seconds.
3. Visit `apply.html?paid=1` (the `?paid=1` simulates the Stripe redirect), fill the form, and submit.
4. You should see a row in the `Applications` tab and an email arrive at `NOTIFY_EMAIL`.
5. Open `admin.html`, sign in with your admin password, and confirm the dashboard populates.

## 7. Updating the script later

If you change `Code.gs`:
- Save it.
- Run `Deploy -> Manage deployments`, click the pencil icon, set Version to **New version**, then **Deploy**.
- The same Web App URL keeps working — no need to update `config.js`.

## Notes on privacy and security

- Apps Script Web Apps that allow "Anyone" access are public. Anyone with the URL can call the endpoint. The script only writes to your sheet and the GET endpoint only returns the JSON the dashboard needs — but treat the data inside as read-once-anyone-knows-the-URL. For Calby's use case (basic visit counts and applications you'd be emailing yourself anyway) this is fine.
- If you want to harden the GET endpoint, set `REQUIRE_ADMIN_KEY = true` and update `ADMIN_KEY`. Then change the dashboard's GET URL in `js/admin.js` to append `&key=<ADMIN_KEY>`.
- Don't put extremely sensitive PII in the application form (SSN, banking, medical) — this isn't the right tool for that.
