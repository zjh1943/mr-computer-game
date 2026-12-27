/* Complete, dedicated offline storage for the Sprunki dance entry. */
const PACK_CACHE='sprunki-dance-offline-20261226-native-animations',READY_PATH='/__dance_offline_ready';
function cacheKey(value){return new URL(value,'https://offline.invalid').pathname;}
async function rangeResponse(response,header){const match=/^bytes=(\d*)-(\d*)$/.exec(header||'');if(!match)return response;const bytes=await response.arrayBuffer(),size=bytes.byteLength;let start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2])),end=match[1]?(match[2]?Number(match[2]):size-1):size-1;if(start>=size||start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});end=Math.min(end,size-1);const headers=new Headers(response.headers);headers.delete('Content-Encoding');headers.set('Content-Range',`bytes ${start}-${end}/${size}`);headers.set('Content-Length',String(end-start+1));headers.set('Accept-Ranges','bytes');return new Response(bytes.slice(start,end+1),{status:206,headers});}
if(typeof module!=='undefined')module.exports={cacheKey,rangeResponse};
if(typeof self!=='undefined'&&self.addEventListener&&!self.SPRUNKI_RANGE_ONLY){
let saving=null,simulateOffline=false;
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
async function completeStatus(cache){const marker=await cache.match(READY_PATH);if(!marker)return null;const data=await marker.json();if(!data.assets)return null;const present=new Set((await cache.keys()).map(r=>cacheKey(r.url)));return data.assets.every(p=>present.has(cacheKey(p)))?data:null;}
async function savePack(port){const cache=await caches.open(PACK_CACHE),ready=await completeStatus(cache);if(ready){port.postMessage({type:'complete',...ready});return;}
 const response=await fetch('/dance-offline-manifest.json',{cache:'reload'});if(!response.ok)throw Error('离线清单读取失败');const manifest=await response.json();let done=0,next=0;const paths=manifest.assets;
 const previousNames=[...new Set((await caches.keys()).filter(name=>name.startsWith('sprunki-dance-offline-')&&name!==PACK_CACHE))];
 const previous=await Promise.all(previousNames.map(name=>caches.open(name)));
 const worker=async()=>{while(next<paths.length){const path=paths[next++];if(!(await cache.match(path))){let r;if(path.startsWith('/assets/'))for(const old of previous){r=await old.match(path);if(r)break;}if(!r)r=await fetch(path,{cache:'reload'});if(!r.ok||r.status===206)throw Error('资源保存失败：'+path);await cache.put(path,r);}done++;port.postMessage({type:'progress',done,total:paths.length,bytes:manifest.bytes});}};
 await Promise.all([worker(),worker(),worker()]);const status={version:manifest.version,songs:manifest.songs,total:paths.length,bytes:manifest.bytes,assets:paths};await cache.put(READY_PATH,new Response(JSON.stringify(status)));await Promise.allSettled(previousNames.map(name=>caches.delete(name)));port.postMessage({type:'complete',...status});
}
self.addEventListener('message',event=>{const port=event.ports?.[0];if(!port)return;const data=event.data||{};
 if(data.type==='DANCE_STATUS'){event.waitUntil((async()=>{const c=await caches.open(PACK_CACHE),data=await completeStatus(c);port.postMessage(data?{type:'complete',...data}:{type:'missing'});})());}
 if(data.type==='DANCE_SAVE'){if(saving){port.postMessage({type:'error',message:'另一窗口正在保存，请稍后重试'});return;}saving=savePack(port).catch(error=>port.postMessage({type:'error',message:error.message})).finally(()=>saving=null);event.waitUntil(saving);}
 // Local QA can deny network without changing the user's Wi-Fi or browser settings.
 if(data.type==='DANCE_TEST_OFFLINE'&&['localhost','127.0.0.1'].includes(self.location.hostname)){simulateOffline=!!data.enabled;port.postMessage({type:'test',enabled:simulateOffline});}
});
self.addEventListener('fetch',event=>{const u=new URL(event.request.url);if(event.request.method!=='GET'||u.origin!==self.location.origin)return;
 event.respondWith((async()=>{const c=await caches.open(PACK_CACHE),key=cacheKey(u.href),cached=await c.match(key);if(event.request.headers.has('range')&&cached)return rangeResponse(cached,event.request.headers.get('range'));
  try{if(simulateOffline)throw Error('Local offline simulation');const r=await fetch(event.request);if(r.ok&&r.status!==206){await c.put(key,r.clone());}return r;}catch(error){if(cached)return cached;if(event.request.mode==='navigate')return new Response('离线资源尚未保存完整，请联网打开游戏并完成“保存离线资源”。',{status:503,headers:{'Content-Type':'text/plain;charset=utf-8'}});throw error;}
 })());
});}
