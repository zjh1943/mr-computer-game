/* Literal original Too Cheap OLD art and inert source cues; no pack code executes. */
(function(root){
'use strict';
const clamp=x=>Math.max(0,Math.min(1,x));
const actorFlip=(configured,isPlayer)=>!!configured!==!!isPlayer;
function beatAt(t,m){let beat=0,time=0,bpm=m.track.bpm;for(const c of m.track.bpmChanges||[]){if(c.time>t)break;beat+=(c.time-time)*bpm/60;time=c.time;bpm=c.bpm;}return {beat:beat+Math.max(0,t-time)*bpm/60,bpm,beatStart:time+Math.floor(Math.max(0,t-time)*bpm/60)*60/bpm};}
function rolesAt(t,m){const roles={...m.track.initial};for(const e of m.track.events){if(e.time>t)break;if(e.character&&e.side)roles[e.side]=e.character;}return roles;}
function cameraSide(t,m){let side='dad';for(const s of m.track.sections){if(s.time>t)break;side=s.mustHitSection?'player':'dad';}return side;}
function animationFrame(conf,name,elapsed){const a=conf.animations[name]||conf.animations.idle||Object.values(conf.animations)[0];if(!a?.frames?.length)return null;const i=Math.floor(Math.max(0,elapsed)*a.fps);return {frame:a.frames[a.loop?i%a.frames.length:Math.min(i,a.frames.length-1)],animation:a};}
function spriteRect(conf,base){const r=conf.registration,u=r.sourceUnitsPerCellPixel*(conf.sourceScale||1),p=conf.sourcePosition||[0,0];return {x:base[0]+p[0]-r.originCell[0]*u,y:base[1]+p[1]-r.originCell[1]*u,width:conf.cell[0]*u,height:conf.cell[1]*u,mirrorCenterX:base[0]+p[0]+(conf.sourceInitialFrameSize?.[0]||0)*(conf.sourceScale||1)/2};}
function ease(x,name){x=clamp(x);if(name==='quartOut')return 1-(1-x)**4;if(name==='sineOut')return Math.sin(x*Math.PI/2);if(name==='quadIn')return x*x;if(name==='circOut')return Math.sqrt(1-(x-1)**2);if(name==='expoOut')return x===1?1:1-2**(-10*x);return x;}
function tween(t,start,duration,from,to,curve){return from+(to-from)*ease((t-start)/duration,curve);}
function sceneAt(t,m){
 const roles=rolesAt(t,m),side=cameraSide(t,m),base=side==='player'?m.stage.boyfriend:m.stage.opponent,a=m.characters[roles[side]],p=a.sourcePosition||[0,0],cp=a.sourceCameraPosition||[0,0],sz=a.sourceInitialFrameSize||[0,0],scale=a.sourceScale||1;
 // Psych camera anchor: midpoint, opponent+150/player-100, y-100,
 // plus the original Character JSON camera_position and stage offsets.
 const sc=side==='player'?m.stage.camera_boyfriend||[0,0]:m.stage.camera_opponent||[0,0];
 let cameraX=base[0]+p[0]+sz[0]*scale/2+(side==='player'?-100:150)+cp[0]+sc[0],cameraY=base[1]+p[1]+sz[1]*scale/2-100+cp[1]+sc[1];
 let zoom=m.stage.defaultZoom||.7;
 if(t<17.4545454545455){cameraX=750;cameraY=tween(t,0,10,-700,500,'sineOut');}
 const cues=(m.track.effectEvents||[]).filter(e=>e.kind==='cameraZoom').map(e=>({time:e.time,target:e.to,duration:e.duration,curve:e.easing}));
 for(const e of m.track.events){if(e.name==='Set Cam Zoom')cues.push({time:e.time,target:Number(e.value1),duration:Number(e.value2||0),curve:'circOut'});if(e.time<=t&&e.name==='Camera Follow Pos'&&e.value1!==''&&e.value2!==''){cameraX=Number(e.value1);cameraY=Number(e.value2);}}
 cues.sort((a,b)=>a.time-b.time);let active=null;
 for(const c of cues){if(c.time>t)break;if(active)zoom=active.duration?tween(c.time,active.time,active.duration,active.from,active.target,active.curve):active.target;active={...c,from:zoom};}
 if(active)zoom=active.duration?tween(t,active.time,active.duration,active.from,active.target,active.curve):active.target;
 let caption='',captionColor='FFFFFF',flash=0,angle=0;
 for(const e of m.track.captions||[]){if(e.time>t)break;caption=e.text;if(e.color)captionColor=e.color;}
 for(const e of m.track.effectEvents||[]){if(e.time>t)break;if(e.kind==='flash'&&t<e.time+e.duration)flash=Math.max(flash,1-ease((t-e.time)/e.duration,'expoOut'));if(e.kind==='hudBeatAngle')angle=e.enabled?e.intensity:0;}
 const beat=beatAt(t,m);angle*=Math.floor(beat.beat)%2===0?1:-1;angle*=1-ease((t-beat.beatStart)/(60/beat.bpm),'quartOut');
 return {roles,side,cameraX,cameraY,zoom,caption,captionColor,flash,hudAngle:angle,tint:'#A38888',beat};
}
function figureAnimation(figure,conf,t,m,side){
 const d=figure?.dataset||{},lane=Number(d.pose??-1),age=Math.max(0,t-Number(d.poseStart||0));
 if(conf.sourceCharacter==='temuexe_one')return {name:'dialogue',elapsed:t-(m.track.events.find(e=>e.character==='temu-original-temuexe_one')?.time||0)};
 if(lane>=0)return {name:d.sourceAnimation||'sing'+['LEFT','DOWN','UP','RIGHT'][lane],elapsed:age};
 if((d.specialAnimation||d.special)&&age<.6)return {name:d.specialAnimation||d.special,elapsed:age};
 const beat=beatAt(t,m),alternates=conf.idleDanceAlternates;
 return {name:alternates?alternates[Math.floor(beat.beat)%alternates.length]:'idle',elapsed:t-beat.beatStart};
}
async function loadImageResponse(path,environment=root){if(environment.DanceMusic?.loadLocalAudio)return environment.DanceMusic.loadLocalAudio(path,environment);try{const r=await environment.fetch(path);if(!r.ok)throw Error('Original Temu image HTTP'+r.status);return r;}catch(error){const r=await environment.caches?.match(path,{ignoreSearch:true});if(r?.ok)return r;throw error;}}
function mount({host,stage}){
 const canvas=document.createElement('canvas');canvas.className='dance-temu-source-canvas';canvas.setAttribute('aria-hidden','true');canvas.hidden=true;stage.append(canvas);stage.classList.add('dance-temu-source-surface');
 const ctx=canvas.getContext('2d'),buffer=document.createElement('canvas'),bctx=buffer.getContext('2d'),images=new Map();let disposed=false;
 function image(path){if(!path)return null;let entry=images.get(path);if(!entry){entry={image:null,status:'new',retryAt:0,attempts:0};images.set(path,entry);}if(entry.status==='ready')return entry.image;if(entry.status!=='loading'&&Date.now()>=entry.retryAt){entry.status='loading';entry.attempts++;(async()=>{let url;try{const response=await loadImageResponse(path),img=new Image(),ready=new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;});url=root.URL.createObjectURL(await response.blob());img.src=url;await ready;if(!disposed){entry.image=img;entry.status='ready';if(host.dataset.temuAssetError===path)delete host.dataset.temuAssetError;}}catch(error){entry.status='failed';entry.retryAt=Date.now()+Math.min(30000,1000*2**(entry.attempts-1));if(!disposed)host.dataset.temuAssetError=path;}finally{if(url)root.URL.revokeObjectURL(url);}})();}return null;}
 function drawActor(m,id,base,name,age,isPlayer,tint){const conf=m.characters[id],im=conf&&image(conf.image),sample=conf&&animationFrame(conf,name,age);if(!im||!sample)return;const [w,h]=conf.cell,rect=spriteRect(conf,base),sx=sample.frame%conf.columns*w,sy=Math.floor(sample.frame/conf.columns)*h;buffer.width=w;buffer.height=h;bctx.drawImage(im,sx,sy,w,h,0,0,w,h);if(tint){bctx.globalCompositeOperation='multiply';bctx.fillStyle=tint;bctx.fillRect(0,0,w,h);bctx.globalCompositeOperation='destination-in';bctx.drawImage(im,sx,sy,w,h,0,0,w,h);bctx.globalCompositeOperation='source-over';}ctx.save();if(actorFlip(conf.flip,isPlayer)){ctx.translate(rect.mirrorCenterX*2,0);ctx.scale(-1,1);}ctx.drawImage(buffer,rect.x,rect.y,rect.width,rect.height);ctx.restore();}
 function sync(song,t){if(disposed)return;const enabled=!!song?.originalTemu,m=root.DanceVideoData?.originalTemu;host.classList.toggle('dance-temu-original-stage',enabled);canvas.hidden=!enabled;if(!enabled||!m)return;t=Number.isFinite(t)?Math.max(0,t):0;for(const a of Object.values(m.characters))image(a.image);for(const l of Object.values(m.layers))image(l.image);
  const dpr=Math.min(root.devicePixelRatio||1,2),width=Math.max(1,stage.clientWidth),height=Math.max(1,stage.clientHeight);if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)){canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);}ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
  const fit=Math.max(width/1280,height/720),ox=(width-fit*1280)/2,oy=(height-fit*720)/2;ctx.setTransform(dpr*fit,0,0,dpr*fit,dpr*ox,dpr*oy);ctx.fillStyle='black';ctx.fillRect(0,0,1280,720);const state=sceneAt(t,m),scrollX=state.cameraX-640/state.zoom,scrollY=state.cameraY-360/state.zoom;
  for(const key of ['sky','hills','land','bodies']){const l=m.layers[key],im=image(l.image);if(!im)continue;ctx.drawImage(im,(l.position[0]-scrollX*l.scrollFactor[0])*state.zoom,(l.position[1]-scrollY*l.scrollFactor[1])*state.zoom,im.naturalWidth*l.scale[0]*state.zoom,im.naturalHeight*l.scale[1]*state.zoom);}
  ctx.save();ctx.translate(640,360);ctx.scale(state.zoom,state.zoom);ctx.translate(-state.cameraX,-state.cameraY);
  const gf=m.characters[state.roles.gf];if(gf){const a=figureAnimation(null,gf,t,m,'gf');drawActor(m,state.roles.gf,m.stage.girlfriend,a.name,a.elapsed,false,state.tint);}
  for(const side of ['dad','player']){const figure=host.querySelector(side==='player'?'.dance-player':'.dance-rival [data-role="dad"],.dance-rival[data-role="dad"]'),id=state.roles[side],conf=m.characters[id];if(!conf)continue;const a=figureAnimation(figure,conf,t,m,side);drawActor(m,id,side==='player'?m.stage.boyfriend:m.stage.opponent,a.name,a.elapsed,side==='player',state.tint);}ctx.restore();
  if(state.flash){ctx.globalAlpha=state.flash;ctx.fillStyle='#FF0000';ctx.fillRect(0,0,1280,720);ctx.globalAlpha=1;}
  if(state.caption){ctx.save();ctx.fillStyle=/^[0-9a-f]{6}$/i.test(state.captionColor)?'#'+state.captionColor:'#fff';ctx.strokeStyle='black';ctx.lineWidth=5;ctx.font='35px "Times New Roman",serif';ctx.textAlign='center';ctx.textBaseline='top';ctx.strokeText(state.caption,625,550,1250);ctx.fillText(state.caption,625,550,1250);ctx.restore();}
  // Only actual source bopangle events affect the arrow HUD; never the world.
  host.style.setProperty('--temu-hud-angle',state.hudAngle+'deg');
 }
 return {sync,dispose(){disposed=true;host.classList.remove('dance-temu-original-stage');host.style.removeProperty('--temu-hud-angle');stage.classList.remove('dance-temu-source-surface');canvas.remove();images.clear();}};
}
const api={mount,actorFlip,beatAt,rolesAt,cameraSide,animationFrame,spriteRect,sceneAt,figureAnimation,loadImageResponse};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DanceTemuStage=api;
})(typeof window!=='undefined'?window:globalThis);
