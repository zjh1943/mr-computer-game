const {createPlazaSync}=require('../plaza-server.cjs');
const {Readable}=require('node:stream');
const sync=globalThis.__plazaSync ||= createPlazaSync();
module.exports=(req,res)=>{
 const url=new URL(req.url,'https://example.org');
 const route=url.searchParams.get('route')||url.pathname.split('/').pop();
 if(route==='garage'){
  const input=req.body===undefined?req:Object.assign(Readable.from([typeof req.body==='string'||Buffer.isBuffer(req.body)?req.body:JSON.stringify(req.body)]),{method:req.method});
  return require('../garage-store.cjs').garage(input,res)
 }
 if(!['rooms','sync'].includes(route))return res.status(404).end();
 url.searchParams.delete('route');
 const path='/plaza-api/'+route+'?'+url.searchParams;
 if(req.method==='POST'&&req.body!==undefined){
 const raw=Buffer.isBuffer(req.body)||typeof req.body==='string'?req.body:JSON.stringify(req.body);
 return sync(Object.assign(Readable.from([Buffer.from(raw)]),{url:path,method:'POST',headers:req.headers}),res);
 }
 req.url=path;return sync(req,res)
};
