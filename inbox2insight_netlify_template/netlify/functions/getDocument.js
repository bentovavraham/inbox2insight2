
import { getStore } from "@netlify/blobs"

export const handler = async (event)=>{
  try{
    const id = new URLSearchParams(event.rawQuery || "").get("id")
    if(!id) return json({error:"missing id"}, 400)
    const store = getStore({ name:"inbox2insight" })
    const doc = await store.getJSON(`doc:${id}`)
    if(!doc) return json({error:"not found"}, 404)
    const extraction = await store.getJSON(`extraction:${id}`).catch(()=>null)
    return json({ ...doc, extraction })
  }catch(e){
    console.error(e)
    return json({error:e.message}, 500)
  }
}

function json(obj, statusCode=200){
  return { statusCode, headers:{ "Content-Type":"application/json" }, body: JSON.stringify(obj) }
}
