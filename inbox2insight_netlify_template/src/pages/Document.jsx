
import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getDocument, updateExtraction } from '../lib/api.js'

export default function Document(){
  const { id } = useParams()
  const [doc, setDoc] = useState(null)
  const [fields, setFields] = useState({})
  const [summary, setSummary] = useState('')
  const [status, setStatus] = useState('NEEDS_DATA')
  const [saving, setSaving] = useState(false)

  const load = async ()=>{
    const data = await getDocument(id)
    setDoc(data)
    setFields(data.extraction?.extracted_fields || {})
    setSummary(data.extraction?.summary || '')
    setStatus(data.extraction?.status || 'NEEDS_DATA')
  }

  useEffect(()=>{ load() },[id])

  const save = async ()=>{
    setSaving(true)
    await updateExtraction({
      document_id: id,
      extracted_fields: fields,
      summary,
      status
    })
    await load()
    setSaving(false)
    alert('Saved and synced.')
  }

  if(!doc) return <div className="panel">Loading…</div>
  const keys = (localStorage.getItem('FIELD_KEYS') || 'company,sector,round,valuation,insight').split(',').map(s=>s.trim())

  return (
    <div className="grid">
      <div className="panel">
        <h2 className="h">{doc.subject}</h2>
        <div className="sub">From {doc.sender} • {new Date(doc.received_at).toLocaleString()}</div>
        <div style={{marginTop:12}}>
          <details open>
            <summary className="badge">Raw Text</summary>
            <pre style={{whiteSpace:'pre-wrap', background:'#0b0e15', padding:12, borderRadius:8, border:'1px solid #1b2336'}}>{doc.raw_text || '(none)'}</pre>
          </details>
          <div style={{marginTop:12}}>
            <div className="badge">Attachments</div>
            <ul>
              {(doc.attachments||[]).map((a,i)=>(
                <li key={i}>{a.fileName} <small>({a.mimeType}, {a.size||0} bytes)</small></li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <div className="panel">
        <h3 className="h">Extraction</h3>
        <div className="form">
          <div>
            <label>Summary</label>
            <textarea className="input" rows={3} value={summary} onChange={e=>setSummary(e.target.value)} />
          </div>
          <div>
            <label>Fields</label>
            {keys.map(k=>(
              <div className="row" key={k}>
                <div style={{width:160}}><small>{k}</small></div>
                <input className="input" value={fields[k]||''} onChange={e=>setFields({...fields,[k]:e.target.value})}/>
              </div>
            ))}
          </div>
          <div>
            <label>Status</label>
            <select className="input" value={status} onChange={e=>setStatus(e.target.value)}>
              <option>GOOD_DEAL</option>
              <option>FOLLOW_UP</option>
              <option>NOT_RELEVANT</option>
              <option>NEEDS_DATA</option>
            </select>
          </div>
          <button className="btn" onClick={save} disabled={saving}>{saving?'Saving…':'Save & Sync to Sheet'}</button>
        </div>
      </div>
    </div>
  )
}
