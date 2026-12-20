const test = require('node:test');
const assert = require('node:assert/strict');
let api = {};
try { api = require('../../dance-source-video-stage.js'); } catch (error) { if (error.code !== 'MODULE_NOT_FOUND') throw error; }
test('atlas frame selection clamps times and resolves sheet cells without an independent clock',()=>{
 const spec={fps:15,columns:8,rows:8,cellWidth:640,cellHeight:360,frameCount:130};
 assert.deepEqual(api.atlasFrame(spec,65/15),{index:65,sheet:1,x:640,y:0,width:640,height:360,time:65/15});
 assert.equal(api.atlasFrame(spec,-1).index,0);assert.equal(api.atlasFrame(spec,100).index,129);
});
test('duet contains both performers using one full-frame transform', () => {
  assert.equal(typeof api.geometry, 'function');
  const g = api.geometry(1920, 1080, 1000, 1000);
  const rect=api.mapRect({x:0,y:0,width:1920,height:1080}, g);
  for(const [key,want] of Object.entries({x:0,y:218.75,width:1000,height:562.5})) assert.ok(Math.abs(rect[key]-want)<1e-9);
});
test('portrait cameras share scale while focusing opposite source quarters', () => {
  const left = api.geometry(1920,1080,500,1000,'left');
  const right = api.geometry(1920,1080,500,1000,'right');
  assert.equal(left.scale,right.scale);
  assert.equal(api.mapRect({x:480,y:540,width:0,height:0},left).x,250);
  assert.equal(api.mapRect({x:1440,y:540,width:0,height:0},right).x,250);
});
test('presented frame sampler retains its bitmap timestamp when native time advances', () => {
  const media = {currentTime:12,readyState:4};
  const sampler = api.createPresentedFrameSampler();
  assert.equal(api.mediaClock(media,undefined,2),10);
  sampler.present(9);
  assert.equal(sampler.time(media,2),7);
  media.currentTime=15;
  assert.equal(sampler.time(media,2),7);
  sampler.present(10.5);
  assert.equal(sampler.time(media,2),8.5);
  sampler.reset();
  assert.equal(sampler.time(media,2),13);
  assert.equal(api.mediaClock(media,1,2),0);
});
test('controlled source characters idle until judged performance, empty feedback does not activate them',()=>{
  const gate=api.createPerformanceGate();
  assert.equal(gate.idle('right',2,{duel:false}),true);
  assert.equal(gate.idle('left',2,{duel:false}),false);
  gate.feedback?.('right',1);
  assert.equal(gate.idle('right',2,{duel:false}),true);
  gate.performance('right',1,0,2);
  assert.equal(gate.idle('right',2.1,{duel:false}),false);
  assert.equal(gate.idle('right',2.4,{duel:false}),true);
  assert.equal(gate.idle('right',3,{mode:'watch',duel:true}),false);
  gate.performance('left',2,2,3);
  assert.equal(gate.idle('left',4,{duel:true}),false);
  gate.release('left',2,4);
  assert.equal(gate.idle('left',4,{duel:true}),true);
});
test('source camera registration interpolates motion and transforms idle photo coordinates',()=>{
  const frames=[{time:0,scale:1,x:10,y:20},{time:2,scale:2,x:30,y:40}];
  assert.deepEqual(api.cameraAt(frames,1),{scale:1.5,x:20,y:30});
  assert.deepEqual(api.cameraAt(frames,-1),{scale:1,x:10,y:20});
  assert.deepEqual(api.registeredRect({x:50,y:60,width:100,height:80},{scale:1,x:10,y:20},api.cameraAt(frames,1)),{x:80,y:90,width:150,height:120});
});

