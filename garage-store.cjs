const {createHash,randomUUID}=require('node:crypto');
const fs=require('node:fs/promises'),path=require('node:path');
const folder=process.env.PLAZA_GARAGE_DIR||path.join(require('node:os').homedir(),'.citylife','garages');
const cloud=!!process.env.BLOB_READ_WRITE_TOKEN;
async function read(key){
 if(cloud){
  const result=await require('@vercel/blob').get(key,{access:'private',useCache:false});
  if(!result)return null;
  return JSON.parse(await new Response(result.stream).text())
 }
 if(process.env.VERCEL)throw Error('No storage');
 try{return JSON.parse(await fs.readFile(path.join(folder,key),'utf8'))}catch(e){if(e.code==='ENOENT')return null;throw e}
}
async function write(key,value,replace){
 const data=JSON.stringify(value);
 if(cloud)return require('@vercel/blob').put(key,data,{access:'private',allowOverwrite:replace,addRandomSuffix:false,contentType:'application/json',cacheControlMaxAge:60});
 await fs.mkdir(folder,{recursive:true});
 if(!replace)return fs.writeFile(path.join(folder,key),data,{flag:'wx'});
 const tmp=path.join(folder,randomUUID());await fs.writeFile(tmp,data);await fs.rename(tmp,path.join(folder,key))
}
async function garage(req,res){
 const send=(status,body)=>{res.writeHead(status,{'Cache-Control':'no-store','Content-Type':'application/json'});res.end(JSON.stringify(body))};
 if(req.method!=='POST')return send(405,{});
 try{
 let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>4096)return send(413,{})}
 const {room,secret,save}=JSON.parse(raw);
 if(!/^(river|hill|sun|w_[a-f0-9]{16})$/.test(room)||!/^[a-f0-9]{48}$/.test(secret))return send(400,{});
 const hash=createHash('sha256').update(room+'-'+secret).digest('hex'),key='garage-'+hash+'.json';
 let record=await read(key);
 if(!record){
  for(let slot=0;slot<48;slot++){
   const k='bay-'+room+'-'+slot+'.json';
   let claim=await read(k);
   if(!claim){try{await write(k,{hash},false);claim={hash}}catch{claim=await read(k);if(!claim)throw Error('claim')}}
   if(claim.hash!==hash)continue;
   record={id:hash.slice(0,20),slot,owned:[0],model:0,zone:'yard',x:10+slot*4.4,z:4,heading:0,rev:0};
   await write(key,record,false);break
  }
 }
 if(!record)return send(409,{full:true});
 if(save&&Number.isSafeInteger(save.rev)&&save.rev>record.rev){
  const {x,z,heading,zone,model,owned,rev}=save;
  if(![x,z,heading].every(Number.isFinite)||Math.max(Math.abs(x),Math.abs(z))>160000||!/^([a-z]ity[0-5]|yard|parking)$/.test(zone)||!Array.isArray(owned)||owned.length>6||!owned.includes(0)||!owned.includes(model)||!owned.every(n=>Number.isInteger(n)&&n>=0&&n<6))return send(400,{});
  Object.assign(record,{x,z,heading,zone,model,owned,rev});await write(key,record,true)
 }
 send(200,{record,cloud})
 }catch(e){send(503,{unavailable:true})}
}
module.exports={garage}
