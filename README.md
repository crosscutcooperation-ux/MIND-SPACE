# Consult CRM

Start with Clients → Add client. The workspace ships empty. Client details, notes, fees, payments, tasks and scheduled appointments save to this browser's local storage and survive a reload. Records are not synchronized to other devices. Local storage is not encrypted; use test data while evaluating this version. Document upload and Google event creation are not connected.

Run `npm install` then `npm run dev`. `npm run build` produces the bundle in dist. With the development server running, `npx playwright test` checks first-client creation and persistence, appointment identity, consent gates, and synthetic audio recording.

Session preparation supports browser tab audio recording, with an optional microphone. Audio stays in memory until downloaded and is not transcribed or uploaded. Automatic recording storage under a client is not connected.

Clients support Initial consultation / Follow-up, referral source, and archive / restore. Archived clients appear below active clients and retain their records. Schedule sessions with a fee and Unpaid, Paid, or Part-paid status. Session preparation includes payment controls. Finish session opens payment review for that appointment in the client’s Payments tab. Stopping a recording also offers payment review. Google Meet call-end events are unavailable to this local app, so use Finish session after the meeting.

Clients → Client enrollment accepts a published Google Form responder URL and embeds full forms links. Import the form’s responses CSV, match its columns, and review the rows before importing. Repeat imports of identical response rows are skipped. Google Form submissions stay in Google until their CSV is imported here.

Add client → Import from form lets you search loaded responses by name and select one response. You can load a responses CSV inside the dialog and match the form questions to the client fields. Available answers fill the client form for review before saving. Other answered questions appear in the client’s Intake tab. Loaded responses can be reused while the app stays open.
