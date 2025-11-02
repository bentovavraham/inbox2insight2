
import React, { useState } from 'react'
export default function Onboarding(){
  const [sheetId, setSheetId] = useState(localStorage.getItem('SHEETS_ID') || '')
  const [sheetName, setSheetName] = useState(localStorage.getItem('SHEETS_NAME') || 'Inbox2Insight')
  const [secret, setSecret] = useState(localStorage.getItem('INGEST_SHARED_SECRET') || '')
  const [fieldKeys, setFieldKeys] = useState(localStorage.getItem('FIELD_KEYS') || 'company,sector,round,valuation,insight')

  const save = ()=>{
    localStorage.setItem('SHEETS_ID', sheetId)
    localStorage.setItem('SHEETS_NAME', sheetName)
    localStorage.setItem('INGEST_SHARED_SECRET', secret)
    localStorage.setItem('FIELD_KEYS', fieldKeys)
    alert('Saved local settings. Netlify env vars will override on server.')
  }

  return (
    <div className="grid">
      <div className="panel">
        <h2 className="h">Quick Start</h2>
        <p className="sub">Minimal config for the MVP (local demo settings; production via Netlify env).</p>
        <div className="form">
          <div>
            <label>Google Sheets Spreadsheet ID</label>
            <input className="input" value={sheetId} onChange={e=>setSheetId(e.target.value)} placeholder="1A2B3C..."/>
          </div>
          <div>
            <label>Sheet Name</label>
            <input className="input" value={sheetName} onChange={e=>setSheetName(e.target.value)} placeholder="Inbox2Insight"/>
          </div>
          <div>
            <label>Ingest Shared Secret</label>
            <input className="input" value={secret} onChange={e=>setSecret(e.target.value)} placeholder="random-strong-secret"/>
            <small>Use this in the X-Ingest-Secret header when hitting /webhooks/ingest</small>
          </div>
          <div>
            <label>5 Field Keys (comma-separated, order = columns)</label>
            <input className="input" value={fieldKeys} onChange={e=>setFieldKeys(e.target.value)} />
            <small>VC default: company,sector,round,valuation,insight</small>
          </div>
          <button className="btn" onClick={save}>Save</button>
        </div>
      </div>
      <div className="panel">
        <h2 className="h">Forwarding Alias (Concept)</h2>
        <p className="sub">In production you’ll issue <code>u_x@automatelever.com</code> per user and POST inbound mail to <code>/webhooks/ingest</code>.</p>
        <div className="upload">
          <div>
            <div className="badge">Demo</div>
            <div>Forward an email as JSON (subject, sender, raw_text, attachments[]) to /webhooks/ingest with your secret.</div>
          </div>
          <a className="btn secondary" href="/dashboard">Go to Inbox</a>
        </div>
        <div style={{marginTop:12}}>
          <small>Docs live at README.md in the repo.</small>
        </div>
      </div>
    </div>
  )
}
