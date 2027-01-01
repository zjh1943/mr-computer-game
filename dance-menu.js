/* Entry and song selection are separate from rhythm input. */
(()=>{
 const playModes=(floorAvailable=true)=>[['solo','单人游戏'],...(floorAvailable?[['floor','体感踩格']]:[]),['duel','双人同屏 · 一人一边'],['practice','自由练习 · 不会失败'],['watch','观战 · 自动演唱']];
 const startOptions=(mode,character)=>({mode,character});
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
  const roles=track.initial?['dad','gf','player'].filter(side=>track.initial[side]).map(side=>({side,id:track.initial[side]})):[...(Array.isArray(track.rivals)?track.rivals:[]).map(id=>({side:'dad',id})),...(track.lead?[{side:'player',id:track.lead}]:[])];
  const seen=new Set(roles.map(r=>r.id));for(const event of track.events||[])if(event.character&&!seen.has(event.character)){seen.add(event.character);roles.push({side:event.side,id:event.character});}return roles;
 }
 function previewBackground(track){
  if(track?.sourceStage)return track.sourceStage.background;
  const native={temu:'./assets/dance-video/original-temu/background-source.png','dance-or-die':'./assets/dance-video/original-dance-or-die/background-source-static.png',abandoned:'./assets/dance-video/original-abandoned/layers/INTROBG.png',sprunkin:'./assets/dance-video/original-sprunkin/background-normal.png'};
  return native[track?.originalSource]||track?.horrorBackground||(track?.friendLikeYou?'./assets/friend-like-you/stage-day.png':track?.id==='reference-rainbrawl'?'./assets/dance-reference/rainbrawl/1.png':'./assets/dance-reference/background-1.png');
 }
 function previewIdleArt(id,data){const art=data?.[id];if(art){const animation=art.animations?.idle?'idle':Object.keys(art.animations||{}).find(k=>art.animations[k].sourcePrefix==='idle');return animation?{...art,previewAnimation:animation}:null;}if(id==='black')return {image:'./assets/friend-like-you/frame-poses/black-idle.png',standalone:true,previewAnimation:'idle',animations:{idle:{frames:[0],fps:30}}};return null;}
 function idlePreviewTime(art,time,reduced){const idle=art?.animations?.idle;return reduced?0:time%Math.max(1/24,(idle?.frames?.length||1)/(idle?.fps||24));}
 function selectionStep(state,action,tracks){const next=step(state,action,tracks.length);if(state.page==='songs'&&action==='confirm'&&requiresHorrorConfirmation(tracks[next.index]))return {state,warning:next.index};return {state:next,warning:null};}
 function mount(host,{getTracks,onStart,onStop,onDifficulty=()=>{},onMode=()=>{},canUseFloor=()=>true,isBusy=()=>false}){
  const groups=[['all','全部合集'],['yas','Yet Another Sprunki'],['reference','Sprunki FNF'],['sprunkin','Sprunkin'],['dance-or-die','Dance or Die'],['abandoned','Abandoned'],['temu','Temu'],['video','其他节奏盒子'],['mix','合奏']];
  function collectionOf(t){if(t.sourceCollection==='yet-another'||t.id.startsWith('yas-'))return 'yas';if(t.originalSource)return t.originalSource;if(t.videoAdapted)return 'video';if(t.id.startsWith('mix-'))return 'mix';return 'reference';}
  const requestedSong=new URLSearchParams(location.search).get('song'),requestedTrack=getTracks().find(t=>t.id===requestedSong);
  let collection=requestedTrack?collectionOf(requestedTrack):'yas';
  const collectionTracks=()=>getTracks().filter(t=>collection==='all'||collectionOf(t)===collection);
  const initialIndex=collectionTracks().findIndex(t=>t.id===requestedSong);
  let state={page:initialIndex>=0?'songs':'entry',index:Math.max(0,initialIndex)},tracks=[],disposed=false,enterTimer=0,entering=false;
  const backgroundMusic=new Audio('./assets/dance-menu/menu-music.ogg');backgroundMusic.loop=true;backgroundMusic.volume=.18;const playBackground=()=>backgroundMusic.play().catch(()=>{});
  const overlay=document.createElement('section');overlay.className='dance-menu';overlay.setAttribute('aria-label','节奏盒子选歌');
  overlay.innerHTML='<div class="dance-entry"><img class="dance-title-logo" src="./assets/dance-menu/source-logo.png" alt="Yet Another Sprunki FNF Mod"><canvas class="dance-title-characters" width="878" height="710" role="img" aria-label="Pinki、Simon 和 Gray 的待机动画"></canvas><button class="dance-entry-text" type="button">Press Enter to Begin</button></div><div class="dance-picker" hidden><header><button type="button" data-action="back">← 返回</button><span>选择对战</span><span data-count></span></header><div class="dance-picker-banner"><img data-preview alt="所选游戏预览"></div><div class="dance-picker-body"><div class="dance-track-info"><b>TRACKS</b><div class="dance-picker-list" role="listbox" aria-label="对战曲目"></div></div><div class="dance-picker-preview"><div class="dance-game-choice"><button type="button" data-action="left" aria-label="上一个游戏">◀</button><strong data-title></strong><button type="button" data-action="right" aria-label="下一个游戏">▶</button></div><p data-detail></p><div class="dance-menu-cast" aria-hidden="true"></div><a data-source target="_blank" rel="noopener noreferrer">查看对战视频</a></div></div><footer><button type="button" data-action="up" aria-label="上一首">▲</button><button type="button" data-action="confirm">OK</button><button type="button" data-action="down" aria-label="下一首">▼</button></footer><p class="dance-picker-help">方向键选择 · Enter / OK 开始 · Esc 返回</p></div>';
  host.prepend(overlay);host.classList.add('dance-menu-open','dance-cinematic');
  const recordKey=track=>'dance-record:'+track.id+':'+difficulty.value+':'+mode.value;
  function bestScore(track){try{const value=localStorage.getItem(recordKey(track));return value===null?null:Number(value);}catch{return null;}}
  function recordScore(track,score){if(!track||mode.value==='watch'||mode.value==='practice'||!Number.isFinite(score))return null;const old=bestScore(track);if(old===null||score>old){try{localStorage.setItem(recordKey(track),String(score));}catch{}return score;}return old;}
  const collectionLabel=document.createElement('label');collectionLabel.className='dance-menu-collection';collectionLabel.textContent='合集 ';const collectionSelect=document.createElement('select');collectionSelect.setAttribute('aria-label','选择合集');for(const [id,name] of groups){if(id!=='all'&&!getTracks().some(t=>collectionOf(t)===id))continue;const o=document.createElement('option');o.value=id;o.textContent=name;collectionSelect.append(o);}collectionSelect.value=collection;collectionLabel.append(collectionSelect);overlay.querySelector('.dance-game-choice').before(collectionLabel);collectionSelect.onchange=()=>{collection=collectionSelect.value;state.index=0;render();};
  const extras=document.createElement('div');extras.className='dance-menu-extras';
  const versionLabel=document.createElement('label');versionLabel.textContent='画面版本 ';
  const versionSelect=document.createElement('select');versionSelect.setAttribute('aria-label','画面版本');
  const versions=[['classic','经典'],['neon','霓虹'],['retro','复古'],['soft','柔光'],['mono','黑白']];
  for(const [id,name] of versions){const option=document.createElement('option');option.value=id;option.textContent=name;versionSelect.append(option);}
  let savedVersion='classic';try{savedVersion=localStorage.getItem('dance-visual-version')||'classic';}catch{}
  versionSelect.value=versions.some(v=>v[0]===savedVersion)?savedVersion:'classic';
  function applyVersion(){host.dataset.visualVersion=versionSelect.value;try{localStorage.setItem('dance-visual-version',versionSelect.value);}catch{}}
  versionSelect.onchange=applyVersion;applyVersion();versionLabel.append(versionSelect);extras.append(versionLabel);
  const stage3dLink=document.createElement('a');stage3dLink.href='/sprunki-3d.html';stage3dLink.textContent='3D 拖拽舞台';stage3dLink.className='dance-3d-link';extras.append(stage3dLink);
  const videoButton=document.createElement('button');videoButton.type='button';videoButton.textContent='视频收藏';extras.append(videoButton);
  overlay.querySelector('.dance-game-choice').before(extras);
  const videoDialog=document.createElement('dialog');videoDialog.className='dance-video-gallery';videoDialog.innerHTML='<header><strong>视频收藏</strong><button type="button" data-close>关闭</button></header><label>选择视频 <select data-video-list></select></label><p data-video-info></p><div data-video-player></div><button type="button" data-video-play>播放所选视频</button>';host.append(videoDialog);
  const videoList=videoDialog.querySelector('[data-video-list]'),videoInfo=videoDialog.querySelector('[data-video-info]'),playerArea=videoDialog.querySelector('[data-video-player]');let videoCatalog=[];
  function clearVideo(){const v=playerArea.querySelector('video');if(v){v.pause();v.removeAttribute('src');v.load();}playerArea.replaceChildren();}
  function describeVideo(){const v=videoCatalog[Number(videoList.value)];videoInfo.textContent=v?(v.author+' · '+Math.floor(v.duration/60)+':'+String(v.duration%60).padStart(2,'0')+(v.horror?' · 含恐怖内容':'')):'';}
  videoButton.onclick=async()=>{backgroundMusic.pause();videoDialog.showModal();if(videoCatalog.length)return;videoInfo.textContent='正在读取视频目录…';try{const response=await fetch('/assets/sprunki-videos/catalog.json');if(!response.ok)throw Error();const data=await response.json();videoCatalog=data.videos.filter(v=>v.file?.startsWith('/assets/sprunki-videos/')&&!v.file.includes('..'));videoList.replaceChildren();videoCatalog.forEach((v,i)=>{const o=document.createElement('option');o.value=i;o.textContent=v.title;videoList.append(o);});describeVideo();}catch{videoInfo.textContent='视频目录读取失败，请重试。';}};
  videoList.onchange=()=>{clearVideo();describeVideo();};
  videoDialog.querySelector('[data-video-play]').onclick=()=>{const v=videoCatalog[Number(videoList.value)];if(!v)return;if(v.horror&&!window.confirm('此视频含恐怖内容，是否播放？'))return;clearVideo();const video=document.createElement('video');video.controls=true;video.playsInline=true;video.src=v.file;video.poster=v.poster;playerArea.append(video);video.play().catch(()=>{});};
  videoDialog.querySelector('[data-close]').onclick=()=>videoDialog.close();videoDialog.addEventListener('close',()=>{clearVideo();if(state.page!=='play')playBackground();});
  const settings=document.createElement('label');settings.className='dance-menu-difficulty';settings.textContent='难度 ';const difficulty=document.createElement('select');difficulty.setAttribute('aria-label','选歌难度');for(const [value,name] of [['easy','简单'],['normal','普通'],['extreme','超难']]){const option=document.createElement('option');option.value=value;option.textContent=name;difficulty.append(option);}difficulty.onchange=()=>{onDifficulty(difficulty.value);render();};settings.append(difficulty);overlay.querySelector('.dance-game-choice').after(settings);
  const modeLabel=document.createElement('label');modeLabel.className='dance-menu-mode';modeLabel.textContent='玩法 ';const mode=document.createElement('select');mode.setAttribute('aria-label','选歌玩法');for(const [value,name] of playModes(true)){const option=document.createElement('option');option.value=value;option.textContent=name;mode.append(option);}modeLabel.append(mode);settings.after(modeLabel);
  mode.onchange=()=>{onMode(mode.value);render();};
  const floorOption=[...mode.options].find(option=>option.value==='floor');
  function syncFloorOption(){const available=canUseFloor();floorOption.hidden=floorOption.disabled=!available;if(!available&&state.page!=='play'&&mode.value==='floor'){mode.value='solo';onMode('solo');}}
  syncFloorOption();
  const characterLabel=document.createElement('label');characterLabel.className='dance-menu-character';characterLabel.textContent='选择我方角色 ';const character=document.createElement('select');character.setAttribute('aria-label','选择对战角色');const original=document.createElement('option');original.value='';original.textContent='原曲角色';character.append(original);for(const [id,art] of Object.entries(window.DanceCast||{})){if(!art.audio||art.silent)continue;const option=document.createElement('option');option.value=id;option.textContent=window.DanceCharacterChoice.names[id]||art.name;const partner=window.DanceCharacterChoice.partnerFor(id);if(partner)option.textContent+='（与'+window.DanceCharacterChoice.names[partner]+'合奏）';character.append(option);}characterLabel.append(character);modeLabel.after(characterLabel);const soundNote=document.createElement('small');soundNote.className='dance-character-sound-note';characterLabel.after(soundNote);character.onchange=()=>render();
  const result=document.createElement('section');result.className='dance-round-result';result.hidden=true;result.setAttribute('aria-label','演唱成绩');result.innerHTML='<h2></h2><strong data-score></strong><p></p><div class="dance-result-actions"><button type="button" data-retry>再玩一次</button><button type="button" data-back>返回选歌</button></div>';host.append(result);result.querySelector('[data-back]').onclick=()=>{result.hidden=true;controller.show();};result.querySelector('[data-retry]').onclick=()=>{if(isBusy())return;const track=tracks[state.index];if(!track)return;result.hidden=true;onStop();controller.hide();onStart(track,startOptions(mode.value,character.value));};
  const exit=document.createElement('button');exit.className='dance-round-exit';exit.textContent='返回选歌';exit.type='button';exit.onclick=()=>controller.results({title:'本次演唱',score:0,detail:'已结束本次演唱'});host.append(exit);
  const warning=document.createElement('dialog');warning.className='dance-horror-warning';warning.setAttribute('aria-labelledby','dance-horror-warning-title');warning.innerHTML='<section><h2 id="dance-horror-warning-title">此是恐怖内容，是否进入？</h2><p data-warning-song></p><div><button type="button" data-warning-ok>OK</button><button type="button" data-warning-cancel>取消</button></div></section>';host.append(warning);let pendingIndex=null,warningTrigger=null;
  function cancelWarning(){pendingIndex=null;if(warning.open)warning.close();warningTrigger?.focus();}
  function askHorror(index){if(!tracks[index]||isBusy())return;pendingIndex=index;warningTrigger=document.activeElement;warning.querySelector('[data-warning-song]').textContent=tracks[index].name;warning.showModal();warning.querySelector('[data-warning-cancel]').focus();}
  warning.querySelector('[data-warning-cancel]').onclick=cancelWarning;warning.addEventListener('cancel',event=>{event.preventDefault();cancelWarning();});
  warning.querySelector('[data-warning-ok]').onclick=()=>{if(pendingIndex===null||isBusy())return;const index=pendingIndex;pendingIndex=null;warning.close();state={page:'play',index};render();onStart(tracks[index],startOptions(mode.value,character.value));};
  const entry=overlay.querySelector('.dance-entry'),picker=overlay.querySelector('.dance-picker'),list=overlay.querySelector('.dance-picker-list'),cast=overlay.querySelector('.dance-menu-cast');
  const offlineControls=window.DanceOffline?.mount(picker);
  const banner=overlay.querySelector('.dance-picker-banner'),previewCanvas=document.createElement('canvas');previewCanvas.className='dance-picker-idle';previewCanvas.hidden=true;previewCanvas.setAttribute('role','img');banner.append(previewCanvas);const nativePreview=document.createElement('div');nativePreview.className='dance-preview-native';nativePreview.hidden=true;banner.append(nativePreview);let nativeController=null,nativeStage=null;
  const previewContext=previewCanvas.getContext('2d'),previewImages=new Map();let previewGeneration=0,previewScene=null,previewTrack=null,previewLast=-Infinity,sourceScenesPromise=null;
  function sourceScenes(){if(!sourceScenesPromise)sourceScenesPromise=fetch('./assets/dance-menu/source-scenes/metadata.json').then(r=>{if(!r.ok)throw Error('Original scene metadata missing');return r.json();}).then(value=>{Object.assign(window.DanceReferenceData.characters,{girlfriend:value.characters.girlfriend});return value;}).catch(error=>{sourceScenesPromise=null;throw error;});return sourceScenesPromise;}
  function previewImage(path){if(!previewImages.has(path)){const image=new Image();image.src=path;const promise=image.decode().then(()=>image).catch(error=>{previewImages.delete(path);throw error;});previewImages.set(path,promise);while(previewImages.size>8)previewImages.delete(previewImages.keys().next().value);}return previewImages.get(path);}
  async function prepareYetAnotherPreview(track){
   const token=++previewGeneration;nativeController?.dispose();nativeController=null;nativePreview.replaceChildren();nativePreview.hidden=true;previewTrack=track;previewScene=null;previewCanvas.hidden=true;banner.classList.remove('has-idle-preview','has-native-preview');
   try{
    const roles=['dad','gf','player'].map(role=>({role,id:track.initial?.[role]})).filter(r=>r.id);
    const [back,front]=await Promise.all([previewImage(track.sourceStage.background),previewImage(track.sourceStage.foreground),window.DanceReference.prepare(roles.map(r=>r.id))]);
    if(disposed||token!==previewGeneration)return;
    for(const role of roles)role.canvas=document.createElement('canvas');
    previewScene={kind:'yet-another',track,back,front,roles};previewLast=-Infinity;
   }catch(error){if(token===previewGeneration)console.warn('合集预览加载失败',error);}
  }
  async function preparePreview(track){
   const token=++previewGeneration;nativeController?.dispose();nativeController=null;nativePreview.replaceChildren();nativePreview.hidden=true;previewScene=null;previewTrack=track;previewLast=-Infinity;previewCanvas.hidden=true;banner.classList.remove('has-idle-preview','has-native-preview');
   const data=window.DanceReferenceData?.characters;
   try{
    const [,sceneSources]=await Promise.all([window.DancePreviewLayout.load(),sourceScenes()]);if(disposed||token!==previewGeneration)return;
    const sourceLayout=window.DancePreviewLayout.layout(track,null,banner.clientWidth,banner.clientHeight,data);
    if(!sourceLayout)return;
    if(sourceLayout.kind==='native-stage'){
     const modules={temu:window.DanceTemuStage,'dance-or-die':window.DanceOrDieStage,abandoned:window.DanceAbandonedStage,sprunkin:window.DanceSprunkinStage};
     nativeStage=document.createElement('div');nativeStage.className='dance-stage';nativePreview.append(nativeStage);nativePreview.setAttribute('role','img');nativePreview.setAttribute('aria-label',track.name+' · 原作场景待机');nativePreview.hidden=false;
     nativeController=modules[track.originalSource].mount({host:nativePreview,stage:nativeStage});previewScene={kind:'native-stage',track,referenceTime:sourceLayout.referenceTime,beat:60/(track.bpm||100)};banner.classList.add('has-native-preview');return;
    }
    const roles=sourceLayout.placements.map(p=>({id:p.id,side:p.facing==='left'?'player':'dad'}));window.DanceReference.retain(roles.map(role=>role.id));
    if(!roles.length||roles.some(role=>!previewIdleArt(role.id,data)))return;
    const sourceScene=sceneSources.scenes[sourceLayout.scene],paths=sourceScene.backgroundPaths;
    const propPaths=[...new Set(sourceLayout.props.filter(p=>p.image).map(p=>p.image))];const [images,propImages]=await Promise.all([Promise.all(paths.map(previewImage)),Promise.all(propPaths.map(previewImage)),window.DanceReference.prepare(roles.map(role=>role.id))]);
    if(disposed||token!==previewGeneration)return;
    previewScene={kind:'poster',track,images,sourceScene,props:new Map(propPaths.map((path,index)=>[path,propImages[index]])),roles:roles.map(role=>({ ...role,art:previewIdleArt(role.id,data),canvas:document.createElement('canvas'),bounds:null }))};
    previewCanvas.setAttribute('aria-label',(track.name||'所选曲目')+' · 按原图站位待机');
   }catch{/* Preserve the supplied source cover while original scene files are unavailable. */}
  }
  function drawPreview(now){
   if(state.page==='songs'&&previewScene?.kind==='yet-another'&&!document.hidden){
    if(now-previewLast<1000/24)return;previewLast=now;
    const w=Math.max(1,banner.clientWidth),h=Math.max(1,banner.clientHeight),dpr=Math.min(window.devicePixelRatio||1,2);
    if(previewCanvas.width!==Math.round(w*dpr)||previewCanvas.height!==Math.round(h*dpr)){previewCanvas.width=Math.round(w*dpr);previewCanvas.height=Math.round(h*dpr);}
    const g=previewContext,{back,front,roles}=previewScene;g.setTransform(dpr,0,0,dpr,0,0);
    const scale=Math.max(w/back.naturalWidth,h/back.naturalHeight),bw=back.naturalWidth*scale,bh=back.naturalHeight*scale,x=(w-bw)/2,y=(h-bh)/2;
    g.drawImage(back,x,y,bw,bh);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    for(const role of roles){window.DanceReference.draw(role.canvas,role.id,'idle',reduced?0:now/1000);
     if(!role.canvas.dataset.frame)continue;
     if(!role.bounds){const c=role.canvas,px=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let x0=c.width,y0=c.height,x1=-1,y1=-1;
     for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(px[(y*c.width+x)*4+3]>32){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
     if(x1<x0)continue;role.bounds={x:x0,y:y0,width:x1-x0+1,height:y1-y0+1};}
     const b=role.bounds,center=roles.length===2?(role.role==='player'?.82:.18):({dad:.24,gf:.43,player:.82}[role.role]);
     const scale=Math.min(h*.82/b.height,w*.28/b.width),width=b.width*scale,height=b.height*scale;
     g.save();g.translate(w*center,h*.94);if(role.role!=='player')g.scale(-1,1);g.drawImage(role.canvas,b.x,b.y,b.width,b.height,-width/2,-height,width,height);g.restore();
    }
    g.drawImage(front,x,y,bw,bh);previewCanvas.hidden=false;banner.classList.add('has-idle-preview');return;
   }
   if(state.page!=='songs'||!previewScene||document.hidden)return;if(previewScene.kind==='native-stage'){const h=Math.max(1,banner.clientHeight);nativePreview.style.width=Math.min(banner.clientWidth,h*1280/720)+'px';nativeController.sync(previewScene.track,previewScene.referenceTime+(matchMedia('(prefers-reduced-motion: reduce)').matches?0:now/1000%previewScene.beat));return;}
   const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
   const w=Math.max(1,banner.clientWidth),h=Math.max(1,banner.clientHeight),dpr=Math.min(window.devicePixelRatio||1,2);
   const resized=previewCanvas.width!==Math.round(w*dpr)||previewCanvas.height!==Math.round(h*dpr);
   if(now-previewLast<1000/24||reduced&&previewLast!==-Infinity&&!resized)return;previewLast=now;
   if(previewCanvas.width!==Math.round(w*dpr)||previewCanvas.height!==Math.round(h*dpr)){previewCanvas.width=Math.round(w*dpr);previewCanvas.height=Math.round(h*dpr);}
   const g=previewContext;g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#10151f';g.fillRect(0,0,w,h);
   const sky=previewScene.images[0],skyScale=Math.max(w/sky.naturalWidth,h/sky.naturalHeight);g.drawImage(sky,(w-sky.naturalWidth*skyScale)/2,(h-sky.naturalHeight*skyScale)/2,sky.naturalWidth*skyScale,sky.naturalHeight*skyScale);
   if(!previewScene.floorColor){const sample=document.createElement('canvas');sample.width=sample.height=1;const ctx=sample.getContext('2d');const foreground=previewScene.images.at(-1);ctx.drawImage(foreground,foreground.naturalWidth/2,foreground.naturalHeight/2,1,1,0,0,1,1);const color=ctx.getImageData(0,0,1,1).data;previewScene.floorColor=color[3]>240?'rgb('+color[0]+','+color[1]+','+color[2]+')':null;}if(previewScene.floorColor){g.fillStyle=previewScene.floorColor;g.fillRect(0,h*.8,w,h*.2);}
   const sourceLayers=previewScene.sourceScene.layers.filter(layer=>!layer.front&&previewScene.sourceScene.backgroundPaths.includes(layer.image));
   const layers=previewScene.images.map((image,index)=>({image,source:sourceLayers.find(layer=>layer.image===previewScene.sourceScene.backgroundPaths[index])})).filter(layer=>layer.source);
   const x0=Math.min(...layers.map(l=>l.source.position[0])),y0=Math.min(...layers.map(l=>l.source.position[1])),x1=Math.max(...layers.map(l=>l.source.position[0]+l.image.naturalWidth*l.source.scale[0])),y1=Math.max(...layers.map(l=>l.source.position[1]+l.image.naturalHeight*l.source.scale[1]));
   const backgroundScale=Math.max(w/(x1-x0),h/(y1-y0)),backgroundX=(w-(x1-x0)*backgroundScale)/2,backgroundY=(h-(y1-y0)*backgroundScale)/2;
   for(const layer of layers.slice(1)){const source=layer.source;g.drawImage(layer.image,backgroundX+(source.position[0]-x0)*backgroundScale,backgroundY+(source.position[1]-y0)*backgroundScale,layer.image.naturalWidth*source.scale[0]*backgroundScale,layer.image.naturalHeight*source.scale[1]*backgroundScale);}
   const placement=window.DancePreviewLayout.layout(previewScene.track,null,w,h,window.DanceReferenceData.characters);if(!placement)return;
   const foregroundProps=placement.props.filter(p=>p.image).sort((a,b)=>(a.z||0)-(b.z||0));let propIndex=0;const drawProp=prop=>{const image=previewScene.props.get(prop.image);if(image)g.drawImage(image,prop.x,prop.y,prop.width,prop.height);};
   for(const p of placement.placements.slice().sort((a,b)=>(a.z||0)-(b.z||0))){while(propIndex<foregroundProps.length&&(foregroundProps[propIndex].z||0)<(p.z||0))drawProp(foregroundProps[propIndex++]);
    const role=previewScene.roles.find(role=>role.id===p.id);if(!role)continue;
    window.DanceReference.draw(role.canvas,role.id,role.art.previewAnimation,idlePreviewTime({animations:{idle:role.art.animations[role.art.previewAnimation]}},now/1000,reduced));
    if(!role.canvas.dataset.frame)return;
    if(!role.bounds){const pixels=role.canvas.getContext('2d').getImageData(0,0,role.canvas.width,role.canvas.height).data;let x0=role.canvas.width,y0=role.canvas.height,x1=-1,y1=-1;for(let y=0;y<role.canvas.height;y++)for(let x=0;x<role.canvas.width;x++)if(pixels[(y*role.canvas.width+x)*4+3]>24){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}if(x1<x0)continue;role.bounds={x:x0,y:y0,width:x1-x0+1,height:y1-y0+1};}
    const b=role.bounds,scale=Math.min(p.width/b.width,p.height/b.height),flip=p.facing==='front'?false:p.facing==='left'?!role.art.flip:!!role.art.flip;
    g.save();g.translate(p.x+p.width/2,p.y+p.height);g.scale(flip?-scale:scale,scale);g.drawImage(role.canvas,-b.x-b.width/2,-b.y-b.height);g.restore();
   }
   while(propIndex<foregroundProps.length)drawProp(foregroundProps[propIndex++]);
   previewCanvas.hidden=false;banner.classList.add('has-idle-preview');
  }
  function render(){
   if(disposed)return;if(state.page==='play'){backgroundMusic.pause();window.DanceReference?.retain([]);}else playBackground();tracks=collectionTracks();state.index=Math.min(state.index,Math.max(0,tracks.length-1));
   overlay.hidden=state.page==='play';host.classList.toggle('dance-menu-open',state.page!=='play');entry.hidden=state.page!=='entry';picker.hidden=state.page!=='songs';
   if(state.page!=='play')result.hidden=true;
   if(state.page!=='songs')return;
   list.replaceChildren();tracks.forEach((track,index)=>{const button=document.createElement('button');button.type='button';button.setAttribute('role','option');button.setAttribute('aria-selected',String(index===state.index));button.dataset.song=track.id;button.textContent=track.name;button.onclick=()=>{state.index=index;render();};button.ondblclick=()=>{if(!requiresHorrorConfirmation(track))dispatch('confirm');};list.append(button);});
   const selected=tracks[state.index];character.disabled=!!selected?.videoAdapted;soundNote.textContent=selected?.sourceCollection==='yet-another'?'本机模组原谱 · 原图集 · 离线分轨':selected?.originalSource?'原始谱面 · 原图动作 · 离线音轨':selected?.sourceCastCoverage?'原图角色分段校正 · 离线音轨':selected?.videoAdapted?'独立箭头关卡 · 视频取谱 · 合并音轨暂不支持单独换声':character.value&&selected?.video?'此曲的视频暂不支持单独更换我方人声':'';characterLabel.title=selected?.videoAdapted?'此关使用独立角色动画与原曲合并音轨':selected?.video?'此曲由视频播放，角色外观可选，人声暂时保留原曲':'我方使用所选角色的原版音色，对手保持原声';overlay.querySelector('[data-count]').textContent=tracks.length?`${state.index+1} / ${tracks.length}`:'暂无曲目';overlay.querySelector('[data-title]').textContent=selected?.name||'暂无曲目';const best=selected?bestScore(selected):null;
   overlay.querySelector('[data-detail]').textContent=selected?[selected.artist,selected.variantLabel,selected.bpm+' BPM','最高分 '+(best===null?'—':best)].filter(Boolean).join(' · '):'';
   overlay.querySelector('[data-preview]').src=selected?.menuPreview||'./assets/dance-menu/sprunki-preview.png';
   if(previewTrack!==selected){if(selected?.sourceStage)prepareYetAnotherPreview(selected);else preparePreview(selected);}
   const source=overlay.querySelector('[data-source]');source.hidden=!selected?.videoSource&&!selected?.video;source.href=selected?.videoSource||(selected?.video?'https://www.youtube.com/watch?v='+selected.video:'#');
   cast.replaceChildren();
   list.querySelector('[aria-selected="true"]')?.scrollIntoView({block:'nearest'});
  }
  function dispatch(action){if(warning.open){if(action==='back')cancelWarning();else if(action==='confirm')warning.querySelector('[data-warning-ok]').click();return;}if(isBusy()||entering)return;if(!result.hidden){if(action==='back'||action==='confirm')controller.show();return;}if(state.page==='play'&&action==='back'){exit.onclick();return;}if(state.page!=='play')playBackground();const cue=new Audio('./assets/dance-menu/'+(action==='confirm'?'confirmMenu':action==='back'?'cancelMenu':'scrollMenu')+'.ogg');cue.volume=.22;cue.play().catch(()=>{});
   const proceed=()=>{const previous=state.page,next=selectionStep(state,action,tracks);if(next.warning!==null){askHorror(next.warning);return;}state=next.state;render();if(previous!=='play'&&state.page==='play')onStart(tracks[state.index],startOptions(mode.value,character.value));else if(previous==='play'&&state.page!=='play')onStop();};
   if(state.page==='entry'&&action==='confirm'){entering=true;entry.classList.add('is-entering');enterTimer=setTimeout(()=>{entering=false;entry.classList.remove('is-entering');if(!disposed)proceed();},650);}else proceed();
  }
  overlay.querySelector('.dance-entry-text').onclick=()=>dispatch('confirm');overlay.querySelectorAll('[data-action]').forEach(button=>button.onclick=()=>dispatch(button.dataset.action));
  const key=event=>{if(warning.open){if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();cancelWarning();}else if(event.key==='Enter'){event.preventDefault();event.stopImmediatePropagation();(document.activeElement===warning.querySelector('[data-warning-ok]')?warning.querySelector('[data-warning-ok]'):warning.querySelector('[data-warning-cancel]')).click();}return;}if(event.repeat||/^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName))return;const action={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Enter:'confirm',' ':'confirm',Escape:'back'}[event.key];if(!action||state.page==='play'&&result.hidden&&action!=='back')return;event.preventDefault();event.stopImmediatePropagation();dispatch(action);};
  const titleImage=new Image();titleImage.src='./assets/dance-menu/title-characters.png';let titleFrames=[],raf=0,lastFrame=-1;
  fetch('./assets/dance-menu/title-frames.json').then(response=>{if(!response.ok)throw Error('title frames');return response.json();}).then(frames=>{titleFrames=frames;}).catch(()=>{});
  const titleCanvas=overlay.querySelector('.dance-title-characters'),titleContext=titleCanvas.getContext('2d');
  function animate(now){if(disposed)return;raf=requestAnimationFrame(animate);syncFloorOption();drawPreview(now);if(state.page!=='entry'||!titleFrames.length||!titleImage.complete||!titleImage.naturalWidth)return;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,index=reduced?0:Math.floor(now/70)%titleFrames.length;if(index===lastFrame)return;lastFrame=index;const frame=titleFrames[index];titleContext.clearRect(0,0,878,710);titleContext.drawImage(titleImage,Number(frame.x),Number(frame.y),Number(frame.width),Number(frame.height),0,0,878,710);}
  raf=requestAnimationFrame(animate);document.addEventListener('keydown',key,true);render();
  const controller={recordScore,show(){if(isBusy())return;cancelWarning();onStop();result.hidden=true;state.page='songs';render();},hide(){result.hidden=true;state.page='play';render();},setExit(action){exit.onclick=action;},results({title='演唱结束',score=0,detail=''}){onStop();state.page='play';render();result.hidden=false;playBackground();result.querySelector('h2').textContent=title;result.querySelector('[data-score]').textContent='得分 '+score;const best=bestScore(tracks[state.index]);result.querySelector('p').textContent=detail+(best!==null&&mode.value!=='practice'&&mode.value!=='watch'?' · 本地最高分 '+best:'');},dispose(){clearVideo();videoDialog.remove();delete host.dataset.visualVersion;nativeController?.dispose();window.DanceReference?.retain([]);offlineControls?.dispose();cancelWarning();warning.remove();disposed=true;clearTimeout(enterTimer);backgroundMusic.pause();backgroundMusic.removeAttribute('src');backgroundMusic.load();cancelAnimationFrame(raf);document.removeEventListener('keydown',key,true);overlay.remove();result.remove();exit.remove();host.classList.remove('dance-menu-open','dance-cinematic');}};return controller;
 }
 const api={playModes,startOptions,step,selectionStep,requiresHorrorConfirmation,mount,countInAt,prepareCountIn,previewRoles,previewBackground,idlePreviewTime,previewIdleArt};if(typeof module!=='undefined')module.exports=api;else window.DanceMenu=api;
})();