const {handleHub}=require('../server/proxy.cjs');
module.exports=async function(req,res){
  // Disable framework body parsing: preserve bounded, raw request handling in the shared proxy.
  const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>20000){res.statusCode=413;res.end('{"ok":false,"error":"Request too large."}');return;}chunks.push(chunk);}
  const origin='https://'+req.headers.host;
  const response=await handleHub(new Request(origin+req.url,{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)?{body:Buffer.concat(chunks)}:{})}),process.env);
  res.statusCode=response.status;response.headers.forEach((v,k)=>res.setHeader(k,v));res.end(await response.text());
};
module.exports.config={api:{bodyParser:false}};
