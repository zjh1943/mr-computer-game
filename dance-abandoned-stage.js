/* Abandoned: original creator PNG/XML, chart and inert source Lua port. */
(function(root){
 'use strict';
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),actorFlip=(configured,isPlayer)=>!!configured!==!!isPlayer;
 async function loadImageResponse(path,environment=root){
  if(environment.DanceMusic?.loadLocalAudio)return environment.DanceMusic.loadLocalAudio(path,environment);
  try{const response=await environment.fetch(path);if(!response.ok)throw Error('Original Abandoned asset HTTP '+response.status);return response;}
  catch(error){const response=await environment.caches?.match(path,{ignoreSearch:true});if(response?.ok)return response;throw error;}
 }
 function stepTime(step,m){let start=0,time=0,bpm=m.track.bpm;for(const c of m.track.bpmChanges||[]){if(c.step>step)break;start=c.step;time=c.time;bpm=c.bpm;}return time+(step-start)*60/bpm/4;}
 function characterAt(side,t,m){let id=m.track.initial[side];for(const e of m.track.events){if(e.time>t)break;if(e.name==='Change Character'&&e.side===side)id=e.character;}return id;}
 function cameraSide(t,m){let side='dad';for(const s of m.track.sections||[]){if(s.time>t)break;side=s.mustHitSection?'player':'dad';}return side;}
 function actorAnimationAt(tag,t,m){let result=null;for(const e of m.track.actorAnimationEvents||[]){if(e.time>t)break;if(e.actor===tag)result=e;}return result;}
 function animationFrame(conf,name,elapsed,overrides){const animation=conf.animations[name]||conf.animations.idle||Object.values(conf.animations)[0];if(!animation?.frames?.length)return null;const fps=overrides?.fps||animation.fps,loop=overrides?.loop??animation.loop,i=Math.floor(Math.max(0,elapsed)*fps);return {frame:animation.frames[loop?i%animation.frames.length:Math.min(i,animation.frames.length-1)],animation};}
 function spriteRect(conf,base,override){const r=conf.registration,s=override?.scale||[conf.sourceScale||1,conf.sourceScale||1],p=override?.position||conf.sourcePosition||[0,0],ux=r.sourceUnitsPerCellPixel*s[0],uy=r.sourceUnitsPerCellPixel*s[1];return {x:base[0]+p[0]-r.originCell[0]*ux,y:base[1]+p[1]-r.originCell[1]*uy,width:conf.cell[0]*ux,height:conf.cell[1]*uy};}
 function figureAnimation(figure,conf,t,m,side){
  const d=figure?.dataset||{},lane=Number(d.pose??-1),age=Math.max(0,t-Number(d.poseStart||0));
  // A chart note's existence cannot animate a missed/manual player note.
  if(lane>=0){const name=d.sourceAnimation||'sing'+['LEFT','DOWN','UP','RIGHT'][lane];return {name,elapsed:age};}
  let scripted=null;for(const e of m.track.events){if(e.time>t)break;if(e.name==='Change Character'&&e.side===side)scripted=null;if(e.name==='Play Animation'&&e.side===side)scripted=e;}
  if(scripted&&conf.animations[scripted.animation]){const a=conf.animations[scripted.animation],elapsed=t-scripted.time;if(a.loop||elapsed<a.frames.length/a.fps)return {name:scripted.animation,elapsed};}
  const special=d.specialAnimation||d.special;if(special&&conf.animations[special]){const a=conf.animations[special];if(age<a.frames.length/a.fps)return {name:special,elapsed:age};}
  return {name:'idle',elapsed:t%(2*60/m.track.bpm)};
 }
 function tweenValue(a,t){if(!a)return 0;const u=clamp((t-a.time)/Math.max(a.duration,1e-9));return a.from+(a.to-a.from)*(a.ease==='cubeOut'?1-Math.pow(1-u,3):u);}
 function zoomAt(t,m){let a={time:0,from:m.stages[m.track.initialStage].stage.defaultZoom,to:m.stages[m.track.initialStage].stage.defaultZoom,duration:0};for(const e of m.track.events){if(e.time>t)break;if(e.name==='infryzoom')a={time:e.time,from:tweenValue(a,e.time),to:Number(e.value1),duration:Number(e.value2),ease:'cubeOut'};}let zoom=tweenValue(a,t);
  // Original Add Camera Zoom increments; engine decay from Psych PlayState.
  for(const e of m.track.periodicCameraZoomEvents||[]){if(e.time>t)break;const age=t-e.time;if(age<3)zoom+=e.game*Math.exp(-3.125*age);}return zoom;
 }
 function overlayStates(t,m){
  const map=new Map();let order=0;
  for(const e of m.track.events){if(e.time>t)break;if(e.name!=='Image Fade In'&&e.name!=='Image Fade Out')continue;const key=e.value1.toLowerCase(),old=map.get(key),fadeIn=e.name==='Image Fade In';
   if(!fadeIn&&!old)continue;
   // Source Fade In creates/replaces that tag and resets alpha to zero.
   map.set(key,{key,time:e.time,from:fadeIn?0:tweenValue(old,e.time),to:fadeIn?1:0,duration:Number(e.value2),order:fadeIn?order++:old.order});
  }
  return [...map.values()].sort((a,b)=>a.order-b.order).map(a=>({...a,alpha:tweenValue(a,t),image:m.layers[a.key]?.image}));
 }
 function cameraTarget(t,m,side=cameraSide(t,m)){
  const stage=m.stages[m.track.initialStage].stage,id=characterAt(side,t,m),c=m.characters[id],base=stage[side==='player'?'boyfriend':'opponent'],scale=c.sourceScale||1,sz=c.sourceFrameSize||[0,0],pos=c.sourcePosition||[0,0],cp=c.sourceCameraPosition||[0,0];
  // Psych Engine moveCamera (original engine): graphic midpoint + role offset.
  let x=base[0]+pos[0]+sz[0]*scale/2+(side==='player'?-100:150)+(side==='player'?-cp[0]:cp[0]),y=base[1]+pos[1]+sz[1]*scale/2-100+cp[1],followX=true,followY=true;
  const defaultX=x,defaultY=y;for(const e of m.track.events){if(e.time>t)break;if(e.name==='Camera Follow Pos'){followX=e.value1==='';followY=e.value2==='';x=followX?defaultX:Number(e.value1);y=followY?defaultY:Number(e.value2);}}
  return {x,y,followX,followY,side};
 }
 function cameraSpeedAt(t,m){let speed=m.stages[m.track.initialStage].stage.camera_speed||1;const changes=[];for(const e of m.track.effectEvents||[]){const match=/setProperty\('cameraSpeed',\s*([\d.]+)\)/.exec(e.sourceLua);if(match)changes.push({time:e.time,speed:Number(match[1])});}for(const e of m.track.events)if(e.name==='Instant Camera Pos')changes.push({time:e.time,speed:e.value1==='true'?1000:2});changes.sort((a,b)=>a.time-b.time);for(const c of changes){if(c.time>t)break;speed=c.speed;}return speed;}
 function sceneAt(t,m){let phase=m.track.initialStage,phaseTime=0;for(const e of m.track.backgroundEvents){if(e.time>t)break;phase=e.phase;phaseTime=e.time;}let flash=0;for(const e of m.track.events){if(e.time>t)break;if(e.name==='flashwhite'&&t-e.time<.7)flash=.3*(1-clamp((t-e.time)/.7));}
  return {phase,phaseTime,overlays:overlayStates(t,m),zoom:zoomAt(t,m),camera:cameraTarget(t,m),cameraSpeed:cameraSpeedAt(t,m),flash};
 }
 function mount({host,stage,getSong,getTime}){
  const canvas=document.createElement('canvas');canvas.className='dance-abandoned-source-canvas';canvas.setAttribute('aria-hidden','true');canvas.hidden=true;stage.append(canvas);stage.classList.add('dance-abandoned-source-surface');
  const ctx=canvas.getContext('2d'),images=new Map();let disposed=false,lastSong=null,lastTime=null,camera=null,usedImages=new Set();
  function releaseImages(){for(const entry of images.values())if(entry.image)entry.image.src='';images.clear();}
  function image(path){if(!path)return null;usedImages.add(path);let entry=images.get(path);if(!entry){entry={status:'new',image:null,attempts:0,retryAt:0};images.set(path,entry);}if(entry.status==='ready')return entry.image;
   if(entry.status!=='loading'&&Date.now()>=entry.retryAt){entry.status='loading';entry.attempts++;(async()=>{let objectURL;try{const img=new Image(),ready=new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('Cannot decode original Abandoned asset '+path));});if(typeof root.fetch==='function'||root.caches){const response=await loadImageResponse(path);objectURL=root.URL.createObjectURL(await response.blob());img.src=objectURL;}else img.src=path;await ready;if(!disposed&&images.get(path)===entry){entry.image=img;entry.status='ready';if(host.dataset.abandonedAssetError===path)delete host.dataset.abandonedAssetError;}}catch(error){entry.status='failed';entry.retryAt=Date.now()+Math.min(30000,1000*2**(entry.attempts-1));if(!disposed&&images.get(path)===entry){host.dataset.abandonedAssetError=path;if(entry.attempts===1)root.console?.warn('Original Abandoned asset unavailable; retry enabled',path,error);}}finally{if(objectURL)root.URL.revokeObjectURL(objectURL);}})();}return null;
  }
  function drawActor(m,id,base,name,elapsed,options={}){
   const c=m.characters[id];if(!c)return;const im=image(c.image),sample=animationFrame(c,name,elapsed,options.animation);if(!im||!sample)return;const [cw,ch]=c.cell,rect=spriteRect(c,base,options.stage?{scale:options.scale,position:[0,0]}:undefined),offset=sample.animation.sourceOffsets||[0,0],s=options.stage?options.scale:[c.sourceScale||1,c.sourceScale||1];
   // Lua background sprites are plain FlxSprites, not Characters: remove the
   // Character config offset baked in the common atlas (Raddy PGH has one).
   if(options.stage){rect.x+=offset[0]*s[0];rect.y+=offset[1]*s[1];}
   const flip=options.stage?false:actorFlip(c.flip,!!options.isPlayer),pos=options.stage?[0,0]:c.sourcePosition||[0,0],frameWidth=c.sourceFrameSize?.[0]||0;
   ctx.save();if(flip){const pivot=frameWidth?base[0]+pos[0]+frameWidth*s[0]/2-offset[0]*s[0]:rect.x+rect.width/2;ctx.translate(2*pivot,0);ctx.scale(-1,1);}ctx.drawImage(im,sample.frame%c.columns*cw,Math.floor(sample.frame/c.columns)*ch,cw,ch,rect.x,rect.y,rect.width,rect.height);ctx.restore();
  }
  function sync(song,t){if(disposed)return;song=song||getSong?.();t=Number.isFinite(t)?t:Number(getTime?.()||0);const enabled=!!song?.originalAbandoned,m=root.DanceVideoData?.originalAbandoned;host.classList.toggle('dance-abandoned-original-stage',enabled);canvas.hidden=!enabled;if(!enabled||!m){lastSong=null;lastTime=null;camera=null;releaseImages();return;}
   // Source atlases are loaded only when their active phase draws them.
   // Inactive phases release their decoded images to bound phone memory.
   usedImages=new Set();
   const width=Math.max(1,stage.clientWidth),height=Math.max(1,stage.clientHeight),dpr=Math.min(root.devicePixelRatio||1,2);if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)){canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);}ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);const fit=Math.max(width/1280,height/720),ox=(width-fit*1280)/2,oy=(height-fit*720)/2;ctx.setTransform(dpr*fit,0,0,dpr*fit,dpr*ox,dpr*oy);ctx.fillStyle='#000';ctx.fillRect(0,0,1280,720);
   const state=sceneAt(t,m),player=host.querySelector('.dance-player'),dad=host.querySelector('.dance-rival [data-role="dad"],.dance-rival[data-role="dad"]'),figures={player,dad};
   const target=state.camera,figure=figures[target.side],id=characterAt(target.side,t,m),pose=figureAnimation(figure,m.characters[id],t,m,target.side),move={singLEFT:[-25,0],singRIGHT:[25,0],singUP:[0,-25],singDOWN:[0,25]}[pose.name]||[0,0];
   // camera.lua applies its directional25-unit follow even to forced camera pos.
   const desired={x:target.x+move[0],y:target.y+move[1]},dt=lastTime===null?0:Math.max(0,t-lastTime);
   if(!camera||lastSong!==song.id||t<lastTime||dt>.25)camera=desired;else{const follow=clamp(dt*2.4*state.cameraSpeed);camera.x+=(desired.x-camera.x)*follow;camera.y+=(desired.y-camera.y)*follow;}
   lastSong=song.id;lastTime=t;
   const covered=state.overlays.some(o=>(o.key==='black'||o.key==='white')&&o.alpha>=1);
   if(!covered){ctx.save();ctx.translate(640,360);ctx.scale(state.zoom,state.zoom);ctx.translate(-camera.x,-camera.y);
   const stageInfo=m.stages[state.phase];
   for(const layer of stageInfo.layers){if(layer.animated){const event=actorAnimationAt(layer.tag,t,m),name=event?.animation||layer.animation.packedAnimation,origin=event?.time??state.phaseTime;drawActor(m,layer.character,layer.position,name,t-origin,{stage:true,scale:layer.scale,animation:event||layer.animation});}
    else{const asset=m.layers[layer.sourceImage.toLowerCase()],im=image(asset?.image);if(im)ctx.drawImage(im,layer.position[0],layer.position[1],im.naturalWidth*layer.scale[0],im.naturalHeight*layer.scale[1]);}}
   const bases=m.stages[m.track.initialStage].stage;for(const side of ['dad','player']){const key=characterAt(side,t,m),conf=m.characters[key],anim=figureAnimation(figures[side],conf,t,m,side);drawActor(m,key,bases[side==='player'?'boyfriend':'opponent'],anim.name,anim.elapsed,{isPlayer:side==='player'});}
   ctx.restore();}
   // Images are actual original1280x720HUD overlays, in creation/display order.
   for(const overlay of state.overlays){if(overlay.alpha<=0||!overlay.image)continue;const im=image(overlay.image);if(im){ctx.globalAlpha=overlay.alpha;ctx.drawImage(im,0,0);}}ctx.globalAlpha=1;
   if(state.flash>0){ctx.save();ctx.globalAlpha=state.flash;ctx.globalCompositeOperation='lighter';ctx.fillStyle='white';ctx.fillRect(0,0,1280,720);ctx.restore();}
   for(const [path,entry] of images)if(!usedImages.has(path)){if(entry.image)entry.image.src='';images.delete(path);}
  }
  return {sync,dispose(){disposed=true;canvas.remove();releaseImages();host.classList.remove('dance-abandoned-original-stage');stage.classList.remove('dance-abandoned-source-surface');delete host.dataset.abandonedAssetError;}};
 }
 const api={mount,sceneAt,stepTime,characterAt,cameraSide,cameraTarget,cameraSpeedAt,actorAnimationAt,overlayStates,zoomAt,animationFrame,spriteRect,figureAnimation,actorFlip,loadImageResponse};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DanceAbandonedStage=api;
})(typeof window!=='undefined'?window:globalThis);
