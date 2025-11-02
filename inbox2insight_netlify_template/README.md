# Inbox2Insight (Automate Lever) — Netlify + Vite + Functions

**MVP** that turns forwarded emails & PDFs into 5-column rows in Google Sheets, with LLM extraction and a Bloomberg-y dark UI.

## Features
- 🔐 Ingest webhook: `POST /webhooks/ingest` with `X-Ingest-Secret`
- 🧠 LLM extraction (OpenAI) using 5 keys (VC defaults)
- 📄 PDF text extraction (pdf-parse). (OCR for images not included in this MVP)
- 📊 Google Sheets append via Service Account
- 💾 Storage: Netlify Blobs (documents + extractions)
- 🖥️ Frontend: Vite + React + Router (Onboarding, Inbox, Document, Settings)

## One-time Setup
1. **Create Google Sheet**
   - Add a Sheet named `Inbox2Insight` (or your name).
   - (Optional) Add header row with your 5 columns; hidden columns are appended automatically: `document_id, status, confidence, received_at`.

2. **Create a Google Service Account** (for Sheets)
   - In Google Cloud Console: enable **Google Sheets API**.
   - Create a Service Account; generate a JSON key.
   - Share your Sheet with the service account email (`…@…gserviceaccount.com`) as **Editor**.

3. **Netlify Environment Variables**
   - `OPENAI_API_KEY`
   - `OPENAI_MODEL` (optional, default: `gpt-4o-mini`)
   - `INGEST_SHARED_SECRET` (**required**, random string)
   - `VC_DEFAULT_FIELDS` (default: `company,sector,round,valuation,insight`)
   - `GOOGLE_SHEETS_SPREADSHEET_ID` (the ID part in the Sheet URL)
   - `GOOGLE_SHEETS_SHEET_NAME` (default: `Inbox2Insight`)
   - `GOOGLE_CLIENT_EMAIL` (from SA JSON)
   - `GOOGLE_PRIVATE_KEY` (from SA JSON; replace newlines with `\n`)

## Local Dev
```bash
npm i
npm run dev            # frontend at http://localhost:5173
# OR with Netlify functions:
npm i -g netlify-cli
netlify dev            # proxies functions + Vite
```

## Deploy
- Push to GitHub, connect the repo in Netlify, set env vars, deploy.
- SPA routes and function redirects are pre-configured in `netlify.toml`.

## Ingest Payload (example)
`POST /webhooks/ingest`
Headers:
```
Content-Type: application/json
X-Ingest-Secret: <your secret>
```
Body:
```json
{
  "user_id": "usr_demo",
  "source": "forwarded_email",
  "external_ref": {},
  "subject": "Acme Health - Series A Deck",
  "sender": "julia@acme.com",
  "received_at": "2025-11-02T13:45:00Z",
  "raw_text": "Hi! Attaching our latest deck. ARR $1.2M, +140% YoY. Raising $8M at $40M pre.",
  "attachments": [
    {
      "fileName": "Acme_Deck.pdf",
      "mimeType": "application/pdf",
      "base64": "BASE64_DATA_HERE"
    }
  ]
}
```

## Notes
- **OCR**: Not implemented for images in serverless due to size constraints. PDFs are parsed to text.
- **Edits**: “Save & Sync” appends a new revision row for simplicity. You can switch to an update policy keyed by `document_id`.
- **Learning**: User corrections are persisted; adding weighting/RL is a later enhancement.
- **Gmail Sync**: Out-of-scope for this MVP. Build an external microservice to OAuth + Pub/Sub and then POST to `/webhooks/ingest`.

## UI Pages
- **Onboarding**: Save local demo values (the server uses env vars).
- **Inbox**: List of documents with status. “Demo Ingest” creates a sample entry.
- **Document**: View raw text + attachments; edit extracted fields/summary/status; sync to Sheets.
- **Settings**: Shows current local keys + sheet settings.

— Built for **Automate Lever**.
