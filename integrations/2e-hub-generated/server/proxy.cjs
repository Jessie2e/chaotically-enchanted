/* Same-origin server boundary. Works with Vercel and Cloudflare; no browser secrets. */
const actions={inquire:['kind','name','email','phone','preferredContact','message','details','website','submissionKey'],testimonial:['name','email','displayName','message','rating','consent','website','submissionKey'],reserve:['eventId','name','email','website','submissionKey']};
function cleanPublic(body,action){
  if(!body||body.ok!==true)return {ok:false,error:body&&[400,404,409,429].includes(body.status)?body.error:'The business hub is temporarily unavailable.'};
  if(action==='events')return {ok:true,events:(Array.isArray(body.events)?body.events:[]).map(e=>Object.fromEntries(['id','date','time','title','venue','description','url','spotsLeft'].filter(k=>e[k]!==undefined).map(k=>[k,e[k]])))};
  if(action==='testimonials')return {ok:true,testimonials:(Array.isArray(body.testimonials)?body.testimonials:[]).map(e=>({id:e.id,name:e.name,text:e.text,rating:e.rating}))};
  return action==='reserve'?{ok:true,reservationId:body.reservationId}:{ok:true,message:action==='testimonial'?'Thank you. Your testimonial is awaiting review.':'Your request is saved. It is not a confirmed appointment.'};
}
async function handleHub(request,env,fetcher=fetch){
  const respond=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
  if(!env.HUB_SCRIPT_URL||!env.HUB_SCRIPT_SECRET||!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(env.HUB_SCRIPT_URL))return respond({ok:false,error:'The business hub is not configured.'},503);
  let input;
  if(request.method==='GET'){
    const action=new URL(request.url).searchParams.get('action');if(!['events','testimonials'].includes(action))return respond({ok:false,error:'Not found.'},404);input={action};
  }else if(request.method==='POST'){
    // Same-origin browser requests only; this is not a substitute for server validation/rate limits.
    const origin=request.headers.get('origin');if(origin&&origin!==new URL(request.url).origin)return respond({ok:false,error:'Forbidden.'},403);
    if(!(request.headers.get('content-type')||'').startsWith('application/json'))return respond({ok:false,error:'JSON required.'},415);
    try{
      const reader=request.body&&request.body.getReader();let chunks=[],length=0;if(!reader)throw new Error();
      while(true){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>20000){await reader.cancel();return respond({ok:false,error:'Request too large.'},413);}chunks.push(value);}
      const bytes=new Uint8Array(length);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength;}const data=JSON.parse(new TextDecoder().decode(bytes));
      if(!actions[data.action])return respond({ok:false,error:'Not found.'},404);
      input={action:data.action};for(const key of actions[data.action])if(Object.hasOwn(data,key))input[key]=data[key];
    }catch{return respond({ok:false,error:'Invalid request.'},400);}
  }else return respond({ok:false,error:'Method not allowed.'},405);
  try{
    const response=await fetcher(env.HUB_SCRIPT_URL,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...input,secret:env.HUB_SCRIPT_SECRET}),redirect:'follow',signal:AbortSignal.timeout(25000)});
    if(!response.ok)throw new Error();const body=await response.json();
    return respond(cleanPublic(body,input.action),body.ok?200:([400,403,404,409,429].includes(body.status)?body.status:503));
  }catch{return respond({ok:false,error:'Could not confirm the response. Check with the business before submitting again.'},503);}
}
module.exports={handleHub,cleanPublic};
