
import { getStore } from "@netlify/blobs"

export const handler = async (event, context) => {
  try{
    const store = getStore({ name:"inbox2insight" })
    const keys = await store.list({ prefix:"doc:" })
    const items = []
    for (const k of keys.blobs){
      const d = await store.getJSON(k.key)
      const ex = await store.getJSON(`extraction:${d.id}`).catch(()=>null)
      items.push({
        id: d.id, subject: d.subject, sender: d.sender,
        received_at: d.received_at, source: d.source,
        status: ex?.status || "NEEDS_DATA"
      })
    }
    // sort desc by date
    items.sort((a,b)=> new Date(b.received_at)-new Date(a.received_at))
    return json({ items })
  }catch(e){
    console.error(e)
    return json({ error:e.message }, 500)
  }
}

function json(obj, statusCode=200){
  return { statusCode, headers:{ "Content-Type":"application/json" }, body: JSON.stringify(obj) }
}
