
import React from 'react'
export default function Settings(){
  const keys = localStorage.getItem('FIELD_KEYS') || 'company,sector,round,valuation,insight'
  const sheetId = localStorage.getItem('SHEETS_ID') || '(env)'
  const sheetName = localStorage.getItem('SHEETS_NAME') || '(env)'
  return (
    <div className="panel">
      <h2 className="h">Settings</h2>
      <div className="kv">
        <div>Field Keys</div><div>{keys}</div>
        <div>Spreadsheet ID</div><div>{sheetId}</div>
        <div>Sheet Name</div><div>{sheetName}</div>
      </div>
      <p className="sub" style={{marginTop:12}}>Server uses Netlify environment variables if set; client local storage shown above is for demo only.</p>
    </div>
  )
}
