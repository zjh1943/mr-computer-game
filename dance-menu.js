/* Entry and song selection are separate from rhythm input. */
(()=>{
 const countInAt=(elapsed,beat=.5)=>elapsed<0||elapsed>=beat*4?'':['3','2','1','GO'][Math.floor(elapsed/beat)];
 async function prepareCountIn(ctx){const buffers=await Promise.all(['intro3','intro2','intro1','introGo'].map(async name=>{const response=await fetch('./assets/dance-menu/'+name+'.ogg');if(!response.ok)throw Error('倒计时声音读取失败');return ctx.decodeAudioData(await response.arrayBuffer());}));return start=>buffers.forEach((buffer,index)=>{const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;gain.gain.value=.55;source.connect(gain).connect(ctx.destination);source.start(start+index*.5);source.onended=()=>{source.disconnect();gain.disconnect();};});}
 function step(state,action,count){
  let {page,index}=state;index=Math.max(0,Math.min(index,Math.max(0,count-1)));
  if(action==='back')page=page==='play'?'songs':'entry';
  else if(action==='confirm'){if(page==='entry')page='songs';else if(page==='songs'&&count)page='play';}
  else if(page==='songs'&&count&&(['up','down','left','right'].includes(action)))index=(index+(['up','left'].includes(action)?-1:1)+count)%count;
  return {page,index};
 }
 const requiresHorrorConfirmation=track=>!!(track?.horror||track?.friendLikeYou);
 function previewRoles(track){
  if(!track)return [];
  if(track.initial)return ['dad','gf','player'].filter(side=>track.initial[side]).map(side=>({side,id:track.initial[side]}));
  return [...(Array.isArray(track.rivals)?track.rivals:[]).map(id=>({side:'dad',id})),...(track.lead?[{side:'player',id:track.lead}]:[])];
 }
 function previewBackground(track){
  const native={temu:'./assets/dance-video/original-temu/background-source.png','dance-or-die':'./assets/dance-video/original-dance-or-die/background-source-static.png',abandoned:'./assets/dance-video/original-abandoned/layers/INTROBG.png',sprunkin:'./assets/dance-video/original-sprunkin/background-normal.png'};
  return native[track?.originalSource]||track?.horrorBackground||(track?.friendLikeYou?'./assets/friend-like-you/stage-day.png':track?.id==='reference-rainbrawl'?'./assets/dance-reference/rainbrawl/1.png':'./assets/dance-reference/background-1.png');
 }
 function idlePreviewTime(art,time,reduced){const idle=art?.animations?.idle;return reduced?0:time%Math.max(1/24,(idle?.frames?.length||1)/(idle?.fps||24));}
 function selectionStep(state,action,tracks){const next=step(state,action,tracks.length);if(state.page==='songs'&&action==='confirm'&&requiresHorrorConfirmation(tracks[next.index]))return {state,warning:next.index};return {state:next,warning:null};}
 function mount(host,{getTracks,onStart,onStop,onDifficulty=()=>{},onMode=()=>{},isBusy=()=>false}){
  const requestedSong=new URLSearchParams(location.search).get('song'),initialIndex=requestedSong?getTracks().findIndex(t=>t.id===requestedSong):-1;let state={page:initialIndex>=0?'songs':'entry',index:Math.max(0,initialIndex)},tracks=[],disposed=false,enterTimer=0,entering=false;
  const backgroundMusic=new Audio('./assets/dance-menu/menu-music.ogg');backgroundMusic.loop=true;backgroundMusic.volume=.18;const playBackground=()=>backgroundMusic.play().catch(()=>{});
  const overlay=document.createElement('section');overlay.className='dance-menu';overlay.setAttribute('aria-label','节奏盒子选歌');
  overlay.innerHTML='<div class="dance-entry"><img class="dance-title-logo" src="./assets/dance-menu/source-logo.png" alt="Yet Another Sprunki FNF Mod"><canvas class="dance-title-characters" width="878" height="710" role="img" aria-label="Pinki、Simon 和 Gray 的待机动画"></canvas><button class="dance-entry-text" type="button">Press Enter to Begin</button></div><div class="dance-picker" hidden><header><button type="button" data-action="back">← 返回</button><span>选择对战</span><span data-count></span></header><div class="dance-picker-banner"><img data-preview alt="所选游戏预览"></div><div class="dance-picker-body"><div class="dance-track-info"><b>TRACKS</b><div class="dance-picker-list" role="listbox" aria-label="对战曲目"></div></div><div class="dance-picker-preview"><div class="dance-game-choice"><button type="button" data-action="left" aria-label="上一个游戏">◀</button><strong data-title></strong><button type="button" data-action="right" aria-label="下一个游戏">▶</button></div><p data-detail></p><div class="dance-menu-cast" aria-hidden="true"></div><a data-source target="_blank" rel="noopener noreferrer">查看对战视频</a></div></div><footer><button type="button" data-action="up" aria-label="上一首">▲</button><button type="button" data-action="confirm">OK</button><button type="button" data-action="down" aria-label="下一首">▼</button></footer><p class="dance-picker-help">方向键选择 · Enter / OK 开始 · Esc 返回</p></div>';
  host.prepend(overlay);host.classList.add('dance-menu-open','dance-cinematic');
  const settings=document.createElement('label');settings.className='dance-menu-difficulty';settings.textContent='难度 ';const difficulty=document.createElement('select');difficulty.setAttribute('aria-label','选歌难度');for(const [value,name] of [['easy','简单'],['normal','普通'],['extreme','超难']]){const option=document.createElement('option');option.value=value;option.textContent=name;difficulty.append(option);}difficulty.onchange=()=>onDifficulty(difficulty.value);settings.append(difficulty);overlay.querySelector('.dance-game-choice').after(settings);
  const modeLabel=document.createElement('label');modeLabel.className='dance-menu-mode';modeLabel.textContent='玩法 ';const mode=document.createElement('select');mode.setAttribute('aria-label','选歌玩法');for(const [value,name] of [['solo','单人游戏'],['duel','双人同屏 · 一人一边'],['practice','自由练习 · 不会失败'],['watch','观战 · 自动演唱']]){const option=document.createElement('option');option.value=value;option.textContent=name;mode.append(option);}modeLabel.append(mode);settings.after(modeLabel);
  mode.onchange=()=>onMode(mode.value);
  const characterLabel=document.createElement('label');characterLabel.className='dance-menu-character';characterLabel.textContent='选择我方角色 ';const character=document.createElement('select');character.setAttribute('aria-label','选择对战角色');const original=document.createElement('option');original.value='';original.textContent='原曲角色';character.append(original);for(const [id,art] of Object.entries(window.DanceCast||{})){if(!art.audio||art.silent)continue;const option=document.createElement('option');option.value=id;option.textContent=window.DanceCharacterChoice.names[id]||art.name;const partner=window.DanceCharacterChoice.partnerFor(id);if(partner)option.textContent+='（与'+window.DanceCharacterChoice.names[partner]+'合奏）';character.append(option);}characterLabel.append(character);modeLabel.after(characterLabel);const soundNote=document.createElement('small');soundNote.className='dance-character-sound-note';characterLabel.after(soundNote);character.onchange=()=>render();
  const result=document.createElement('section');result.className='dance-round-result';result.hidden=true;result.setAttribute('aria-label','演唱成绩');result.innerHTML='<h2></h2><strong data-score></strong><p></p><button type="button">返回选歌</button>';host.append(result);result.querySelector('button').onclick=()=>{result.hidden=true;controller.show();};
  const exit=document.createElement('button');exit.className='dance-round-exit';exit.textContent='返回选歌';exit.type='button';exit.onclick=()=>controller.results({title:'本次演唱',score:0,detail:'已结束本次演唱'});host.append(exit);
  const warning=document.createElement('dialog');warning.className='dance-horror-warning';warning.setAttribute('aria-labelledby','dance-horror-warning-title');warning.innerHTML='<section><h2 id="dance-horror-warning-title">此是恐怖内容，是否进入？</h2><p data-warning-song></p><div><button type="button" data-warning-ok>OK</button><button type="button" data-warning-cancel>取消</button></div></section>';host.append(warning);let pendingIndex=null,warningTrigger=null;
  function cancelWarning(){pendingIndex=null;if(warning.open)warning.close();warningTrigger?.focus();}
  function askHorror(index){if(!tracks[index]||isBusy())return;pendingIndex=index;warningTrigger=document.activeElement;warning.querySelector('[data-warning-song]').textContent=tracks[index].name;warning.showModal();warning.querySelector('[data-warning-cancel]').focus();}
  warning.querySelector('[data-warning-cancel]').onclick=cancelWarning;warning.addEventListener('cancel',event=>{event.preventDefault();cancelWarning();});
  warning.querySelector('[data-warning-ok]').onclick=()=>{if(pendingIndex===null||isBusy())return;const index=pendingIndex;pendingIndex=null;warning.close();state={page:'play',index};render();onStart(tracks[index],{character:character.value});};
  const entry=overlay.querySelector('.dance-entry'),picker=overlay.querySelector('.dance-picker'),list=overlay.querySelector('.dance-picker-list'),cast=overlay.querySelector('.dance-menu-cast');
  const offlineControls=window.DanceOffline?.mount(picker);
  const banner=overlay.querySelector('.dance-picker-banner'),previewCanvas=document.createElement('canvas');previewCanvas.className='dance-picker-idle';previewCanvas.hidden=true;previewCanvas.setAttribute('role','img');banner.append(previewCanvas);
  const previewContext=previewCanvas.getContext('2d'),previewImages=new Map();let previewGeneration=0,previewScene=null,previewTrack=null,previewLast=-Infinity;
  function previewImage(path){if(!previewImages.has(path)){const image=new Image();image.src=path;const promise=image.decode().then(()=>image).catch(error=>{previewImages.delete(path);throw error;});previewImages.set(path,promise);while(previewImages.size>8)previewImages.delete(previewImages.keys().next().value);}return previewImages.get(path);}
  async function preparePreview(track){
   const token=++previewGeneration;previewScene=null;previewTrack=track;previewLast=-Infinity;previewCanvas.hidden=true;banner.classList.remove('has-idle-preview');
   const roles=previewRoles(track),data=window.DanceReferenceData?.characters;
   if(!roles.length||!window.DanceReference||roles.some(role=>!data?.[role.id]?.animations?.idle?.frames?.length))return;
   try{
    const background=previewBackground(track),paths=[background];
    if(background==='./assets/dance-reference/background-1.png')paths.push('./assets/dance-reference/background-2.png','./assets/dance-reference/background-3.png','./assets/dance-reference/grass-extended.svg');
    const [images]=await Promise.all([Promise.all(paths.map(previewImage)),window.DanceReference.prepare(roles.map(role=>role.id))]);
    if(disposed||token!==previewGeneration)return;
    previewScene={images,beat:60/(track.bpm||100),roles:roles.map(role=>({...role,art:data[role.id],singleFrame:new Set(data[role.id].animations.idle.frames).size===1,canvas:document.createElement('canvas')}))};
    previewCanvas.setAttribute('aria-label',(track.name||'所选曲目')+' · 原版角色待机动画');
   }catch{/* Keep the original selected thumbnail until every native asset is ready. */}
  }
  function drawPreview(now){
   if(state.page!=='songs'||!previewScene||document.hidden)return;
   const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
   const w=Math.max(1,banner.clientWidth),h=Math.max(1,banner.clientHeight),dpr=Math.min(window.devicePixelRatio||1,2);
   const resized=previewCanvas.width!==Math.round(w*dpr)||previewCanvas.height!==Math.round(h*dpr);
   if(now-previewLast<1000/24||reduced&&previewLast!==-Infinity&&!resized)return;previewLast=now;
   if(previewCanvas.width!==Math.round(w*dpr)||previewCanvas.height!==Math.round(h*dpr)){previewCanvas.width=Math.round(w*dpr);previewCanvas.height=Math.round(h*dpr);}
   const g=previewContext;g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#10151f';g.fillRect(0,0,w,h);
   for(const [index,image] of previewScene.images.entries()){
    if(index===0){const scale=Math.max(w/image.naturalWidth,h/image.naturalHeight);g.drawImage(image,(w-image.naturalWidth*scale)/2,(h-image.naturalHeight*scale)/2,image.naturalWidth*scale,image.naturalHeight*scale);}
    else {const layerHeight=h*(index===3?.45:.48),layerWidth=w*(index===3?1.2:1.1),bottom=index===1?h*.48:index===2?h*.73:h;g.drawImage(image,(w-layerWidth)/2,bottom-layerHeight,layerWidth,layerHeight);}
   }
   const roles=previewScene.roles;
   for(const role of roles){
    window.DanceReference.draw(role.canvas,role.id,'idle',idlePreviewTime(role.art,now/1000,reduced));
    if(!role.canvas.dataset.frame)return;
    const ratio=role.canvas.width/role.canvas.height,height=h*(role.side==='gf'?.62:.94),width=height*ratio;
    const x=role.side==='dad'?w*.28:role.side==='player'?w*.72:w*.5;
    const output=role.art.observedPoses?.find(p=>p.pose==='idle')?.outputOrientation,flip=role.art.screenDirections?false:output?output!==(role.side==='player'?'player':'dad'):role.side==='player'?!role.art.flip:!!role.art.flip;
    // Some original idle atlases are a single still; retain those exact pixels
    // and use the same gentle beat bob as the live native stage.
    const bob=role.singleFrame&&!reduced?(1-Math.cos(now/1000/previewScene.beat*Math.PI*2))*h*.006:0;
    g.save();g.translate(x,h*.98-height+bob);if(flip)g.scale(-1,1);g.drawImage(role.canvas,-width/2,0,width,height);g.restore();
   }
   previewCanvas.hidden=false;banner.classList.add('has-idle-preview');
  }
  function render(){
   if(disposed)return;if(state.page==='play')backgroundMusic.pause();else playBackground();tracks=getTracks();state.index=Math.min(state.index,Math.max(0,tracks.length-1));
   overlay.hidden=state.page==='play';host.classList.toggle('dance-menu-open',state.page!=='play');entry.hidden=state.page!=='entry';picker.hidden=state.page!=='songs';
   if(state.page!=='play')result.hidden=true;
   if(state.page!=='songs')return;
   list.replaceChildren();tracks.forEach((track,index)=>{const button=document.createElement('button');button.type='button';button.setAttribute('role','option');button.setAttribute('aria-selected',String(index===state.index));button.dataset.song=track.id;button.textContent=track.name;button.onclick=()=>{state.index=index;render();};button.ondblclick=()=>{if(!requiresHorrorConfirmation(track))dispatch('confirm');};list.append(button);});
   const selected=tracks[state.index];character.disabled=!!selected?.videoAdapted;soundNote.textContent=selected?.originalSource?'原始谱面 · 原图动作 · 离线音轨':selected?.sourceCastCoverage?'原图角色分段校正 · 离线音轨':selected?.videoAdapted?'独立箭头关卡 · 视频取谱 · 合并音轨暂不支持单独换声':character.value&&selected?.video?'此曲的视频暂不支持单独更换我方人声':'';characterLabel.title=selected?.videoAdapted?'此关使用独立角色动画与原曲合并音轨':selected?.video?'此曲由视频播放，角色外观可选，人声暂时保留原曲':'我方使用所选角色的原版音色，对手保持原声';overlay.querySelector('[data-count]').textContent=tracks.length?`${state.index+1} / ${tracks.length}`:'暂无曲目';overlay.querySelector('[data-title]').textContent=selected?.name||'暂无曲目';overlay.querySelector('[data-detail]').textContent=selected?selected.videoAdapted?selected.artist:`${selected.artist} · ${selected.bpm} BPM`:'';
   overlay.querySelector('[data-preview]').src=selected?.menuPreview||'./assets/dance-menu/sprunki-preview.png';
   if(previewTrack!==selected)preparePreview(selected);
   const source=overlay.querySelector('[data-source]');source.hidden=!selected?.videoSource&&!selected?.video;source.href=selected?.videoSource||(selected?.video?'https://www.youtube.com/watch?v='+selected.video:'#');
   cast.replaceChildren();
   list.querySelector('[aria-selected="true"]')?.scrollIntoView({block:'nearest'});
  }
  function dispatch(action){if(warning.open){if(action==='back')cancelWarning();else if(action==='confirm')warning.querySelector('[data-warning-ok]').click();return;}if(isBusy()||entering)return;if(!result.hidden){if(action==='back'||action==='confirm')controller.show();return;}if(state.page==='play'&&action==='back'){exit.onclick();return;}if(state.page!=='play')playBackground();const cue=new Audio('./assets/dance-menu/'+(action==='confirm'?'confirmMenu':action==='back'?'cancelMenu':'scrollMenu')+'.ogg');cue.volume=.22;cue.play().catch(()=>{});
   const proceed=()=>{const previous=state.page,next=selectionStep(state,action,tracks);if(next.warning!==null){askHorror(next.warning);return;}state=next.state;render();if(previous!=='play'&&state.page==='play')onStart(tracks[state.index],{character:character.value});else if(previous==='play'&&state.page!=='play')onStop();};
   if(state.page==='entry'&&action==='confirm'){entering=true;entry.classList.add('is-entering');enterTimer=setTimeout(()=>{entering=false;entry.classList.remove('is-entering');if(!disposed)proceed();},650);}else proceed();
  }
  overlay.querySelector('.dance-entry-text').onclick=()=>dispatch('confirm');overlay.querySelectorAll('[data-action]').forEach(button=>button.onclick=()=>dispatch(button.dataset.action));
  const key=event=>{if(warning.open){if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();cancelWarning();}else if(event.key==='Enter'){event.preventDefault();event.stopImmediatePropagation();(document.activeElement===warning.querySelector('[data-warning-ok]')?warning.querySelector('[data-warning-ok]'):warning.querySelector('[data-warning-cancel]')).click();}return;}if(event.repeat||/^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName))return;const action={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Enter:'confirm',' ':'confirm',Escape:'back'}[event.key];if(!action||state.page==='play'&&result.hidden&&action!=='back')return;event.preventDefault();event.stopImmediatePropagation();dispatch(action);};
  const titleImage=new Image();titleImage.src='./assets/dance-menu/title-characters.png';let titleFrames=[],raf=0,lastFrame=-1;
  fetch('./assets/dance-menu/title-frames.json').then(response=>{if(!response.ok)throw Error('title frames');return response.json();}).then(frames=>{titleFrames=frames;}).catch(()=>{});
  const titleCanvas=overlay.querySelector('.dance-title-characters'),titleContext=titleCanvas.getContext('2d');
  function animate(now){if(disposed)return;raf=requestAnimationFrame(animate);drawPreview(now);if(state.page!=='entry'||!titleFrames.length||!titleImage.complete||!titleImage.naturalWidth)return;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,index=reduced?0:Math.floor(now/70)%titleFrames.length;if(index===lastFrame)return;lastFrame=index;const frame=titleFrames[index];titleContext.clearRect(0,0,878,710);titleContext.drawImage(titleImage,Number(frame.x),Number(frame.y),Number(frame.width),Number(frame.height),0,0,878,710);}
  raf=requestAnimationFrame(animate);document.addEventListener('keydown',key,true);render();
  const controller={show(){if(isBusy())return;cancelWarning();onStop();result.hidden=true;state.page='songs';render();},hide(){result.hidden=true;state.page='play';render();},setExit(action){exit.onclick=action;},results({title='演唱结束',score=0,detail=''}){onStop();state.page='play';render();result.hidden=false;playBackground();result.querySelector('h2').textContent=title;result.querySelector('[data-score]').textContent='得分 '+score;result.querySelector('p').textContent=detail;},dispose(){offlineControls?.dispose();cancelWarning();warning.remove();disposed=true;clearTimeout(enterTimer);backgroundMusic.pause();backgroundMusic.removeAttribute('src');backgroundMusic.load();cancelAnimationFrame(raf);document.removeEventListener('keydown',key,true);overlay.remove();result.remove();exit.remove();host.classList.remove('dance-menu-open','dance-cinematic');}};return controller;
 }
 const api={step,selectionStep,requiresHorrorConfirmation,mount,countInAt,prepareCountIn,previewRoles,previewBackground,idlePreviewTime};if(typeof module!=='undefined')module.exports=api;else window.DanceMenu=api;
})();
