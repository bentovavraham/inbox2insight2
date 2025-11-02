
import { getStore } from "@netlify/blobs"
import { google } from "googleapis"

export const handler = async (event)=>{
  try{
    if(event.httpMethod!=="POST") return json({error:"method"}, 405)
    const body = JSON.parse(event.body||"{}")
    const { document_id, extracted_fields, summary, status } = body
    if(!document_id) return json({error:"missing document_id"}, 400)
    const store = getStore({ name:"inbox2insight" })
    const doc = await store.getJSON(`doc:${document_id}`)
    if(!doc) return json({error:"not found"}, 404)

    const prev = await store.getJSON(`extraction:${document_id}`).catch(()=>({extracted_fields:{}, summary:"", status:"NEEDS_DATA", confidence:0}))
    const cur = { ...prev, extracted_fields: extracted_fields||prev.extracted_fields, summary: summary ?? prev.summary, status: status || prev.status }
    await store.setJSON(`extraction:${document_id}`, cur)

    // Update Sheet by appending a new revision row (simpler)
    const fieldKeys = (process.env.VC_DEFAULT_FIELDS || "company,sector,round,valuation,insight").split(",").map(s=>s.trim())
    const appendResult = await appendToGoogleSheet({
      fields: cur.extracted_fields,
      fieldKeys,
      status: cur.status,
      confidence: cur.confidence || 0,
      received_at: doc.received_at,
      document_id
    })

    return json({ ok:true, appendResult })
  }catch(e){
    console.error(e)
    return json({error:e.message}, 500)
  }
}

function json(obj, statusCode=200){
  return { statusCode, headers:{ "Content-Type":"application/json" }, body: JSON.stringify(obj) }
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
