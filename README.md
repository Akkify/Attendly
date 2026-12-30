# Attendly

Track individual lectures, labs and tutorials for PICT Pune’s SY-9, SY-10 and SY-11 batches. See subject totals, plan future attendance and calculate the first day you can reach your target.

Use the [published planner](https://attendly-planner-r7m3.ovoidfield32.chatgpt.site) for the shared calendar and cross-device sync. The standalone **index.html** runs offline with browser-only records and the built-in holiday list.

## Run locally

Use Node.js 24 and npm. From a clone of the `main` branch, run

```sh
npm ci
npm test
npm run build
```

Open the generated `index.html` directly in your browser for the offline planner. The tests use temporary, in-memory data and need no sign-in or cloud credentials. The build also outputs a Worker at `dist/server/index.js`. The public repository omits generated files and the live project's hosting settings.

## Branches

The complete application is on `main`. The component branches preserve the separate changes used to assemble it.

| Branch | Contents |
| --- | --- |
| `setup` | npm packages, lockfile and Git defaults |
| `attendance` | Timetables, holiday exclusions, calculations and forecasts |
| `frontend` | Views, marking forms, styles, artwork and sync controls |
| `backend` | Worker, access checks, database schema and sessions |
| `policies` | Privacy Policy and Terms of Service templates |
| `build` | Offline and Worker bundling |
| `tests` | Attendance and API regression suites |
| `docs` | Setup and user guide |

## Publishing changes

A push to `main` starts [Attendly release checks](https://github.com/Akkify/Attendly/actions/workflows/attendly.yml). GitHub Actions runs the tests, builds the Worker with the commit ID and checks the generated pages, Google verification tag and guest access. Failed or superseded runs do not qualify for publication.

The publisher runs separately in ChatGPT Sites. It checks for the latest successful push, keeps the existing database and hosting settings, and publishes the matching commit. Several quick pushes can be combined into one release. The [live revision](https://attendly-planner-r7m3.ovoidfield32.chatgpt.site/version.json) shows the last published GitHub commit. A green check means the build passed. Compare its SHA with the live revision to confirm publication.

To roll back a change, revert it on `main` and let that commit pass the same checks. Keep already-applied SQL migrations unchanged. Review schema changes separately before production deployment. The publisher does not need a Sites credential stored in GitHub.

## Start a record

1. Use **Sign in** to save records across devices, or stay a guest for browser-only tracking. Use the same sign-in method on every device. The optional direct Google login and ChatGPT sign-in have separate profiles. Signing out returns you to the guest view.
2. Choose your class and batch. SY-9 offers E9 through H9, SY-10 offers E10 through H10 and SY-11 offers E11 through H11. Mark dates as Present or Absent through today. Each selection covers the entire class day. Skipping a date leaves it unmarked. **History → Review dates** reopens unmarked dates. When a batch has guest marks but no cloud records, **Use saved records** lets you copy those marks to your signed-in account. Check that they belong to you before choosing Save days.
3. Choose **Mark attendance → By class** for each date. A check means present, a cross means absent and a slashed circle means cancelled. Cancelled and unmarked lectures are excluded. Use History to correct saved marks. For a single daily count choose **By count**.
4. **Plan days** lets you change how many future lectures to attend per day. Choose the term-end shortcut to project through 15 March 2027. A skipped lecture increases the held count. Holidays and unscheduled days do not. Forecasts begin after today in Pune.

New profiles are empty. Daily counts appear only in the overall total because they do not identify the subjects attended. Earlier saved totals remain in History and continue to count. Only daily records can be changed.

## Owner controls

Sign in with the ChatGPT account that owns the site. Open **Holidays** to change dates for all 12 batches. A holiday excludes any previous marks on that date while retaining the record in History. Removing the holiday restores its contribution. Open pages refresh periodically or when refocused.

Use **Owner → Cancel a lecture** or **Timetable → Cancel lecture**. Choose the date, batch timetable and scheduled period. Shared theory lectures select the matching batches by default. Practicals and tutorials initially select the chosen batch. Check the recipients before confirming. Students can still mark their own cancellations, which affect only their record.

**Timetable → Cancelled lectures** lists current and past changes. Choose **Restore** to re-enable that class for the listed batches. Cancelled class marks are kept and excluded from calculations. Daily counts are capped at the available entries on affected dates because they lack per-class details. Check and adjust these in History. Earlier cumulative totals have no per-lecture data and remain unchanged. Visible planners check for changes every 20 seconds and when refocused. Open forms refresh when closed.

## Public pages and access

- [Privacy Policy](https://attendly-planner-r7m3.ovoidfield32.chatgpt.site/privacy)
- [Terms of Service](https://attendly-planner-r7m3.ovoidfield32.chatgpt.site/terms)

Both routes are public and render without JavaScript. For support or requests to delete cloud records, contact the owner through the class channel.

To enable direct Google login, create a [Google Web OAuth client](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid) with the exact JavaScript origin shown in **Owner → Set up Google sign-in**. Paste the public client ID and save it there. Keep the client secret private. Check Google's audience settings before sharing. The optional provider button appears in the sign-in dialog after setup.

## Defaults

- PICT Pune, IT SY-10, semester II, batch E10. The timetable starts on 21 December 2026. The last teaching day is 15 March 2027, inclusive.
- SY-9 counts the Friday Open Elective from 15:00 to 17:00 as two theory periods. SY-11 has two Tuesday electives, FFE/MDS theory and Friday FFE TUT for G11 and H11 only. The DM tutorials use the rooms in the PDF’s DSM TUT table.
- A two-hour practical is one attendance entry. Select the batch menu to change this setting, batch or last day.
- ADSAL and DISL roll up to ADSA and DIS. Tutorials roll up to DM and FFE. CDC and PBL count as practicals. Open Elective and ICSR count as theory.
- The goal uses exact attendance counts and reports the first class day on which the target can be reached by attending all upcoming lectures. Displayed percentages are rounded to one decimal place.

## Source and tests

For a separate deployment, provision your own Sites project and D1 database with the `DB` binding. Supply that project's `.openai/hosting.json` locally before building and apply the schema migrations in `drizzle/`. Configure `ATTENDLY_OWNER_EMAIL` in the hosting environment as a secret. Runtime identity comes from the Sites gateway. Only deploy behind a gateway that sets and protects the authenticated identity headers. A bare Worker that trusts incoming client-supplied identity headers would let users impersonate others.

Keep database exports, credentials and deployment-specific identifiers out of source control. Google sign-in is optional. For a separate instance, change the public links in `cloud.js` and the workflow, replace the public Search Console meta tag in `build.cjs` and `test-release.mjs`, review the policies and set up a Google client for your origin.

- `core.js` contains the timetable, holiday logic, target and forecast calculations, and subject grouping.
- `ui.js` and `forms.js` handle views, inputs and local storage.
- `calendar.js` manages shared cancellations. `policies.cjs` generates the public policy pages.
- `style.css`, `cloud.css`, `calendar.css` and `subjects.css` contain responsive styles.
- `art.cjs` draws the dashboard landscape. `build.cjs` embeds all assets and the license notices for DM Sans, Manrope and Lucide.
- `cloud.js` handles optional sign-in, sync and date selection. `worker.mjs` authorises requests and saves records in D1.
- `test.cjs` and `test-api.mjs` check the planner, identity boundaries, storage and shared calendar.

Maharashtra public holiday dates are based on the [2026 gazette](https://maharashtra.gov.in/site/Upload/pdf/Public-Holiday-2026.pdf) and the [2027 gazette](https://maharashtra.gov.in/site/Upload/pdf/Public-Holidays-2027.pdf). These dates do not confirm PICT closures.
