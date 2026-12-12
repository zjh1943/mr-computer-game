/* Original Sprunkin scene data: source Lua/JSON, never evaluated as code. */
(function(root){
  'use strict';
  // Remaining source effect: the original GPU shader installed by
  // runHaxeCode at step 1568 is not ported. No replacement shader is invented.
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  async function loadImageResponse(path,environment=root){
    if(environment.DanceMusic?.loadLocalAudio)return environment.DanceMusic.loadLocalAudio(path,environment);
    try{const response=await environment.fetch(path);if(!response.ok)throw Error('Original Sprunkin asset HTTP '+response.status);return response;}
    catch(error){const response=await environment.caches?.match(path,{ignoreSearch:true});if(response?.ok)return response;throw error;}
  }
  const actorFlip=(configured,isPlayer)=>!!configured!==!!isPlayer;
  function cameraSide(t,m){let side='dad';for(const section of m.track.sections||[]){if(section.time>t)break;side=section.mustHitSection?'player':'dad';}return side;}
  function stepTime(step,m){
    let start=0,time=0,bpm=m.track.bpm;
    for(const change of m.track.bpmChanges||[]){if(change.step>step)break;start=change.step;time=change.time;bpm=change.bpm;}
    return time+(step-start)*60/bpm/4;
  }
  function ease(x,name){x=clamp(x);if(name==='expoOut')return x===1?1:1-Math.pow(2,-10*x);
    if(name==='expoIn')return x===0?0:Math.pow(2,10*x-10);
    if(name==='quadIn')return x*x;if(name==='quadInOut')return x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;
    if(name==='expoInOut')return x===0||x===1?x:x<.5?Math.pow(2,20*x-10)/2:(2-Math.pow(2,-20*x+10))/2;return x;}
  function tween(t,start,duration,from,to,name){return from+(to-from)*ease((t-start)/duration,name);}
  // Literal cues from source/stage.lua and source/script.lua. The source's
  // frame-dependent camera easing/shaders are not replaced with invented motion.
  function sceneAt(t,m,side='dad'){
    const at=s=>stepTime(s,m),after=s=>t>=at(s);
    const scared=after(656),red=after(1248),late=after(1568),white=after(2336);
    let zoom=.7;
    const cues=[[302,.85,1.9,'expoIn'],[334,.8],[338,.7],[384,.85],[390,.9],[394,.7],[408,.8],[415,.7],
      [448,.9,3.9,'expoInOut'],[544,1,8,'expoInOut'],[607,1],[632,.7,1.8,'quadInOut'],[656,1.3],
      [672,1.5,12.8,'quadInOut'],[800,.7],[960,.95,3.5,'expoIn'],[1488,1,3.5,'quadIn'],[1568,.9],[2528,1.8,1.7,'quadIn']];
    for(const [step,to,duration,name] of cues){if(!after(step))break;zoom=duration?tween(t,at(step),duration,zoom,to,name):to;}
    let cameraX=650,cameraY=550;
    if(t<at(32))cameraY=tween(t,at(1),2.9,-3000,550,'expoInOut');
    if(after(302)&&!after(320))cameraX=tween(t,at(302),1.9,650,400,'expoIn');
    if(after(448)&&!after(484))cameraX=tween(t,at(448),3.9,650,400,'expoInOut');
    if(after(544)&&!after(632))cameraX=side==='player'?720:550;
    if(after(632)&&!after(648))cameraX=tween(t,at(632),1.8,side==='player'?720:550,650,'quadInOut');
    if(after(648)&&!after(800)){cameraX=1250;cameraY=570;}
    if(after(960)&&!after(992))cameraX=tween(t,at(960),3.5,650,720,'expoIn');
    if(late&&!white)cameraX=side==='player'?750:550;
    let black=1-clamp((t-at(1))/1.9);
    if(after(648)&&!after(672))black=1;
    if(after(1488)&&!late)black=clamp((t-at(1488))/3.5);
    if(after(2528))black=clamp((t-at(2528))/1.7);
    let phase=white?'white':red?'red':scared?'horror':'normal';
    // Original script blinks the red sky off for four steps twice.
    if((after(1308)&&!after(1312))||(after(1372)&&!after(1376)))phase='black';
    return {phase,black,scared,late,white,cameraX,cameraY,zoom,angle:late&&!white?5:0,
      silhouette:red&&!late,playerSilhouette:white,
      skyVisible:!after(648),gradientAlpha:after(796)?clamp((t-at(796))/.9):0,
      redAlpha:!red||white?0:(after(1308)&&!after(1312))||(after(1372)&&!after(1376))?0:after(1312)?1:.4,
      basic1Y:tween(t,at(29),.9,372,900,'quadInOut'),basic2Y:tween(t,at(28),.9,372,900,'quadInOut'),
      dadY:tween(t,at(28),.9,860,160,'expoOut'),grayY:tween(t,at(29),.9,860,353,'expoOut'),grayX:scared?440:480,
      grayFollow:after(800),computerVisible:after(648)&&!white,computerAnimation:after(1248)?'black2':after(800)?'shake':after(672)?'evil':'shake',
      basic3Visible:!after(648),basic5Visible:!after(648),backgroundActorsVisible:!white,dadVisible:!white,
      flash:after(2336)?1-clamp((t-at(2336))/1.9):after(1568)?1-clamp((t-at(1568))/.5):after(1248)?1-clamp((t-at(1248))/.5):after(992)?1-clamp((t-at(992))/.5):0,
      vignette:after(800)?1-clamp((t-at(800))/.8):after(672)?ease((t-at(672))/12.8,'quadInOut'):0};
  }
  function animationFrame(conf,name,elapsed){
    const animation=conf.animations[name]||conf.animations.idle||Object.values(conf.animations)[0];
    if(!animation?.frames?.length)return null;
    const age=Math.max(0,elapsed),index=Math.floor(age*animation.fps);
    return {frame:animation.frames[animation.loop?index%animation.frames.length:Math.min(index,animation.frames.length-1)],animation};
  }
  function spriteRect(conf,base){
    const r=conf.registration,u=r.sourceUnitsPerCellPixel*(conf.sourceScale||1),position=conf.sourcePosition||[0,0];
    return {x:base[0]+position[0]-r.originCell[0]*u,y:base[1]+position[1]-r.originCell[1]*u,width:conf.cell[0]*u,height:conf.cell[1]*u};
  }
  function drawSourceBars(ctx){
    // Original sprunki.lua: bartop at (0,-60), graphic 1280x200;
    // barbot at (0,520), graphic 1280x200, both on the HUD camera.
    ctx.save();ctx.fillStyle='#000000';ctx.fillRect(0,-60,1280,200);ctx.fillRect(0,520,1280,200);ctx.restore();
  }
  function mount({host,stage,getSong,getTime}){
    const canvas=document.createElement('canvas');canvas.className='dance-sprunkin-source-canvas';canvas.setAttribute('aria-hidden','true');
    stage.append(canvas);stage.classList.add('dance-sprunkin-source-surface');
    const ctx=canvas.getContext('2d'),buffer=document.createElement('canvas'),bctx=buffer.getContext('2d'),film=document.createElement('canvas'),fctx=film.getContext('2d'),images=new Map();let disposed=false,lastPaintKey='';
    function image(path){
      if(!path)return null;let entry=images.get(path);
      if(!entry){entry={image:null,status:'new',attempts:0,retryAt:0};images.set(path,entry);}
      if(entry.status==='ready')return entry.image;
      if(entry.status!=='loading'&&Date.now()>=entry.retryAt){
        entry.status='loading';entry.attempts++;
        (async()=>{
          let objectURL;
          try{
            const img=new Image();
            const ready=new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('Cannot decode original Sprunkin asset '+path));});
            if(typeof root.fetch==='function'||root.caches){const response=await loadImageResponse(path);objectURL=root.URL.createObjectURL(await response.blob());img.src=objectURL;}
            else img.src=path;
            await ready;if(!disposed){entry.image=img;entry.status='ready';if(host.dataset.sprunkinAssetError===path)delete host.dataset.sprunkinAssetError;}
          }catch(error){entry.status='failed';entry.retryAt=Date.now()+Math.min(30000,1000*Math.pow(2,entry.attempts-1));if(!disposed){host.dataset.sprunkinAssetError=path;
            if(entry.attempts===1)root.console?.warn('Original Sprunkin asset unavailable; cached/network retry remains enabled',path,error);}}
          finally{if(objectURL)root.URL.revokeObjectURL(objectURL);}
        })();
      }
      return null;
    }
    function drawActor(m,id,base,animation,age,state,tint,flip){
      const conf=m.characters[id];if(!conf)return;const im=image(conf.image),sample=animationFrame(conf,animation,age);if(!im||!sample)return;
      const [cw,ch]=conf.cell,rect=spriteRect(conf,base),sx=sample.frame%conf.columns*cw,sy=Math.floor(sample.frame/conf.columns)*ch;
      buffer.width=cw;buffer.height=ch;bctx.clearRect(0,0,cw,ch);bctx.drawImage(im,sx,sy,cw,ch,0,0,cw,ch);
      if(tint){bctx.globalCompositeOperation='multiply';bctx.fillStyle=tint;bctx.fillRect(0,0,cw,ch);
        bctx.globalCompositeOperation='destination-in';bctx.drawImage(im,sx,sy,cw,ch,0,0,cw,ch);bctx.globalCompositeOperation='source-over';}
      ctx.save();if(flip??conf.flip){ctx.translate(rect.x*2+rect.width,0);ctx.scale(-1,1);}ctx.drawImage(buffer,rect.x,rect.y,rect.width,rect.height);ctx.restore();
    }
    function drawLayer(layer,t,state,alpha=layer.alpha||1,tint=null,composite='source-over',hud=false){
      const im=image(layer.image);if(!im||alpha<=0)return;
      const f=layer.frames?.[Math.floor(Math.max(0,t)*layer.fps)%layer.frames.length];
      const x=f?Number(f.x):0,y=f?Number(f.y):0,w=f?Number(f.width):im.naturalWidth,h=f?Number(f.height):im.naturalHeight;
      const trimX=f?-Number(f.frameX||0):0,trimY=f?-Number(f.frameY||0):0;
      const zoom=hud?1:state.zoom,sx=layer.scale[0],sy=layer.scale[1],scrollX=state.cameraX-640/zoom,scrollY=state.cameraY-360/zoom;
      const px=(layer.position[0]-scrollX*layer.scrollFactor[0]+trimX*sx)*zoom,py=(layer.position[1]-scrollY*layer.scrollFactor[1]+trimY*sy)*zoom;
      ctx.save();ctx.globalAlpha=alpha;ctx.globalCompositeOperation=composite;
      if(!hud&&state.angle){ctx.translate(640,360);ctx.rotate(state.angle*Math.PI/180);ctx.translate(-640,-360);}
      if(tint){buffer.width=w;buffer.height=h;bctx.drawImage(im,x,y,w,h,0,0,w,h);bctx.globalCompositeOperation='multiply';bctx.fillStyle=tint;bctx.fillRect(0,0,w,h);bctx.globalCompositeOperation='destination-in';bctx.drawImage(im,x,y,w,h,0,0,w,h);bctx.globalCompositeOperation='source-over';ctx.drawImage(buffer,px,py,w*sx*zoom,h*sy*zoom);}
      else ctx.drawImage(im,x,y,w,h,px,py,w*sx*zoom,h*sy*zoom);
      ctx.restore();
    }
    function subtractFilm(layer,t,dpr,fit,ox,oy){
      const im=image(layer.image);if(!im||!layer.frames?.length)return;
      const f=layer.frames[Math.floor(t*layer.fps)%layer.frames.length];
      if(film.width!==canvas.width||film.height!==canvas.height){film.width=canvas.width;film.height=canvas.height;}
      fctx.setTransform(1,0,0,1,0,0);fctx.clearRect(0,0,film.width,film.height);
      fctx.setTransform(dpr*fit,0,0,dpr*fit,dpr*ox,dpr*oy);
      fctx.drawImage(im,Number(f.x),Number(f.y),Number(f.width),Number(f.height),-Number(f.frameX||0),-Number(f.frameY||0),Number(f.width),Number(f.height));
      // Canvas has no OpenFL SUBTRACT operation. Use the actual source film
      // pixels and the source blend equation instead of a generated noise layer.
      const dst=ctx.getImageData(0,0,canvas.width,canvas.height),src=fctx.getImageData(0,0,film.width,film.height),a=dst.data,b=src.data;
      for(let i=0;i<a.length;i+=4){const alpha=b[i+3]/255;if(!alpha)continue;a[i]=Math.max(0,a[i]-b[i]*alpha);a[i+1]=Math.max(0,a[i+1]-b[i+1]*alpha);a[i+2]=Math.max(0,a[i+2]-b[i+2]*alpha);}
      ctx.putImageData(dst,0,0);
    }
    function figureAnimation(figure,conf,t,song,m,side){
      const data=figure?.dataset||{},lane=Number(data.pose??-1),age=Math.max(0,t-Number(data.poseStart||0));
      let name=data.sourceAnimation||data.specialAnimation||data.special;
      if(!data.sourceAnimation&&!(name&&age<.6))name=lane>=0?'sing'+['LEFT','DOWN','UP','RIGHT'][lane]:'idle';
      // Exact note-type suffix is available from the authoritative chart even
      // if the old DOM animator exposes only a numeric direction.
      if(lane>=0&&!data.sourceAnimation&&!data.specialAnimation&&!data.special){
        const started=Number(data.poseStart||0),notes=song.notes||m.track.notes;
        const note=notes.find(n=>n.side===side&&n.lane===lane&&Math.abs(n.time-started)<.025);
        if(note?.animation&&conf.animations[note.animation])name=note.animation;
      }
      const beat=60/(song.bpm||m.track.bpm),elapsed=lane>=0||name!=='idle'?age:t%(2*beat);
      return {name,elapsed};
    }
    function sync(song,t){
      if(disposed)return;song=song||getSong?.();t=Number.isFinite(t)?t:Number(getTime?.()||0);
      const enabled=!!song?.originalSprunkin,m=root.DanceVideoData?.originalSprunkin;
      host.classList.toggle('dance-sprunkin-original-stage',enabled);canvas.hidden=!enabled;
      if(!enabled||!m)return;
      // Decode only art actually drawn in this phase; source atlases can be
      // very large, especially the computer. drawActor/drawLayer load on use.
      const dpr=Math.min(root.devicePixelRatio||1,2),width=Math.max(1,stage.clientWidth),height=Math.max(1,stage.clientHeight);
      const paintKey=[song.id,Math.floor(t*24),width,height,...Array.from(images.values(),entry=>entry.status),
        ...Array.from(host.querySelectorAll('.dance-player,[data-role="dad"]'),figure=>[figure.dataset.poseStart,figure.dataset.sourceAnimation,figure.dataset.character].join(':'))].join('|');
      // The film blend runs at its source 24fps. Arrow/input canvases remain
      // independent; an input pose change always bypasses this paint throttle.
      if(t>=stepTime(1568,m)&&t<stepTime(2336,m)&&paintKey===lastPaintKey)return;lastPaintKey=paintKey;
      if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)){canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);}
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
      const fit=Math.max(width/1280,height/720),ox=(width-1280*fit)/2,oy=(height-720*fit)/2;
      ctx.setTransform(dpr*fit,0,0,dpr*fit,dpr*ox,dpr*oy);
      const player=host.querySelector('.dance-player'),dad=host.querySelector('.dance-rival [data-role="dad"],.dance-rival[data-role="dad"]');
      const side=cameraSide(t,m);
      const state=sceneAt(t,m,side),bg=m.layers?null:image(m.backgrounds[state.phase]?.image);
      // The original fixed wide camera puts both leads outside a portrait crop.
      // Keep their source positions and move the narrow viewport to the lead
      // owning this original chart section, using its registered source bounds.
      if(width<height){
        const figure=side==='player'?player:dad;
        const fallback=side==='player'?(state.scared?'sprunkin-bf-dark':'sprunkin-bf'):(state.scared?'sprunkin-wenda-dark':'sprunkin-wenda');
        const conf=m.characters[figure?.dataset.character]||m.characters[fallback];
        const base=side==='player'?m.stage.boyfriend:[m.stage.opponent[0],state.dadY];
        const bounds=spriteRect(conf,base);state.cameraX=bounds.x+bounds.width/2;
      }
      ctx.fillStyle=state.phase==='white'?'white':state.phase==='red'?'red':'black';ctx.fillRect(0,0,1280,720);
      // Static background snapshots have a documented reference camera. Apply
      // source camera movement to their source image, without inventing layers.
      if(m.layers&&!state.white){
        if(state.skyVisible){ctx.fillStyle='#82fcfc';ctx.fillRect(0,0,1280,720);}
        drawLayer(m.layers.evilSky,t,state,state.gradientAlpha);
        drawLayer(m.layers.fabs,t,state,.05);
        if(state.redAlpha){ctx.globalAlpha=state.redAlpha;ctx.fillStyle='#ff0000';ctx.fillRect(0,0,1280,720);ctx.globalAlpha=1;}
        if(!state.silhouette&&!state.late||!state.scared){drawLayer(m.layers.hill2,t,state,1,state.scared?'#000':null);drawLayer(m.layers.hill,t,state,1,state.scared?'#000':null);}
        const cloud=state.scared?m.layers.cloud2:m.layers.cloud;
        drawLayer(state.scared?cloud:{...cloud,position:[cloud.position[0]+14*t,cloud.position[1]]},t,state);
        if(state.scared)drawLayer(m.layers.evilsprite,t,state);
      }
      else if(bg&&!m.layers){const info=m.backgrounds[state.phase],ratio=state.zoom/info.zoom;
        ctx.save();ctx.translate(640,360);ctx.rotate(state.angle*Math.PI/180);ctx.scale(ratio,ratio);
        ctx.translate((info.camera[0]-state.cameraX)*info.zoom,(info.camera[1]-state.cameraY)*info.zoom);ctx.drawImage(bg,-640,-360,1280,720);ctx.restore();}
      ctx.save();ctx.translate(640,360);ctx.rotate(state.angle*Math.PI/180);ctx.scale(state.zoom,state.zoom);ctx.translate(-state.cameraX,-state.cameraY);
      if(state.backgroundActorsVisible){
        // babyb is a source static actor, not a replacement generic dancer.
        if(state.computerVisible&&m.layers?.babyb){
          ctx.save();ctx.setTransform(dpr*fit,0,0,dpr*fit,dpr*ox,dpr*oy);drawLayer(m.layers.babyb,t,state,1,state.silhouette?'#000':null);ctx.restore();
        }
        for(const actor of m.backgroundActors||[]){
          if(actor.id==='funcpu'&&!state.computerVisible||actor.id==='basic3'&&!state.basic3Visible||actor.id==='basic5'&&!state.basic5Visible)continue;
          let pos=[...actor.position],animation=state.scared?'scared':'normal';
          if(actor.id==='gray'){pos=[state.grayX,state.grayY];animation=state.grayFollow?(side==='player'?'right':'left'):animation;}
          if(actor.id==='basic1')pos[1]=state.basic1Y;if(actor.id==='basic2')pos[1]=state.basic2Y;
          if(actor.id==='funcpu')animation=state.computerAnimation;
          // Stage actor sourcePosition stores its already-absolute Lua position.
          const actorTint=state.silhouette||state.scared&&t>=stepTime(1248,m)&&(actor.id==='basic4'||actor.id==='basic6')?'#000':state.late&&actor.id==='gray'?'#ff8c8c':null;
          drawActor(m,actor.character,[pos[0]-m.characters[actor.character].sourcePosition[0],pos[1]-m.characters[actor.character].sourcePosition[1]],animation,t,state,actorTint);
        }
      }
      for(const [role,figure,base,fallback] of [['dad',dad,[m.stage.opponent[0],state.dadY],state.scared?'sprunkin-wenda-dark':'sprunkin-wenda'],['player',player,m.stage.boyfriend,state.scared?'sprunkin-bf-dark':'sprunkin-bf']]){
        if(role==='dad'&&!state.dadVisible)continue;let id=figure?.dataset.character;if(!m.characters[id])id=fallback;
        const conf=m.characters[id],anim=figureAnimation(figure,conf,t,song,m,role);
        drawActor(m,id,base,anim.name,anim.elapsed,state,state.silhouette||state.playerSilhouette?'#000':state.late?'#ff0000':null,actorFlip(conf.flip,role==='player'));
      }
      ctx.restore();
      if(m.layers&&!state.white){if(state.scared)drawLayer(m.layers.lens,t,state,.5,null,'lighter');if(state.vignette)drawLayer(m.layers.vignette,t,state,state.vignette);}
      drawSourceBars(ctx);
      if(state.late&&!state.white&&m.layers?.film)subtractFilm(m.layers.film,t,dpr,fit,ox,oy);
      if(state.flash>0){ctx.globalAlpha=state.flash;ctx.fillStyle='#ff0000';ctx.fillRect(0,0,1280,720);ctx.globalAlpha=1;}
      if(state.black>0){ctx.globalAlpha=state.black;ctx.fillStyle='#000';ctx.fillRect(0,0,1280,720);ctx.globalAlpha=1;}
    }
    return {sync,dispose(){disposed=true;host.classList.remove('dance-sprunkin-original-stage');stage.classList.remove('dance-sprunkin-source-surface');canvas.remove();images.clear();}};
  }
  const api={mount,stepTime,sceneAt,animationFrame,spriteRect,loadImageResponse,actorFlip,cameraSide,drawSourceBars};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.DanceSprunkinStage=api;
})(typeof window!=='undefined'?window:globalThis);
