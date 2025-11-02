
import { NetlifyRequest, NetlifyResponse } from "@netlify/functions"
import { getStore } from "@netlify/blobs"
import pdfParse from "pdf-parse"
import OpenAI from "openai"
import { google } from "googleapis"

const REQUIRED_JSON_KEYS = ["user_id","source","subject","sender","received_at"]

export const handler = async (event, context) => {
  try {
    if (event.httpMethod !== "POST") return resp(405, {error:"Method not allowed"})
    const secret = event.headers["x-ingest-secret"] || event.headers["X-Ingest-Secret"] || ""
    if (!process.env.INGEST_SHARED_SECRET || secret !== process.env.INGEST_SHARED_SECRET) {
      return resp(401, {error:"Unauthorized (bad secret)"})
    }

    const body = JSON.parse(event.body || "{}")
    for (const k of REQUIRED_JSON_KEYS){
      if (!(k in body)) return resp(400, {error:`Missing key: ${k}`})
    }

    // Normalize text
    let raw_text = body.raw_text || ""
    // If attachments include PDFs with base64, extract text
    if ((!raw_text || raw_text.length < 20) && Array.isArray(body.attachments)) {
      for (const a of body.attachments) {
        if (a.base64 && a.mimeType && a.mimeType.includes("pdf")) {
          const pdfBuf = Buffer.from(a.base64, "base64")
          try {
            const data = await pdfParse(pdfBuf)
            raw_text += "\n\n" + (data.text || "")
          } catch (e) {
            console.error("pdf-parse error", e)
          }
        }
      }
    }

    const document = {
      id: "doc_" + cryptoRandom(),
      user_id: body.user_id,
      source: body.source,
      external_ref: body.external_ref || {},
      subject: body.subject,
      sender: body.sender,
      received_at: body.received_at,
      mime_type: body.mime_type || null,
      file_name: body.file_name || null,
      raw_text,
      attachments: body.attachments || [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }

    const store = getStore({ name: "inbox2insight" })
    await store.setJSON(`doc:${document.id}`, document)

    // Do extraction via OpenAI
    const fieldKeysCsv = (process.env.VC_DEFAULT_FIELDS || "company,sector,round,valuation,insight")
    const fieldKeys = fieldKeysCsv.split(",").map(s=>s.trim())

    const extraction = await extractWithOpenAI({
      vertical: process.env.DEFAULT_VERTICAL || "VC",
      fieldKeys,
      document
    })

    await store.setJSON(`extraction:${document.id}`, extraction)

    // Append to Google Sheets
    const appendResult = await appendToGoogleSheet({
      fields: extraction.extracted_fields || {},
      fieldKeys,
      status: extraction.status,
      confidence: extraction.confidence,
      received_at: document.received_at,
      document_id: document.id
    })

    return resp(200, { ok:true, id: document.id, extraction, sheetAppend: appendResult })
  } catch (e) {
    console.error(e)
    return resp(500, {error: e.message || "Server error"})
  }
}

function resp(statusCode, body){
  return { statusCode, headers: { "Content-Type":"application/json" }, body: JSON.stringify(body) }
}

function cryptoRandom(){
  return Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)
}

async function extractWithOpenAI({ vertical, fieldKeys, document }){
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  const systemPrompt = `You extract structured fields and a short summary from business emails and attachments.
Return ONLY valid JSON matching this schema exactly:

{
  "extracted_fields": { },
  "summary": "",
  "status": "GOOD_DEAL" | "FOLLOW_UP" | "NOT_RELEVANT" | "NEEDS_DATA",
  "confidence": 0.0,
  "reasoning_notes": ""
}

Rules:
- Keep "extracted_fields" limited to the 5 user-selected column keys.
- If a field is unknown, omit it or set it to an empty string.
- Base "status" on clarity, relevance, and fit to the user’s vertical and thesis.
- "summary" must be one or two sentences max, plain text.
- Use conservative "confidence" between 0 and 1.
- Do not include explanations outside JSON.`

  const userPrompt = `Vertical: ${vertical}
User’s 5 field keys (in order): ${fieldKeys.join(",")}

Context:
Subject: ${document.subject}
Sender: ${document.sender}
Received at: ${document.received_at}

Full text to analyze:
${document.raw_text || "(none)"}`
  const res = await client.responses.create({
    model: process.env.OPENAI_MODEL || "gpt-4o-mini",
    input: [
      { role:"system", content: systemPrompt },
      { role:"user", content: userPrompt }
    ],
    temperature: 0.2
  })
  const txt = res.output_text
  let obj = {}
  try { obj = JSON.parse(txt) } catch { obj = { extracted_fields:{}, summary:"", status:"NEEDS_DATA", confidence:0.0, reasoning_notes:"parse_error" } }

  // Post-process: ensure only 5 keys
  const mapped = {}
  for (const k of fieldKeys) mapped[k] = (obj.extracted_fields||{})[k] || ""
  const status = ["GOOD_DEAL","FOLLOW_UP","NOT_RELEVANT","NEEDS_DATA"].includes(obj.status) ? obj.status : "NEEDS_DATA"
  return {
    extracted_fields: mapped,
    summary: obj.summary || "",
    status,
    confidence: typeof obj.confidence === "number" ? obj.confidence : 0,
    reasoning_notes: obj.reasoning_notes || ""
  }
}

async function appendToGoogleSheet({ fields, fieldKeys, status, confidence, received_at, document_id }){
  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID
  const sheetName = process.env.GOOGLE_SHEETS_SHEET_NAME || "Inbox2Insight"
  if (!spreadsheetId) return { skipped:true, reason:"No GOOGLE_SHEETS_SPREADSHEET_ID set" }

  const auth = new google.auth.JWT(
    process.env.GOOGLE_CLIENT_EMAIL,
    undefined,
    (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
    ["https://www.googleapis.com/auth/spreadsheets"]
  )
  const sheets = google.sheets({ version:"v4", auth })
  const row = fieldKeys.map(k => fields[k] || "")
  // Hidden columns appended as well:
  const trailing = [ document_id, status, confidence, received_at ]
  const range = `${sheetName}!A:Z`
  const resp = await sheets.spreadsheets.values.append({
    spreadsheetId,
    range,
    valueInputOption: "RAW",
    requestBody: { values: [ [...row, ...trailing ] ] }
  })
  return { ok:true, updatedRange: resp.data.updates?.updatedRange }
}
