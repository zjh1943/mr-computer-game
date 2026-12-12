/* Dance or Die: original JSON chart and retained Lua scripts, never evaluated. */
(function(root){
  'use strict';
  const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  const actorFlip=(configured,isPlayer)=>!!configured!==!!isPlayer;
  const ease=(x,name)=>{x=clamp(x);return name==='quadOut'?1-(1-x)**2:name==='quadIn'?x*x:name==='circOut'?Math.sqrt(1-(x-1)**2):name==='sineOut'?Math.sin(x*Math.PI/2):name==='expoOut'?x===1?1:1-2**(-10*x):name==='quadInOut'?x<.5?2*x*x:1-(-2*x+2)**2/2:name==='backOut'?1+2.70158*(x-1)**3+1.70158*(x-1)**2:x;};
  const tween=(t,start,duration,from,to,kind)=>from+(to-from)*ease((t-start)/Math.max(.00001,duration),kind);
  function rand(seed,index){let x=(seed+Math.imul(index+1,0x9e3779b9))|0;x=Math.imul(x^(x>>>16),0x21f0aaad);x=Math.imul(x^(x>>>15),0x735a2d97);return ((x^(x>>>15))>>>0)/4294967296;}
  function makeParticles(seed){return Array.from({length:170},(_,i)=>{const front=i>=120,min=front?.4:.1,max=front?.8:.3,scale=min+(max-min)*rand(seed,i*4+2);return {front,x:-1500+Math.floor(5001*rand(seed,i*4)),y:-1000+Math.floor(3001*rand(seed,i*4+1)),scale,alpha:(front?.4:.3)+(front?.6:.5)*rand(seed,i*4+3),scroll:scale*.5};});}
  function sceneAt(t,m){
    const track=m.track,beat=60/track.bpm,beatIndex=Math.floor(Math.max(0,t)/beat),beatAge=Math.max(0,t)-beatIndex*beat;
    let phase='source-stage';for(const event of track.backgroundEvents||[]){if(event.time>t)break;phase=event.phase;}
    const actors={player:{character:track.initial.player,x:m.stage.boyfriend[0],y:m.stage.boyfriend[1],visible:true},dad:{character:track.initial.dad,x:m.stage.opponent[0],y:m.stage.opponent[1],visible:true}};
    for(const event of track.events||[]){if(event.time>t)break;if(event.character&&actors[event.side])actors[event.side].character=event.character;}
    for(const event of track.effectEvents||[]){
      if(event.time>t)break;const actor=actors[event.side];
      if(event.kind==='actorVisibility'&&actor)actor.visible=event.visible;
      if(event.kind==='actorPosition'&&actor&&Number.isFinite(event.x))actor.x=event.x;
      if(event.kind==='entrance'&&actor){const axis=event.axis,base=axis==='x'?m.stage[event.side==='player'?'boyfriend':'opponent'][0]:m.stage[event.side==='player'?'boyfriend':'opponent'][1];
        // perfect ending.lua uses floor(time/stepCrochet), not an invented beat.
        const start=event.time===93.28?Math.floor(event.time/beat*4)*beat/4:event.time;
        actor[axis]=tween(t,start,event.duration,event.fromY??base+(event.fromOffset||0),event.toY??base+(event.toOffset||0),event.easing);
      }
    }
    // prueba.lua's positional intervals override the earlier completed intro tween.
    for(const event of track.effectEvents||[])if(event.kind==='actorPosition'&&event.time<=t)actors[event.side].x=event.x;
    const bounce=(t>=13.76&&t<79.93)||(t>=93.18&&t<108.43);
    if(bounce&&beatIndex>0){const y=-35*(1-ease(beatAge/.25,'quadIn'));for(const actor of Object.values(actors))actor.y+=y;}
    let zoom=m.stage.defaultZoom;
    for(const event of track.events||[]){if(event.time>t)break;if(event.name==='Zoom Camera'||event.name==='Set Cam Zoom')zoom=Number(event.value1)||zoom;}
    let section=track.sections?.[0];for(const s of track.sections||[]){if(s.time>t)break;section=s;}
    const focusSide=section?.mustHitSection?'player':'dad',focus=actors[focusSide],conf=m.characters[focus.character],size=conf.sourceInitialFrameSize||[0,0],offset=conf.sourceCameraPosition||[0,0],position=conf.sourcePosition||[0,0],scale=conf.sourceScale||1;
    // Psych Engine's original moveCamera offsets, plus original character/stage arrays.
    // The engine chooses its section framing from stage/character registration;
    // do not attach the camera to a Lua entrance/bounce and cancel that motion.
    const cameraBase=m.stage[focusSide==='player'?'boyfriend':'opponent'];
    const camera=[cameraBase[0]+position[0]+size[0]*scale/2+(focusSide==='player'?-100:150)+(focusSide==='player'?-offset[0]:offset[0]),cameraBase[1]+position[1]+size[1]*scale/2-100+offset[1]];
    const extras=[];
    if(t>=66.67&&t<79.93)for(const actor of m.backgroundActors||[]){const front=actor.id.includes('Front');if(!front&&t>=73.04)continue;
      let y=tween(t,66.67,.4,actor.position[1],front?450:330,'circOut');
      if(t>=67.15)y-=(front?20:15)*(1-ease(beatAge/.15,'sineOut'));
      extras.push({...actor,position:[actor.position[0],y],scale:[!front&&t>=67.15?.85-.05*clamp(beatAge/.15):.8,.8],front});}
    let flash=0,imageFlash=null,redVignette=0;
    for(const event of track.events||[]){if(event.time>t)break;const age=t-event.time;
      if(event.name==='Flash')flash=Math.max(flash,1-clamp(age/(Number(event.value1)||.9)));
      if(event.name==='Image Flash'&&age<(Number(event.value2)||0)+.3)imageFlash={image:event.value1,alpha:1-clamp((age-(Number(event.value2)||0))/.3)};
      if(event.name==='RedVG')redVignette=1-ease(age/(Number(event.value2)||.9),'quadInOut');}
    const endingBlack=t>=106.43;if(endingBlack)flash=Math.max(flash,1-clamp((t-106.43)/.5));
    let shape=null;
    if(t>=81.96&&t<90){
      if(t<86.19)shape={asset:'cuadrado_hueco',y:tween(t,81.96,.7,1200,102,'expoOut'),angle:t<85.89?0:tween(t,85.89,.5,0,360,'quadInOut'),alpha:1};
      else if(t<87.12)shape={asset:'circulo_blanco',y:tween(t,86.71,.3,102,50,'quadOut'),angle:0,alpha:1-clamp((t-86.71)/.3)};
      else if(t<88.35)shape={asset:'cuadrado_hueco',y:102,angle:tween(t,87.12,1,360,720,'expoOut'),alpha:1};
      else shape={asset:'hexagono_blanco',y:102,angle:0,alpha:1};
    }
    return {phase,actors,extras,zoom,camera,beat,beatIndex,beatAge,flash,imageFlash,redVignette,endingBlack,shape,
      bands:t>=13.76&&t<79.93,particles:t>=40.47&&t<=53.42,columns:(t>=40.47&&t<=53.42)||(t>=93.18&&t<=106.43),
      tint:phase==='white-black-silhouettes'?'#000000':phase==='black-white-silhouettes'?'#ffffff':null};
  }
  function frameAt(conf,name,elapsed,hold=0){
    const animation=conf.animations[name]||conf.animations.idle||Object.values(conf.animations)[0];if(!animation?.frames?.length)return null;
    let index=Math.floor(Math.max(0,elapsed)*animation.fps);
    // holdFix.lua resets an active sustain after source frame index one.
    if(hold>elapsed&&name.startsWith('sing')&&animation.frames.length>2)index%=2;
    else index=animation.loop?index%animation.frames.length:Math.min(index,animation.frames.length-1);
    return {frame:animation.frames[index],index,animation};
  }
  async function loadImageResponse(path,environment=root){
    if(environment.DanceMusic?.loadLocalAudio)return environment.DanceMusic.loadLocalAudio(path,environment);
    try{const r=await environment.fetch(path);if(!r.ok)throw Error('Source image HTTP '+r.status);return r;}
    catch(error){const cached=await environment.caches?.match(path,{ignoreSearch:true});if(cached?.ok)return cached;throw error;}
  }
  function mount({host,stage}){
    const canvas=document.createElement('canvas');canvas.className='dance-or-die-source-canvas';canvas.setAttribute('aria-hidden','true');stage.append(canvas);stage.classList.add('dance-or-die-source-surface');
    const ctx=canvas.getContext('2d'),scratch=document.createElement('canvas'),sctx=scratch.getContext('2d'),images=new Map(),seed=Math.floor(Math.random()*0x7fffffff),particles=makeParticles(seed);let disposed=false;
    const base='./assets/dance-video/original-dance-or-die/layers/';
    function image(path){if(!path)return null;let entry=images.get(path);if(!entry){entry={status:'new',tries:0,retry:0};images.set(path,entry);}if(entry.status==='ready')return entry.image;
      if(entry.status!=='loading'&&Date.now()>=entry.retry){entry.status='loading';entry.tries++;(async()=>{let url;try{const im=new Image(),ready=new Promise((resolve,reject)=>{im.onload=resolve;im.onerror=()=>reject(Error('Source image decoding failed: '+path));});
        if(root.fetch||root.caches){const response=await loadImageResponse(path);url=root.URL.createObjectURL(await response.blob());im.src=url;}else im.src=path;await ready;
        if(!disposed){entry.image=im;entry.status='ready';if(host.dataset.danceOrDieAssetError===path)delete host.dataset.danceOrDieAssetError;}}
        catch(error){entry.status='failed';entry.retry=Date.now()+Math.min(30000,1000*2**(entry.tries-1));if(!disposed){host.dataset.danceOrDieAssetError=path;if(entry.tries===1)root.console?.warn('Dance or Die source image unavailable; will retry',path,error);}}
        finally{if(url)root.URL.revokeObjectURL(url);}})();}return null;}
    function colored(im,sx,sy,sw,sh,tint){if(!tint)return {im,sx,sy};scratch.width=sw;scratch.height=sh;sctx.drawImage(im,sx,sy,sw,sh,0,0,sw,sh);
      // WBG.lua applies +/-255 offsets, yielding solid black/white silhouettes.
      sctx.globalCompositeOperation='source-in';sctx.fillStyle=tint;sctx.fillRect(0,0,sw,sh);sctx.globalCompositeOperation='source-over';return {im:scratch,sx:0,sy:0};}
    function texture(path,x,y,sx=1,sy=sx,alpha=1,angle=0,tint=null){const im=image(path);if(!im||alpha<=0)return;const sample=colored(im,0,0,im.naturalWidth,im.naturalHeight,tint);ctx.save();ctx.globalAlpha=alpha;
      if(angle){ctx.translate(x+im.naturalWidth*sx/2,y+im.naturalHeight*sy/2);ctx.rotate(angle*Math.PI/180);x=-im.naturalWidth*sx/2;y=-im.naturalHeight*sy/2;}
      ctx.drawImage(sample.im,sample.sx,sample.sy,im.naturalWidth,im.naturalHeight,x,y,im.naturalWidth*sx,im.naturalHeight*sy);ctx.restore();}
    function animate(figure,role,actor,m,t,state){
      const conf=m.characters[actor.character],data=figure?.dataset||{},lane=Number(data.pose??-1),started=Number(data.poseStart||0),age=Math.max(0,t-started),beat=state.beat;
      const alternates=conf.idleDanceAlternates,idle=role==='dad'&&t>=66.67808219178089?'idle-alt':alternates?.[state.beatIndex%alternates.length]||'idle';
      const idleElapsed=alternates?state.beatAge:conf.animations[idle]?.loop?t:t%(2*beat);
      let name=lane>=0?(data.sourceAnimation||'sing'+['LEFT','DOWN','UP','RIGHT'][lane]):idle,elapsed=lane>=0?age:idleElapsed;
      // No Animation is an original chart instruction, including during manual play.
      const head=(m.track.notes||[]).find(n=>n.side===role&&n.lane===lane&&Math.abs(n.time-started)<.12);
      if(head?.animate===false){name=idle;elapsed=idleElapsed;}
      let scripted;
      for(const event of m.track.events||[]){if(event.time>t)break;if(event.side===role&&event.name==='Play Animation')scripted=event;}
      if(scripted&&scripted.time>=started&&conf.animations[scripted.animation]&&(conf.animations[scripted.animation].loop||t-scripted.time<.6)){name=scripted.animation;elapsed=t-scripted.time;}
      if(data.special&&age<.6&&conf.animations[data.special]){name=data.special;elapsed=age;}
      return frameAt(conf,name,elapsed,Number(data.poseHold||0));
    }
    function actorDraw(figure,role,actor,m,t,state){
      if(!actor.visible)return;const conf=m.characters[actor.character],im=image(conf.image),sample=animate(figure,role,actor,m,t,state);if(!im||!sample)return;
      const [cw,ch]=conf.cell,r=conf.registration,scale=conf.sourceScale||1,u=r.sourceUnitsPerCellPixel*scale,position=conf.sourcePosition||[0,0];
      let x=actor.x+position[0]-r.originCell[0]*u,y=actor.y+position[1]-r.originCell[1]*u,w=cw*u,h=ch*u;
      const sf=colored(im,sample.frame%conf.columns*cw,Math.floor(sample.frame/conf.columns)*ch,cw,ch,state.tint);
      ctx.save();if(role==='player'&&t>=93.18){const pulse=tween(state.beatAge,0,.3,1.1,1,'quadOut');ctx.translate(actor.x,actor.y);ctx.scale(pulse,pulse);ctx.translate(-actor.x,-actor.y);}
      if(actorFlip(conf.flip,role==='player')){ctx.translate(2*x+w,0);ctx.scale(-1,1);}ctx.drawImage(sf.im,sf.sx,sf.sy,cw,ch,x,y,w,h);ctx.restore();
    }
    function drawParticles(state,t,front){if(!state.particles)return;const age=t-40.47;for(const p of particles){if(p.front!==front)continue;
      const x=-1500+((p.x+1500-age*(front?150:60))%5000+5000)%5000,y=-1000+((p.y+1000-age*(front?80:30))%3000+3000)%3000;
      // Undo a portion of camera scroll for the original scale*.5 parallax.
      const dx=(state.camera[0]-640/state.zoom)*(1-p.scroll),dy=(state.camera[1]-360/state.zoom)*(1-p.scroll);
      texture(base+'circulo_blanco.png',x+dx,y+dy,p.scale,p.scale,p.alpha*clamp(age/.5));}}
    function textCue(state,t){
      let img=null;const b=state.beatIndex*state.beat;
      if(b>=27.02&&t<28.66)img=b>=28.45&&b<28.56?'sprunki':'sprunkiW';
      else if(b>=30.3&&t<31.95)img=b>=31.74&&b<31.84?'sprunki':'sprunkiW';
      else for(const [from,to,name] of [[33.59,33.9,'sprunkiW'],[33.9,34.21,'sprunki'],[34.21,34.52,'sprunkiW'],[34.52,34.82,'sprunki'],[34.82,35.13,'sprunkiW'],[35.13,35.23,Math.floor(b*1000/30)%2?'sprunkiW':'sprunki'],[36.98,37.29,'sprunki'],[37.29,37.6,'sprunkiW'],[37.6,37.8,'sprunki'],[37.8,38.11,'sprunkiW'],[38.11,38.32,'sprunki'],[38.32,38.42,'sprunkiW'],[38.42,38.52,'sprunki']])if(b>=from&&b<to)img=name;
      if(t>=35.23&&t<36.98||t>=38.52)img=null;
      if(!img)return null;return {img,x:14,y:-48+Math.floor(301*rand(seed,state.beatIndex+900)),scale:tween(state.beatAge,0,.2,.96,.6,'backOut'),front:rand(seed,state.beatIndex+1900)>.5};
    }
    function sync(song,t=0){
      if(disposed)return;const enabled=song?.originalDanceOrDie===true,m=root.DanceVideoData?.originalDanceOrDie;host.classList.toggle('dance-or-die-original-stage',enabled);canvas.hidden=!enabled;if(!enabled||!m)return;
      // Source variants/backgrounds decode on first actual draw, never all six
      // actor sheets and every later effect while the opening is active.
      const state=sceneAt(Math.max(0,t),m);
      const width=Math.max(1,stage.clientWidth),height=Math.max(1,stage.clientHeight),dpr=Math.min(root.devicePixelRatio||1,2);
      if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)){canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);}
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);const fit=Math.max(width/1280,height/720),ox=(width-1280*fit)/2,oy=(height-720*fit)/2;
      ctx.setTransform(dpr*fit,0,0,dpr*fit,dpr*ox,dpr*oy);ctx.fillStyle=state.phase==='white-black-silhouettes'?'#fff':'#000';ctx.fillRect(0,0,1280,720);
      ctx.save();ctx.translate(640,360);ctx.scale(state.zoom,state.zoom);ctx.translate(-state.camera[0],-state.camera[1]);
      if(state.phase==='source-stage'){
        const layer=m.layers['red-static'],im=image(layer.image),frames=layer.frames,index=Math.floor(t*layer.animations[0].fps)%frames.length,f=frames[index];
        if(im)ctx.drawImage(im,+f.x,+f.y,+f.width,+f.height,layer.position[0]-(+f.frameX||0)*layer.scale[0],layer.position[1]-(+f.frameY||0)*layer.scale[1],+f.width*layer.scale[0],+f.height*layer.scale[1]);
      }
      // ending.lua adds a black background behind the actors, not above them.
      if(state.endingBlack){ctx.fillStyle='#000';ctx.fillRect(state.camera[0]-2000,state.camera[1]-2000,4000,4000);}
      if(state.columns){ctx.save();ctx.fillStyle='#fff';ctx.globalAlpha=.6;for(let i=0;i<9;i++){const scale=Math.max(.01,(40+Math.floor(61*rand(seed,state.beatIndex*9+i)))*.01-state.beatAge*2.5);ctx.fillRect(-1200+i*500,2000-2500*scale,350,2500*scale);}ctx.restore();}
      drawParticles(state,t,false);
      if(state.shape){const x=50+Math.floor(901*rand(seed,state.beatIndex+500)),previous=50+Math.floor(901*rand(seed,state.beatIndex+499)),sx=tween(state.beatAge,0,.15,previous,x,'circOut');texture(base+state.shape.asset+'.png',sx,state.shape.y,2,2,state.shape.alpha,state.shape.angle);}
      if(t>=84.96&&t<87.21){let alpha=clamp((t-84.96)/1.3);if(t>=86.71)alpha*=1-clamp((t-86.71)/.5);const scale=t<86.3?.6:tween(t,86.3,.2,.96,.6,'backOut');texture(base+'sprunkiW.png',-36,52,scale,scale,alpha);}
      const text=textCue(state,t);if(text&&!text.front)texture(base+text.img+'.png',text.x,text.y,text.scale);
      for(const extra of state.extras.filter(a=>!a.front))texture(extra.image,...extra.position,...extra.scale,1,0,extra.color==='000000'?'#000':null);
      const player=host.querySelector('.dance-player'),dad=host.querySelector('.dance-rival [data-role="dad"],.dance-rival[data-role="dad"]');
      actorDraw(player,'player',state.actors.player,m,t,state);actorDraw(dad,'dad',state.actors.dad,m,t,state);
      for(const extra of state.extras.filter(a=>a.front))texture(extra.image,...extra.position,...extra.scale,1,0,'#000');
      if(text?.front)texture(base+text.img+'.png',text.x,text.y,text.scale);
      drawParticles(state,t,true);ctx.restore();
      if(state.redVignette>0)texture(base+'RedVG.png',0,0,1,1,state.redVignette);
      if(state.bands){ctx.fillStyle='#000';ctx.fillRect(-300,0,2000,50);ctx.fillRect(-300,670,2000,50);}
      if(state.imageFlash)texture(base+state.imageFlash.image+'.png',0,0,1,1,state.imageFlash.alpha);
      if(state.flash>0){ctx.save();ctx.globalAlpha=state.flash;ctx.fillStyle='#fff';ctx.fillRect(0,0,1280,720);ctx.restore();}
    }
    return {sync,dispose(){disposed=true;images.clear();canvas.remove();stage.classList.remove('dance-or-die-source-surface');host.classList.remove('dance-or-die-original-stage');}};
  }
  const api={mount,sceneAt,frameAt,actorFlip,makeParticles,loadImageResponse,
    limitations:['Native engine camera smoothing and receptor-only Lua dances remain outside this scene canvas.','Source random particle/shape/bar parameters are preserved; their random run is not a claim to reproduce the recorded video seed.']};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DanceOrDieStage=api;
})(typeof window!=='undefined'?window:globalThis);
