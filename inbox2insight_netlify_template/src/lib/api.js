
export async function ingest(payload) {
  const res = await fetch('/webhooks/ingest', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Ingest-Secret': (localStorage.getItem('INGEST_SHARED_SECRET') || '')
    },
    body: JSON.stringify(payload)
  })
  if (!res.ok) throw new Error('Ingest failed')
  return res.json()
}

export async function listDocuments() {
  const res = await fetch('/api/list-documents')
  if (!res.ok) throw new Error('List failed')
  return res.json()
}

export async function getDocument(id) {
  const res = await fetch('/api/get-document?id='+encodeURIComponent(id))
  if (!res.ok) throw new Error('Get doc failed')
  return res.json()
}

export async function updateExtraction(payload) {
  const res = await fetch('/api/update-extraction', {
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body: JSON.stringify(payload)
  })
  if (!res.ok) throw new Error('Update failed')
  return res.json()
}
