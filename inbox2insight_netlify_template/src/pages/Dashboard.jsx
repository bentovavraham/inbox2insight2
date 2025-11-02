
import React, { useEffect, useState } from 'react'
import { listDocuments, ingest } from '../lib/api.js'
import { Link } from 'react-router-dom'

export default function Dashboard(){
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refresh = async ()=>{
    try{
      setLoading(true)
      const data = await listDocuments()
      setDocs(data.items || [])
    }catch(e){
      setError(e.message)
    }finally{
      setLoading(false)
    }
  }

  useEffect(()=>{ refresh() },[])

  const demoIngest = async ()=>{
    const demo = {
      user_id: "usr_demo",
      source: "upload",
      external_ref: {},
      subject: "Acme Health - Series A Deck",
      sender: "julia@acme.com",
      received_at: new Date().toISOString(),
      raw_text: "Hi! Attaching our latest deck. ARR $1.2M, +140% YoY. Raising $8M at $40M pre.",
      attachments: []
    }
    await ingest(demo)
    await refresh()
  }

  return (
    <div className="panel">
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10}}>
        <h2 className="h">Inbox</h2>
        <div style={{display:'flex', gap:8}}>
          <button className="btn secondary" onClick={refresh}>Refresh</button>
          <button className="btn" onClick={demoIngest}>Demo Ingest</button>
        </div>
      </div>
      {loading ? <div>Loading…</div> : error ? <div style={{color:'tomato'}}>{error}</div> : (
        <table className="table">
          <thead>
            <tr><th>Subject</th><th>Sender</th><th>Date</th><th>Status</th><th>Source</th><th></th></tr>
          </thead>
          <tbody>
            {docs.map(d=>(
              <tr key={d.id}>
                <td>{d.subject}</td>
                <td>{d.sender}</td>
                <td>{new Date(d.received_at).toLocaleString()}</td>
                <td className={"status " + (d.status==='GOOD_DEAL'?'good':d.status==='FOLLOW_UP'?'follow':d.status==='NOT_RELEVANT'?'bad':'')}>
                  {d.status || '—'}
                </td>
                <td>{d.source}</td>
                <td><Link to={`/doc/${d.id}`}>Open →</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
