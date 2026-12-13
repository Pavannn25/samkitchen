SAM KITCHEN - GOOGLE SHEETS VERSION

Files:
- index.html
- app.js

Upload BOTH files to the root of the same GitHub Pages repository, replacing the existing files.
Keep the filenames exactly as shown.

Google Sheets backend URL is configured in app.js.
The app loads the shared state at startup and polls for remote updates every 10 seconds.

IMPORTANT:
- Deploy the latest Code.gs version as a Google Apps Script Web App.
- Use the same access token in Code.gs and app.js.
- The access token is currently embedded in client-side JavaScript and is not secure for sensitive business data or unrestricted sharing. Replace this prototype authentication with proper user authentication before production use.
- Test with non-sensitive data first. Open the website on two devices, make a harmless test change, and allow up to 10 seconds for the other device to refresh.
- The browser also keeps a local backup; that does not mean cloud sync is disabled when the badge is visible.
