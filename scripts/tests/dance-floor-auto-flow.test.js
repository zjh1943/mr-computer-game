const test=require('node:test'),assert=require('node:assert/strict'),floor=require('../../dance-floor.js');
for(const cropped of [false,true,'unavailable'])test(cropped==='unavailable'?'camera starts the song even when pose recognition cannot load':cropped?'cropped lower legs start the song with estimated contacts':'recognized ground and feet start the selected song once and draw its falling notes',async()=>{
 let frame,worker,starts=0,arrows=0;
 class Element{
  constructor(){this.children=[];this.nodes=new Map();this.dataset={};this.options=[];this.value='';this.classList={toggle(){}};this.clientWidth=1000;this.clientHeight=600;this.readyState=2;this.videoWidth=640;this.videoHeight=480;this.currentTime=0;}
  append(...n){this.children.push(...n);}querySelector(s){if(!this.nodes.has(s))this.nodes.set(s,new Element());return this.nodes.get(s);}
  getContext(){return new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})},{get:(o,k)=>o[k]||(()=>{}),set:()=>true});}
  setAttribute(){}async play(){}pause(){}remove(){}
 }
 const globals={document:{hidden:false,baseURI:'http://localhost/',createElement:()=>new Element(),addEventListener(){},removeEventListener(){}},
  window:{addEventListener(){},removeEventListener(){}},navigator:{mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop(){}}]})}},
  requestAnimationFrame:fn=>(frame=fn,1),cancelAnimationFrame(){},createImageBitmap:async()=>({close(){}})};
 const saved=Object.fromEntries(Object.keys(globals).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 try{
  for(const [k,v] of Object.entries(globals))Object.defineProperty(globalThis,k,{configurable:true,value:v});
  const host=new Element(),stage=new Element(),state={running:false,time:0,right:[{time:1,lane:2}],score:0};
  const landmarks=Array.from({length:33},()=>({x:.5,y:.8,visibility:0}));
  for(const i of [27,29,31])landmarks[i]={x:.42,y:.82,visibility:1};
  for(const i of [28,30,32])landmarks[i]={x:.58,y:.85,visibility:1};
  if(cropped){
   for(const i of [27,28,29,30,31,32])landmarks[i].visibility=0;
   for(const [id,x] of [[0,.42],[1,.58]]){
    landmarks[23+id]={x,y:.5,visibility:1};landmarks[25+id]={x,y:.78,visibility:1};
   }
  }
  const api=floor.mount({host,stage,getLayout:()=> 'desktop',getState:()=>state,hit(){},release(){},onMode(){},
   drawArrow(){arrows++;},loadTracker:async()=>{if(cropped==='unavailable')throw Error('model unavailable');return {detectForVideo:()=>({landmarks:[landmarks]}),close(){}};},
   createGroundWorker:()=>worker={terminate(){},postMessage(){if(!cropped)this.onmessage({data:{type:'ground',width:20,height:20,mask:new Uint8Array(400).fill(1)}});}},
   start:()=>{starts++;state.running=true;}});
  api.enter(()=>{starts++;state.running=true;});
  const panel=host.children[1];await panel.querySelector('[data-action=camera]').onclick();
  for(const now of [4000,4100,5500,5600,6100,6200]){stage.children.find(n=>n.className==='dance-floor-camera-source').currentTime=now/1000;frame(now);await new Promise(setImmediate);}
  assert.equal(starts,1);assert.equal(api.enabled,true);assert.equal(panel.hidden,true);
  const before=arrows;frame(5700);assert.ok(arrows>=before+5);
  api.dispose();
 }finally{for(const [k,d] of Object.entries(saved))if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}
});