// Browser primitives are isolated here; the session lifecycle under test is real.
function mediaFixture(options={}){
  const videos=[],children=[],canvases=[],images=[];
  const host={clientWidth:1000,clientHeight:1000,classList:{toggle(){},remove(){}},appendChild(element){children.push(element);}};
  const doc={createElement(tag){
    if(tag==='canvas'){
      const calls=[],ctx=new Proxy({calls},{get(target,key){if(key in target)return target[key];return (...args)=>calls.push({method:key,args,composite:target.globalCompositeOperation});}});
      const canvas={setAttribute(){},getContext(){return ctx;},remove(){},dataset:{},ctx,width:0,height:0};canvases.push(canvas);return canvas;
    }
    if(tag==='img'){const image={set src(file){this.file=file;if(options.images!=='manual')queueMicrotask(()=>options.images==='success'?this.onload():this.onerror());}};images.push(image);return image;}
    assert(['video','audio'].includes(tag));
    const listeners=new Map();
    const styles=new Map();
    const video={tag,paused:true,readyState:options.readyState||0,videoWidth:1920,videoHeight:1080,currentTime:0,duration:20,playCalls:0,loadCalls:0,pauseCalls:0,removed:false,
      style:{setProperty(key,value){styles.set(key,value);},getPropertyValue(key){return styles.get(key);}},
      requestVideoFrameCallback(callback){this.frameCallback=callback;return 1;},cancelVideoFrameCallback(){this.frameCallback=null;},
      setAttribute(){},removeAttribute(name){delete this[name];},
      addEventListener(name,callback){if(!listeners.has(name))listeners.set(name,new Set());listeners.get(name).add(callback);},
      removeEventListener(name,callback){listeners.get(name)?.delete(callback);},
      emit(name){for(const fn of [...(listeners.get(name)||[])])fn();},
      play(){this.playCalls++;this.paused=false;this.emit('playing');return Promise.resolve();},
      load(){this.loadCalls++;},pause(){this.pauseCalls++;this.paused=true;this.emit('pause');},
      remove(){this.removed=true;},listenerCount(){return [...listeners.values()].reduce((sum,set)=>sum+set.size,0);}
    };
    videos.push(video);return video;
  }};
  host.ownerDocument=doc;
  return {videos,children,canvases,images,stage:api.mount({host})};
}
test('stop during pending metadata prevents late play and unloads the sole decoder',async()=>{
  const {stage,videos}=mediaFixture();
  const pending=stage.open({sourcePlayback:{file:'./source.mp4'}});
  const video=videos[0];
  assert.equal(videos.length,1);
  stage.stop();
  video.readyState=1;video.emit('loadedmetadata');
  await pending;
  assert.equal(video.playCalls,0);
  assert.equal(video.src,undefined);
  assert.equal(video.removed,true);
  assert.equal(video.loadCalls,2);
  assert.equal(video.listenerCount(),0);
  stage.dispose();
});
test('waiting reports buffering while a stalled network event alone leaves playback state intact',async()=>{
  const {stage,videos}=mediaFixture(),states=[];
  const pending=stage.open({sourcePlayback:{file:'./source.mp4'}},{state:value=>states.push(value)});
  videos[0].emit('playing');videos[0].emit('stalled');
  assert.deepEqual(states,[1]);
  videos[0].emit('waiting');
  assert.deepEqual(states,[1,3]);
  stage.stop();await pending;
  videos[0].emit('playing');assert.deepEqual(states,[1,3]);
  stage.dispose();
});
test('missing source idle image surfaces its filename and unloads before playback',async()=>{
  const {stage,videos}=mediaFixture(),errors=[];
  const pending=stage.open({sourcePlayback:{file:'./source.mp4',idleSegments:[{verifiedSourceFrame:true,side:'right',file:'./missing-idle.png',rect:{x:0,y:0,width:10,height:10}}]}},{error:message=>errors.push(message)});
  const video=videos[0];video.readyState=1;video.emit('loadedmetadata');
  await pending;
  assert.equal(errors.length,1);assert.match(errors[0],/missing-idle\.png/);
  assert.equal(video.playCalls,0);assert.equal(video.removed,true);assert.equal(video.src,undefined);assert.equal(video.listenerCount(),0);
  stage.dispose();
});
test('one native audio clock captures shared source bitmap once per changed time and preserves it on stop',async()=>{
  const {stage,videos,canvases,children}=mediaFixture({readyState:2});
  const pending=stage.open({sourcePlayback:{file:'./source.mp4'}});
  await new Promise(resolve=>setImmediate(resolve));
  const video=videos[0];assert.equal(video.playCalls,0,'metadata/one decoded frame must not start audio before canplay');video.readyState=3;video.emit('canplay');
  const wrapper=await pending,surface=canvases[0],snapshot=canvases[1];
  assert.equal(videos.length,1);assert(children.includes(video));
  assert.equal(video.playCalls,1);
  assert.equal(snapshot.ctx.calls.filter(c=>c.method==='drawImage').length,1);
  assert.equal(surface.ctx.calls.filter(c=>c.method==='drawImage').length,1);
  assert.equal(surface.ctx.calls.find(c=>c.method==='drawImage').args[0],snapshot);
  assert.equal(surface.ctx.calls.find(c=>c.method==='drawImage').args[2],218.75);
  video.currentTime=5;stage.sync({score:20});
  assert.equal(wrapper.getCurrentTime(),5);
  assert.equal(snapshot.ctx.calls.filter(c=>c.method==='drawImage').length,2);
  assert.equal(surface.ctx.calls.filter(c=>c.method==='drawImage').length,2);
  stage.sync({score:21});
  assert.equal(snapshot.ctx.calls.filter(c=>c.method==='drawImage').length,2);
  assert.equal(surface.ctx.calls.filter(c=>c.method==='drawImage').length,3);
  assert.equal(surface.dataset.sourceTime,'5');
  for(const call of surface.ctx.calls.filter(c=>c.method==='drawImage'))assert.equal(call.args[0],snapshot);
  for(const call of snapshot.ctx.calls.filter(c=>c.method==='drawImage'))assert.equal(call.args[0],video);
  stage.stop();
  const frozen=surface.ctx.calls.filter(c=>c.method==='drawImage');
  assert.equal(frozen.length,4);assert.equal(frozen.at(-1).args[0],snapshot);
  assert.equal(video.src,undefined);assert.equal(video.removed,true);assert.equal(video.listenerCount(),0);
  stage.sync({score:22});assert.equal(surface.ctx.calls.filter(c=>c.method==='drawImage').length,4);
  stage.dispose();
});
test('paused native media time freezes source capture and action expiry',async()=>{
  const {stage,videos,canvases}=mediaFixture({readyState:3});
  const wrapper=await stage.open({sourcePlayback:{file:'./source.mp4'}});
  const video=videos[0],surface=canvases[0],snapshot=canvases[1];
  video.currentTime=2;stage.sync({duel:true});stage.performance('right',0,.5);
  video.pause();
  const captureCount=snapshot.ctx.calls.filter(c=>c.method==='drawImage').length;
  for(let i=0;i<10;i++)stage.sync({score:i});
  assert.equal(wrapper.getCurrentTime(),2);assert.equal(surface.dataset.sourceTime,'2');
  assert.equal(surface.dataset.performanceRight,'perform');
  assert.equal(snapshot.ctx.calls.filter(c=>c.method==='drawImage').length,captureCount);
  video.currentTime=2.6;stage.sync({});
  assert.equal(wrapper.getCurrentTime(),2.6);assert.equal(surface.dataset.performanceRight,'idle');
  assert.equal(snapshot.ctx.calls.filter(c=>c.method==='drawImage').length,captureCount+1);
  stage.dispose();
});
const atlasSong=()=>({audioFile:'./original.m4a',sourcePlayback:{audioFile:'./original.m4a',frameAtlas:{fps:15,columns:8,rows:8,cellWidth:640,cellHeight:360,sourceWidth:854,sourceHeight:480,frameCount:320,files:['0.webp','1.webp','2.webp','3.webp','4.webp']}}});
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('atlas backend uses one audio clock, bounds drift and pauses across an undecoded sheet then resumes',async()=>{
 const {stage,videos,images,canvases}=mediaFixture({readyState:3,images:'manual'}),states=[];
 const pending=stage.open(atlasSong(),{state:value=>states.push(value)});await flush();
 assert.equal(videos.length,1);const audio=videos[0];assert.equal(audio.tag,'audio');assert.equal(audio.src,'./original.m4a');assert.equal(audio.playCalls,0);
 assert.deepEqual(images.map(image=>image.file),['0.webp','1.webp']);images[0].onload();images[1].onload();const wrapper=await pending;
 audio.currentTime=4.31;stage.sync({});
 const surface=canvases[0];assert.equal(surface.dataset.frameIndex,'64');assert.equal(wrapper.getCurrentTime(),4.31);assert.ok(Number(surface.dataset.clockDrift)>=0&&Number(surface.dataset.clockDrift)<1/15);
 assert.equal(images[2].file,'2.webp');
 audio.currentTime=8.55;stage.sync({});assert.equal(audio.paused,true);assert.equal(states.at(-1),3);assert.equal(audio.playCalls,1);
 stage.sync({});assert.equal(images.filter(image=>image.file==='2.webp').length,1);
 images[2].onload();await flush();assert.equal(audio.playCalls,2);assert.equal(audio.paused,false);assert.equal(surface.dataset.frameIndex,'128');
 const before=canvases[1].ctx.calls.filter(c=>c.method==='drawImage').length;
 audio.pause();for(let i=0;i<5;i++)stage.sync({});assert.equal(wrapper.getCurrentTime(),8.55);assert.equal(canvases[1].ctx.calls.filter(c=>c.method==='drawImage').length,before);
 stage.dispose();
});
test('stopping an atlas load prevents late image completion from restarting audio',async()=>{
 const {stage,videos,images}=mediaFixture({readyState:3,images:'manual'});
 const pending=stage.open(atlasSong());await flush();images[0].onload();images[1].onload();await pending;
 const audio=videos[0];audio.currentTime=9;stage.sync({});assert.equal(audio.paused,true);
 const lateLoad=images.find(image=>image.file==='2.webp').onload;stage.stop();lateLoad();await flush();
 assert.equal(audio.playCalls,1);assert.equal(audio.src,undefined);assert.equal(audio.removed,true);assert.equal(audio.listenerCount(),0);stage.dispose();
});
test('stop resolves an open waiting for initial atlas images without any late playback',async()=>{
 const {stage,videos}=mediaFixture({readyState:3,images:'manual'});
 const pending=stage.open(atlasSong());await flush();stage.stop();await pending;
 assert.equal(videos[0].playCalls,0);assert.equal(videos[0].removed,true);stage.dispose();
});
test('atlas cache stays bounded to previous current and next sheets during a whole song',async()=>{
 const {stage,videos,canvases}=mediaFixture({readyState:3,images:'success'});
 await stage.open(atlasSong());
 for(const time of [4.3,8.6,12.9,17.1]){videos[0].currentTime=time;stage.sync({});await flush();stage.sync({});assert.ok(Number(canvases[0].dataset.atlasCacheSize)<=3);}
 assert.equal(canvases[0].dataset.frameIndex,'256');stage.dispose();
});
