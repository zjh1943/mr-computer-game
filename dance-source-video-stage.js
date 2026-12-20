/* One source frame, one decoder, one audio clock for both original performers. */
(function(root){
  'use strict';
  function geometry(mw,mh,vw,vh,camera='duet'){
    mw=Math.max(1,mw);mh=Math.max(1,mh);vw=Math.max(1,vw);vh=Math.max(1,vh);
    const duet=camera==='duet'||camera==='both';
    const scale=duet?Math.min(vw/mw,vh/mh):Math.max(vw/mw,vh/mh);
    const focus=(camera==='left'||camera==='dad'||camera==='opponent')?.25:.75;
    const x=duet?(vw-mw*scale)/2:Math.min(0,Math.max(vw-mw*scale,vw/2-mw*focus*scale));
    return {scale,x,y:(vh-mh*scale)/2,mediaWidth:mw,mediaHeight:mh,width:vw,height:vh};
  }
  function mapRect(rect,g){return {x:g.x+rect.x*g.scale,y:g.y+rect.y*g.scale,width:rect.width*g.scale,height:rect.height*g.scale};}
  function atlasFrame(spec,time){
    const index=Math.min(Math.max(0,spec.frameCount-1),Math.max(0,Math.floor((Number(time)||0)*spec.fps+1e-9))),cells=spec.columns*spec.rows,cell=index%cells;
    return {index,sheet:Math.floor(index/cells),x:(cell%spec.columns)*spec.cellWidth,y:Math.floor(cell/spec.columns)*spec.cellHeight,width:spec.cellWidth,height:spec.cellHeight,time:index/spec.fps};
  }
  function mediaClock(media,presentedTime,start=0){return Math.max(0,(Number.isFinite(presentedTime)?presentedTime:Number(media.currentTime)||0)-(Number(start)||0));}
  function createPresentedFrameSampler(){let presented;
    return {present(time){if(Number.isFinite(time))presented=time;},reset(){presented=undefined;},time(media,start=0){return mediaClock(media,presented,start);},get presentedTime(){return presented;}};
  }
  const sideKey=side=>side==='left'||side==='dad'||side==='opponent'?'left':'right';
  function cameraAt(frames,time){
    if(!frames?.length)return {scale:1,x:0,y:0};
    let a=frames[0],b=a;
    for(const frame of frames){b=frame;if(frame.time>=time)break;a=frame;}
    const t=a===b?0:Math.max(0,Math.min(1,(time-a.time)/(b.time-a.time||1)));
    return {scale:a.scale+(b.scale-a.scale)*t,x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
  }
  function registeredRect(rect,snapshot,current){
    if(!snapshot)return {...rect};
    const ratio=current.scale/snapshot.scale;
    return {x:current.x+(rect.x-snapshot.x)*ratio,y:current.y+(rect.y-snapshot.y)*ratio,width:rect.width*ratio,height:rect.height*ratio};
  }
  function createPerformanceGate(){
    const actions=new Map();
    return {
      performance(side,lane,hold,time){actions.set(sideKey(side),{lane,until:time+Math.max(.28,Number(hold)||0)});},
      release(side,lane,time){const action=actions.get(sideKey(side));if(action&&action.lane===lane)action.until=Math.min(action.until,time);},
      idle(side,time,state={}){const key=sideKey(side);return state.mode!=='watch'&&!state.watch&&(state.duel||key==='right')&&!(actions.get(key)?.until>time);},
      reset(){actions.clear();}
    };
  }
  function mount({host,stage,renderNotes}){
    const doc=host.ownerDocument,container=stage||host;
    const canvas=doc.createElement('canvas');canvas.className='dance-source-video-surface';
    canvas.setAttribute('aria-label','原视频双人舞台');container.appendChild(canvas);
    const ctx=canvas.getContext('2d');let active=null,generation=0,configured=null,overlay=null;
    let state={camera:'duet',score:0,leftScore:0,misses:0,duel:true};
    const flashes=new Map(),gate=createPerformanceGate();
    function draw(session){
      if(active!==session||!session.hasFrame)return;
      const v=session.sourceFrame,w=Math.max(1,container.clientWidth||host.clientWidth||854),h=Math.max(1,container.clientHeight||host.clientHeight||480);
      const dpr=Math.min(root.devicePixelRatio||1,2);
      if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#08090c';ctx.fillRect(0,0,w,h);
      const camera=w/h>=1.2||state.duel?'duet':state.camera||'duet';
      const target=geometry(v.width,v.height,w,h,camera);
      const time=mediaClock(session.video,undefined,session.start);
      const key=[camera,w,h,v.width,v.height].join(':');
      if(!session.camera){session.camera={key,from:target,target,at:time,current:target};}
      else if(session.camera.key!==key){session.camera={key,from:session.camera.current,target,at:time,current:session.camera.current};}
      const transition=session.camera;
      const progress=Math.max(0,Math.min(1,(time-transition.at)/.3));
      const eased=progress*progress*(3-2*progress);
      const g={...target};
      for(const field of ['x','y','scale'])g[field]=transition.from[field]+(target[field]-transition.from[field])*eased;
      transition.current=g;
      canvas.dataset.sourceTime=String(session.sampler.presentedTime??0);
      if(session.atlas)canvas.dataset.frameIndex=String(session.frameIndex??0);else delete canvas.dataset.frameIndex;
      canvas.dataset.nativeTime=String(session.video.currentTime);
      canvas.dataset.clockDrift=String(session.video.currentTime-(session.sampler.presentedTime??session.video.currentTime));
      canvas.dataset.scale=String(g.scale);canvas.dataset.camera=camera;
      canvas.dataset.performanceLeft=gate.idle('left',time,state)?'idle':'perform';
      canvas.dataset.performanceRight=gate.idle('right',time,state)?'idle':'perform';
      ctx.drawImage(v,g.x,g.y,v.width*g.scale,v.height*g.scale);
      session.geometry=g;session.dpr=dpr;
      ctx.save();ctx.translate(g.x,g.y);ctx.scale(g.scale,g.scale);
      const mw=v.width,mh=v.height;
      const idleSides=[],idleRegions=[];
      const sourceCamera=cameraAt(session.song.sourcePlayback.cameraFrames,time);
      for(const patch of session.idlePatches||[]){
        if(time>=(patch.from??0)&&time<(patch.to??Infinity)&&gate.idle(patch.side,time,state)){
          const frames=patch.images;
          const image=frames[Math.floor(Math.max(0,time-(patch.from??0))*(patch.fps||1))%frames.length];
          const r=registeredRect(patch.rect,patch.camera,sourceCamera),s=patch.sourceRect;
          const side=sideKey(patch.side),bank=registeredRect(patch.clipRect||{x:side==='left'?0:mw/2,y:0,width:mw/2,height:mh},patch.camera,sourceCamera);
          const clipped={x:Math.max(0,bank.x,r.x),y:Math.max(0,bank.y,r.y),width:0,height:0};
          clipped.width=Math.max(0,Math.min(mw,bank.x+bank.width,r.x+r.width)-clipped.x);
          clipped.height=Math.max(0,Math.min(mh,bank.y+bank.height,r.y+r.height)-clipped.y);
          if(!idleSides.includes(side))idleSides.push(side);
          idleRegions.push({...clipped,side});
          ctx.save();ctx.beginPath();ctx.rect(clipped.x,clipped.y,clipped.width,clipped.height);ctx.clip();
          if(s)ctx.drawImage(image,s.x,s.y,s.width,s.height,r.x,r.y,r.width,r.height);
          else ctx.drawImage(image,r.x,r.y,r.width,r.height);
          ctx.restore();
        }
      }
      for(const cover of session.covers||[]){
        if(time<(cover.from??0)||time>=(cover.to??Infinity))continue;
        const r=registeredRect(cover.rect,cover.camera,sourceCamera);
        if(cover.image){const s=cover.sourceRect;if(s)ctx.drawImage(cover.image,s.x,s.y,s.width,s.height,r.x,r.y,r.width,r.height);else ctx.drawImage(cover.image,r.x,r.y,r.width,r.height);}
        else {ctx.fillStyle=cover.fill||cover.color||'#000';ctx.fillRect(r.x,r.y,r.width,r.height);}if(cover.label==='liveScore'){ctx.fillStyle='#fff';ctx.font='bold '+Math.round(mh*.029)+'px monospace';ctx.textAlign='center';ctx.fillText((state.duel?'P1 '+state.leftScore+' | P2 ':'SCORE ')+state.score+' | MISSES '+state.misses,r.x+r.width/2,r.y+r.height*.6);}
      }
      if(renderNotes){ctx.save();renderNotes(ctx,{time,width:mw,height:mh,idleSides,idleRegions,song:session.song});ctx.restore();}
      if(overlay?.image&&time>=(overlay.from??0)&&time<=(overlay.to??Infinity)){
        const r=overlay.rect;ctx.drawImage(overlay.image,r.x,r.y,r.width,r.height);
      }
      const bar=session.song.sourcePlayback.healthBar;
      if(bar){const share=Math.max(0,Math.min(1,(state.balance??50)/100)),inner=bar.width-6;ctx.fillStyle='#08090c';ctx.fillRect(bar.x,bar.y,bar.width,bar.height);ctx.fillStyle='#ef5151';ctx.fillRect(bar.x+3,bar.y+3,inner,bar.height-6);ctx.fillStyle='#72ec57';ctx.fillRect(bar.x+3+inner*(1-share),bar.y+3,inner*share,bar.height-6);}
      // Replace source score text once; while covering its subscription card,
      // the live score is already in that panel rather than repeated below.
      ctx.fillStyle='rgba(0,0,0,.94)';ctx.fillRect(0,mh*.936,mw,mh*.064);
      ctx.font=`bold ${Math.max(10,mh*.028)}px monospace`;ctx.textAlign='center';ctx.fillStyle='#fff';
      if(!(session.covers||[]).some(cover=>cover.label==='liveScore'&&time>=(cover.from??0)&&time<(cover.to??Infinity)))ctx.fillText((state.duel?'P1 '+Math.round(state.leftScore||0)+' | P2 ':'SCORE ')+Math.round(state.score||0)+' | MISSES '+Math.round(state.misses||0),mw*.57,mh*.978);
      const now=root.performance.now();
      for(const [side,flash] of flashes){
        if(now-flash.at>180){flashes.delete(side);continue;}
        const rx=(side==='left'||side==='dad')?.25:.75;
        ctx.globalAlpha=.085*(1-(now-flash.at)/180);ctx.fillStyle=['#d875ff','#63c9ff','#82f77b','#ff8b83'][flash.lane%4]||'#fff';
        ctx.fillRect(mw*(rx-.105),mh*.22,mw*.21,mh*.52);ctx.globalAlpha=1;
      }
      ctx.restore();
    }
    function configure(song){configured=song;host.classList.toggle('dance-source-playback',!!song?.sourcePlayback);return !!song?.sourcePlayback;}
    async function open(song,callbacks={}){
      if(active)active.wrapper.destroy();
      configure(song);const spec=song?.sourcePlayback,atlas=spec?.frameAtlas;if(!spec?.file&&!atlas)throw Error('Missing source video file');
      const token=++generation,video=doc.createElement(atlas?'audio':'video'),sampler=createPresentedFrameSampler();
      gate.reset();flashes.clear();
      video.className='dance-source-video-media';video.setAttribute('aria-hidden','true');video.preload='auto';video.playsInline=true;video.controls=false;video.src=atlas?(spec.audioFile||song.audioFile):spec.file;
      container.appendChild(video);
      // This offscreen bitmap is the single presented source frame. UI redraws
      // never sample a newer decoder frame than the timestamp used by gameplay.
      const sourceFrame=doc.createElement('canvas'),sourceContext=sourceFrame.getContext('2d');
      const session={song,video,sampler,sourceFrame,atlas,cache:new Map(),pendingLoads:new Set(),hasFrame:false,start:atlas?0:Math.max(0,Number(spec.start)||0),events:[],frame:null,raf:null,wrapper:null};active=session;
      const live=()=>active===session&&generation===token;
      const on=(event,fn)=>{video.addEventListener(event,fn);session.events.push([event,fn]);};
      const notify=value=>{if(live())callbacks.state?.(value,session.wrapper);};
      const wrapper=session.wrapper={
        getCurrentTime:()=>mediaClock(video,undefined,session.start),
        getDuration:()=>Math.max(0,Math.min(Number.isFinite(song.duration)?song.duration:Infinity,(Number.isFinite(video.duration)?video.duration:0)-session.start)),
        playVideo(){if(!live())return;session.resumeWanted=true;if(session.buffering)return;return video.play().catch(error=>{if(live()){if(error.name==='NotAllowedError')callbacks.blocked?.();else callbacks.error?.(error.message);}});},
        destroy(){if(active!==session)return;
          // Preserve the exact presented frame behind overlays on the results page.
          if(session.hasFrame&&session.geometry){const g=session.geometry;ctx.save();ctx.setTransform(session.dpr,0,0,session.dpr,0,0);ctx.globalCompositeOperation='destination-over';ctx.drawImage(session.sourceFrame,g.x,g.y,session.sourceFrame.width*g.scale,session.sourceFrame.height*g.scale);ctx.restore();}
          active=null;++generation;
          if(session.frame!==null)video.cancelVideoFrameCallback?.(session.frame);
          if(session.raf!==null)root.cancelAnimationFrame(session.raf);
          session.events.forEach(([event,fn])=>video.removeEventListener(event,fn));
          for(const cancel of session.pendingLoads)cancel();session.pendingLoads.clear();
          session.cache.clear();session.resumeWanted=false;session.cancelReady?.();video.pause();video.removeAttribute('src');video.load();video.remove();
        }
      };
      on('playing',()=>notify(1));on('pause',()=>{if(!session.buffering&&!video.ended){session.resumeWanted=false;notify(2);}});on('waiting',()=>notify(3));on('ended',()=>notify(0));
      on('error',()=>{if(live())callbacks.error?.('原视频无法播放：'+(video.error?.message||spec.file));});
      const ready=await new Promise(resolve=>{
        let finished=false;const finish=value=>{if(finished)return;finished=true;resolve(value);};session.cancelReady=()=>finish(false);
        const seek=()=>{if(!live())return finish(false);if(session.start>0){video.currentTime=session.start;}else finish(true);};
        on('loadedmetadata',seek);on('seeked',()=>finish(true));on('error',()=>finish(false));
        if(video.readyState>=1)seek();else video.load();
      });
      if(!ready||!live()){if(live())wrapper.destroy();return wrapper;}
      try{
        const loadImage=file=>new Promise((resolve,reject)=>{
          const image=doc.createElement('img');let done=false;
          const finish=error=>{if(done)return;done=true;session.pendingLoads.delete(cancel);image.onload=image.onerror=null;if(error)reject(error);else resolve(image);};
          const cancel=()=>finish(Error('Source image loading cancelled'));session.pendingLoads.add(cancel);
          image.onload=()=>{if(image.decode)image.decode().then(()=>finish(),()=>finish(Error('原视频画面无法解码：'+file)));else finish();};
          image.onerror=()=>finish(Error('原视频画面无法加载：'+file));image.src=file;
        });
        if(atlas){
          session.loadSheet=index=>{
            if(index<0||index>=atlas.files.length)return Promise.resolve(null);
            if(session.cache.has(index))return session.cache.get(index).promise;
            const entry={image:null,error:null};
            entry.promise=loadImage(atlas.files[index]).then(image=>{if(live())entry.image=image;return image;},error=>{entry.error=error;throw error;});
            session.cache.set(index,entry);return entry.promise;
          };
          await Promise.all([session.loadSheet(0),session.loadSheet(1)]);
        }
        session.idlePatches=await Promise.all((spec.idleSegments||[]).filter(patch=>patch.verifiedSourceFrame===true).map(async patch=>{
          const files=patch.frames?.length?patch.frames:[patch.file];
          if(files.some(file=>typeof file!=='string'||!file))throw Error('原视频待机画面缺少本地文件');
          return {...patch,images:await Promise.all(files.map(loadImage))};
        }));
        session.covers=await Promise.all((spec.covers||[]).map(async cover=>({...cover,image:cover.file?await loadImage(cover.file):null})));
      }catch(error){if(live()){callbacks.error?.(error.message);wrapper.destroy();}return wrapper;}
      if(!live())return wrapper;
      // Metadata alone does not mean the video decoder has a playable frame.
      // Warm both tracks before starting audio, rather than advancing music
      // while the first picture is still being decoded.
      const playable=await new Promise(resolve=>{let done=false;const finish=value=>{if(!done){done=true;resolve(value);}};session.cancelReady=()=>finish(false);on('canplay',()=>finish(true));on('error',()=>finish(false));if(video.readyState>=3)finish(true);});
      if(!playable||!live()){if(live())wrapper.destroy();return wrapper;}
      const capture=time=>{
        if(!live()||video.readyState<2)return;
        if(atlas){
          const frame=atlasFrame(atlas,time),entry=session.cache.get(frame.sheet);
          if(session.hasFrame&&session.frameIndex===frame.index){session.lastCaptured=time;draw(session);return;}
          for(const key of session.cache.keys())if(Math.abs(key-frame.sheet)>1)session.cache.delete(key);
          if(!entry?.image){
            if(session.buffering)return;
            const resume=session.resumeWanted&&!video.paused;session.buffering=true;video.pause();notify(3);
            session.loadSheet(frame.sheet).then(()=>{if(!live())return;session.buffering=false;capture(video.currentTime);if(resume&&session.resumeWanted)wrapper.playVideo();},error=>{if(live()){callbacks.error?.(error.message);wrapper.destroy();}});
            return;
          }
          if(sourceFrame.width!==atlas.sourceWidth||sourceFrame.height!==atlas.sourceHeight){sourceFrame.width=atlas.sourceWidth;sourceFrame.height=atlas.sourceHeight;}
          sourceContext.drawImage(entry.image,frame.x,frame.y,frame.width,frame.height,0,0,sourceFrame.width,sourceFrame.height);
          session.frameIndex=frame.index;sampler.present(frame.time);session.lastCaptured=time;session.hasFrame=true;
          session.loadSheet(frame.sheet+1).catch(()=>{});canvas.dataset.atlasCacheSize=String(session.cache.size);draw(session);return;
        }
        if(!video.videoWidth)return;
        if(sourceFrame.width!==video.videoWidth||sourceFrame.height!==video.videoHeight){sourceFrame.width=video.videoWidth;sourceFrame.height=video.videoHeight;}
        sourceContext.drawImage(video,0,0,sourceFrame.width,sourceFrame.height);
        sampler.present(time);session.lastCaptured=time;session.hasFrame=true;draw(session);
      };
      session.capture=capture;
      capture(video.currentTime);await wrapper.playVideo();return wrapper;
    }
    return {configure,open,stop(){active?.wrapper.destroy();gate.reset();flashes.clear();},sync(next){state={...state,...next};if(active){const session=active,video=session.video;if(session.capture&&video.readyState>=2&&video.currentTime!==session.lastCaptured)session.capture(video.currentTime);else draw(session);}},feedback(side,lane){flashes.set(side,{lane:Number(lane)||0,at:root.performance.now()});if(active)draw(active);},performance(side,lane,hold=0){if(active){gate.performance(side,lane,hold,mediaClock(active.video,undefined,active.start));draw(active);}},release(side,lane){if(active){gate.release(side,lane,mediaClock(active.video,undefined,active.start));draw(active);}},setOverlay(value){overlay=value;if(active)draw(active);},dispose(){active?.wrapper.destroy();canvas.remove();host.classList.remove('dance-source-playback');overlay=null;flashes.clear();gate.reset();}};
  }
  const api={geometry,mapRect,mediaClock,atlasFrame,createPresentedFrameSampler,createPerformanceGate,cameraAt,registeredRect,mount};
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.DanceSourceVideoStage=api;
})(typeof window==='object'?window:globalThis);
