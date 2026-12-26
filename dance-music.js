/* Most playable songs use local audio. Friend Like You uses its saved original audio for offline play. */
(() => {
  async function loadLocalAudio(path,environment=globalThis){try{const response=await environment.fetch(path);if(!response.ok)throw Error('本机歌曲文件读取失败：'+response.status);return response;}catch(error){const saved=await environment.caches?.match(path,{ignoreSearch:true});if(saved?.ok)return saved;throw error;}}
  const previousMixes = [
{"id":"mix-sunny","name":"SPRUNKI · 草地派对","artist":"电脑先生编曲 · 多角色混音","bpm":100,"duration":78.8,"cast":["oren","raddy","clukr","simon","pinki"],"mix":[{"id":"oren","audio":"./assets/sprunki-kiss-local/assets/2ff9e556ae0b3cb4f9e4750dbe9b17d4.wav","beats":8,"gain":0.19},{"id":"raddy","audio":"./assets/sprunki-kiss-local/assets/ae111f7b2abb4ffe113d49e85cadcf7c.wav","beats":8,"gain":0.19},{"id":"clukr","audio":"./assets/sprunki-kiss-local/assets/70a511bac6487b9dfb4b9420ad7e86f6.wav","beats":8,"gain":0.19},{"id":"simon","audio":"./assets/sprunki-kiss-local/assets/5a09fb11b6441a49fc732a93b3b86b00.wav","beats":8,"gain":0.19},{"id":"pinki","audio":"./assets/sprunki-kiss-local/assets/be1cb011ce50969caf9511048105f167.wav","beats":16,"gain":0.19},{"id":"computer","audio":"./assets/sprunki-kiss-local/assets/cc85f2be1b1764358cd1ab84455d00a0.wav","beats":8,"gain":0.23}]},
{"id":"mix-forest","name":"SPRUNKI · 森林回声","artist":"电脑先生编曲 · 多角色混音","bpm":100,"duration":78.8,"cast":["oren","vineria","brud","durple","wenda"],"mix":[{"id":"oren","audio":"./assets/sprunki-kiss-local/assets/2ff9e556ae0b3cb4f9e4750dbe9b17d4.wav","beats":8,"gain":0.19},{"id":"vineria","audio":"./assets/sprunki-kiss-local/assets/7f08e76918d14fdfa46c4c61728808fc.wav","beats":8,"gain":0.19},{"id":"brud","audio":"./assets/sprunki-kiss-local/assets/ef3c0e50f5c2ac26bfc5700fce42db63.wav","beats":8,"gain":0.19},{"id":"durple","audio":"./assets/sprunki-kiss-local/assets/a61d4acb6949d64706ec7246eefc7e96.wav","beats":8,"gain":0.19},{"id":"wenda","audio":"./assets/sprunki-kiss-local/assets/d3412e9a60ca1e4fb3db49587687ec28.wav","beats":8,"gain":0.19},{"id":"computer","audio":"./assets/sprunki-kiss-local/assets/cc85f2be1b1764358cd1ab84455d00a0.wav","beats":8,"gain":0.23}]},
{"id":"mix-rainbow","name":"SPRUNKI · 彩虹合唱","artist":"电脑先生编曲 · 多角色混音","bpm":100,"duration":78.8,"cast":["oren","raddy","garnold","wenda","pinki"],"mix":[{"id":"oren","audio":"./assets/sprunki-kiss-local/assets/2ff9e556ae0b3cb4f9e4750dbe9b17d4.wav","beats":8,"gain":0.19},{"id":"raddy","audio":"./assets/sprunki-kiss-local/assets/ae111f7b2abb4ffe113d49e85cadcf7c.wav","beats":8,"gain":0.19},{"id":"garnold","audio":"./assets/sprunki-kiss-local/assets/20dd7bff5b7f33e61e878d6e7b03e48c.wav","beats":8,"gain":0.19},{"id":"wenda","audio":"./assets/sprunki-kiss-local/assets/d3412e9a60ca1e4fb3db49587687ec28.wav","beats":8,"gain":0.19},{"id":"pinki","audio":"./assets/sprunki-kiss-local/assets/be1cb011ce50969caf9511048105f167.wav","beats":16,"gain":0.19},{"id":"computer","audio":"./assets/sprunki-kiss-local/assets/cc85f2be1b1764358cd1ab84455d00a0.wav","beats":8,"gain":0.23}]},

  ];
  const cast=typeof module!=='undefined'?require('./dance-cast.js'):window.DanceCast;
  const reference=typeof module!=='undefined'?require('./dance-reference-data.js'):window.DanceReferenceData;
  if(typeof module!=='undefined'){const horror=require('./dance-horror-data.js');Object.assign(reference.characters,horror.characters);reference.tracks.push(...horror.tracks);const yetAnother=require('./dance-yet-another-data.js');Object.assign(reference.characters,yetAnother.characters);reference.tracks.push(...yetAnother.tracks);}
  const custom={...previousMixes[0],id:'mix-sunny',name:'原版 SPRUNKI 合奏',artist:'拖入角色 · 原版正常音色',cast:['oren','raddy'],duration:78.8,originalMix:true,captionLoop:9.6,captions:[{time:0,text:'HELLO!'},{time:.9,text:'WOULD YOU LIKE'},{time:2.2,text:'TO HAVE SOME FUN'},{time:3.2,text:'WITH US RIGHT NOW?'},{time:7.7,text:'COME AND SING!'}]};
  const order=[...previousMixes[0].mix.map(s=>s.id),...Object.keys(cast).filter(id=>!previousMixes[0].mix.some(s=>s.id===id)&&!cast[id].silent)];
  // Mr. Tree and Mr. Computer keep their untouched, single-phrase source clips.
  // The old nine-second export joined two phrases and made their entrances feel late.
  const originalStem=id=>{
    const source=cast[id];
    if(['mr_tree','computer'].includes(id)&&source.sourceSounds?.[0]){
      return {id,audio:'./assets/sprunki-kiss-local/assets/'+source.sourceSounds[0],beats:8,gain:source.gain};
    }
    return {id,audio:source.audio,beats:source.beats,gain:source.gain};
  };
  custom.mix=order.map(originalStem);
  const friendBeat=60/120,friendNotes=[],friendPhases={dayStart:0,blackEntryStart:65.5,nightStart:67.5,finaleStart:114.13,end:150};
  const addFriendNote=(time,lane,side,hold=0)=>friendNotes.push({time:Number(time.toFixed(5)),lane,side,hit:side==='player',hold,animate:true});
  const dayPattern=[[0,0],[.5,2],[1,1],[1.5,3],[2.5,0],[3,1],[3.5,2]];
  for(let phrase=0,start=2;start<friendPhases.nightStart;phrase++,start+=4){const side=phrase%2?'player':'dad';for(let i=0;i<dayPattern.length;i++){const [offset,lane]=dayPattern[i];if(start+offset>=friendPhases.nightStart)break;addFriendNote(start+offset,(lane+phrase)%4,side,i===3&&phrase%3===2?1:0);}if(phrase%2===1&&start+3.5<friendPhases.nightStart)addFriendNote(start+3.5,(phrase+2)%4,'dad');}
  const nightPattern=[[0,2],[.25,1],[.5,3],[1.25,0]];
  for(let phrase=0,start=friendPhases.nightStart;start<friendPhases.finaleStart;phrase++,start+=2){
    for(let i=0;i<nightPattern.length;i++){
      const [offset,lane]=nightPattern[i],at=start+offset;
      if(at>=friendPhases.finaleStart)break;
      const hold=i===3&&phrase%4===1?Math.min(1.5,friendPhases.finaleStart-at):0;
      addFriendNote(at,(lane+phrase)%4,'player',hold);
    }
  }
  const finalePattern=[[0,0],[.25,1],[.5,2],[1,3],[1.5,1]];
  for(let phrase=0,start=friendPhases.finaleStart;start<148;phrase++,start+=2){for(let i=0;i<finalePattern.length;i++){const [offset,lane]=finalePattern[i],at=start+offset;if(at>=148)break;addFriendNote(at,(lane+phrase)%4,'player',i===3&&phrase%3===0?.75:0);if(i%2===0)addFriendNote(at,(3-lane+phrase)%4,'dad',i===2&&phrase%4===2?.75:0);}}
  friendNotes.sort((a,b)=>a.time-b.time||Number(a.hit)-Number(b.hit));
  const friendLocal={id:'friend-like-you',name:'Friend Like You',artist:'Mr. Tree · 电脑先生 · Black',bpm:120,duration:150,reference:true,friendLikeYou:true,audioFile:'./assets/friend-like-you/original-audio.m4a',videoSource:'https://www.youtube.com/watch?v=_bwDYOzbkBY',chartOffset:2,chartDuration:148,pixelClockDuration:150,phases:friendPhases,cast:['mr_tree','computer','black'],lead:'computer',initial:{player:'computer',dad:'mr_tree'},notes:friendNotes,events:[{time:friendPhases.nightStart,side:'dad',character:'black'},{time:friendPhases.finaleStart,side:'dad',character:'mr_tree'}],source:'https://www.youtube.com/watch?v=_bwDYOzbkBY'};
  const menuPreviews={'reference-colorful-bunch':'sprunki-cover.jpg','reference-colorful-bunch-(bf-mix)':'bf-mix-cover.jpg','reference-colorful-bunch-erect':'erect-cover.jpg','reference-rainbrawl':'rainbrawl-cover.jpg'};
  for(const track of reference.tracks)if(menuPreviews[track.id])track.menuPreview='./assets/dance-menu/'+menuPreviews[track.id];
  friendLocal.menuPreview='./assets/dance-menu/friend-cover.jpg';
  const videoGames=typeof module!=='undefined'?require('./dance-video-data.js'):window.DanceVideoData;
  Object.assign(reference.characters,videoGames?.characters||{});
  const tracks=[...reference.tracks,friendLocal,...(videoGames?.tracks||[]),custom];
  function parseLyrics(text){const cues=[];for(const line of text.split(/\r?\n/)){const words=line.replace(/\[\d+:\d+(?:\.\d+)?\]/g,'').trim();for(const match of line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g))cues.push({time:Number(match[1])*60+Number(match[2]),text:words.slice(0,160)});}return cues.sort((a,b)=>a.time-b.time);}
  function captionAt(cues,time){let result='';for(const cue of cues||[]){if(cue.time>time)break;result=time-cue.time<6?cue.text:'';}return result;}
  function captionForTrack(track,time){const at=track?.captionLoop?Math.max(0,time-2)%track.captionLoop:time;return captionAt(track?.captions,at);}
  let api;
  function loadAPI(){
    if(window.YT?.Player)return Promise.resolve(window.YT);
    if(api)return api;
    const pending=new Promise((resolve,reject)=>{
      const script=document.createElement('script');let settled=false;
      const finish=error=>{if(settled)return;settled=true;clearTimeout(timeout);if(window.onYouTubeIframeAPIReady===ready)window.onYouTubeIframeAPIReady=undefined;if(error){script.remove();reject(error);}else resolve(window.YT);};
      const ready=()=>finish();window.onYouTubeIframeAPIReady=ready;
      const timeout=setTimeout(()=>finish(Error('原曲服务连接超时，可点击重试')),15000);
      script.src='https://www.youtube.com/iframe_api';script.async=true;
      script.onerror=()=>finish(Error('无法连接原曲服务，可点击重试'));
      document.head.append(script);
    });
    api=pending;pending.catch(()=>{if(api===pending)api=null;});return pending;
  }
  async function open(host,track,events){
    const YT=await loadAPI();if(!host.isConnected)return null;
    let player=null,dead=false,generation=0,retries=0,timer=0,resumeAt=0,introPlayed=false;
    const valid=g=>!dead&&g===generation&&host.isConnected;
    function arm(g,ms,fn){clearTimeout(timer);timer=setTimeout(()=>{if(valid(g))fn();},ms);}
    function fail(message,permanent=false){if(dead)return;clearTimeout(timer);if(!permanent&&retries<1){retries++;resumeAt=Number(player?.getCurrentTime?.())||resumeAt;events.loading?.('连接中断，正在重新连接原曲…');launch();return;}events.error(message);}
    function launch(){
      const g=++generation;player?.destroy();host.replaceChildren();const slot=document.createElement('div');host.append(slot);
      arm(g,15000,()=>fail('原曲连接仍未成功，请点“重试原曲”；本机歌曲可离线播放'));
      player=new YT.Player(slot,{width:'100%',height:'220',videoId:track.video,
        playerVars:{playsinline:1,autoplay:events.beforePlay?0:1,controls:0,disablekb:1,modestbranding:1,origin:location.origin,start:Math.floor(resumeAt)},events:{
          onReady:async e=>{if(!valid(g))return;try{if(!introPlayed&&events.beforePlay){introPlayed=true;clearTimeout(timer);await events.beforePlay();}if(!valid(g))return;e.target.unMute?.();e.target.playVideo();arm(g,6000,()=>events.blocked());}catch(error){if(valid(g))fail(error.message);}},
          onStateChange:e=>{if(!valid(g))return;clearTimeout(timer);events.state(e.data,e.target);if(e.data===3)arm(g,20000,()=>fail('歌曲缓冲超时，请重试原曲'));},
          onAutoplayBlocked:()=>{if(valid(g)){clearTimeout(timer);events.blocked();}},
          onError:e=>{if(valid(g))fail([100,101,150].includes(e.data)?'这首原曲暂时不允许嵌入播放，请选择本机音频':'原曲连接失败，请重试',[100,101,150].includes(e.data));}
        }});
    }
    const control={getCurrentTime:()=>Number(player?.getCurrentTime?.())||0,getDuration:()=>Number(player?.getDuration?.())||0,
      playVideo(){if(!dead){player?.unMute?.();player?.playVideo?.();}},
      destroy(){if(dead)return;dead=true;generation++;clearTimeout(timer);player?.destroy();player=null;host.replaceChildren();}};
    launch();return control;
  }

  // Fixed beat boundaries keep every voice and the arrow chart on one audio clock.
  const sections=[{from:0,to:16,voices:[0,3],name:'开场'},{from:16,to:48,voices:[0,1,2,3,4,5],name:'合奏'},{from:48,to:64,voices:[2,4],name:'间奏'},{from:64,to:112,voices:[0,1,2,3,4,5],name:'合唱'},{from:112,to:128,voices:[0,3,4],name:'尾声'}];
  const decodedSounds=new Map();
  async function prepareMix(ctx,track){
    const buffers=await Promise.all(track.mix.map(async stem=>{let pending=decodedSounds.get(stem.audio);if(!pending){pending=(async()=>{const response=await loadLocalAudio(stem.audio);if(!response.ok)throw Error('合奏声音读取失败');return ctx.decodeAudioData(await response.arrayBuffer());})();decodedSounds.set(stem.audio,pending);pending.catch(()=>decodedSounds.delete(stem.audio));}return pending;}));
    return start=>{const beat=60/track.bpm;for(const part of sections)for(const i of part.voices){const stem=track.mix[i],source=ctx.createBufferSource(),gain=ctx.createGain(),at=start+2+part.from*beat,end=start+2+part.to*beat;source.buffer=buffers[i];source.loop=true;source.playbackRate.value=buffers[i].duration/(stem.beats*beat);source.connect(gain).connect(ctx.destination);gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(stem.gain,at+.025);gain.gain.setValueAtTime(stem.gain,end-.06);gain.gain.linearRampToValueAtTime(0,end);source.start(at);source.stop(end);source.onended=()=>{source.disconnect();gain.disconnect();};}};
  }
  // Every stem runs on one clock. Drag changes are quantized to a whole phrase.
  async function prepareLiveMix(ctx,track){
    const buffers=await Promise.all(track.mix.map(async stem=>{const response=await loadLocalAudio(stem.audio);if(!response.ok)throw Error('角色声音读取失败');return ctx.decodeAudioData(await response.arrayBuffer());}));
    return start=>{
      const beat=60/track.bpm,origin=start+2,end=origin+128*beat,overrides=new Map();const master=ctx.createDynamicsCompressor?ctx.createDynamicsCompressor():null;if(master){master.threshold.value=-8;master.knee.value=12;master.ratio.value=6;master.attack.value=.003;master.release.value=.15;master.connect(ctx.destination);}
      const channels=track.mix.map((stem,i)=>{const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffers[i];source.loop=true;source.playbackRate.value=buffers[i].duration/(stem.beats*beat);source.connect(gain).connect(master||ctx.destination);gain.gain.setValueAtTime(0,start);
        for(const part of sections){const enabled=!track.originalMix&&part.voices.includes(i),at=origin+part.from*beat;gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(enabled?stem.gain:0,at+.025);gain.gain.setValueAtTime(enabled?stem.gain:0,origin+part.to*beat-.04);gain.gain.linearRampToValueAtTime(0,origin+part.to*beat);}
        source.start(origin);source.stop(end);source.onended=()=>{source.disconnect();gain.disconnect();};return {source,gain};});
      return {setVoice(i,enabled){if(!channels[i])return null;const stem=track.mix[i],phrase=stem.beats*beat,at=origin+Math.max(0,Math.ceil((ctx.currentTime+.05-origin)/phrase))*phrase;if(at>=end)return null;
        const old=overrides.get(i)||[];overrides.set(i,[...old.filter(change=>change.at<at),{at,enabled}]);
        const param=channels[i].gain.gain;param.cancelScheduledValues(at);param.setValueAtTime(0,at);param.linearRampToValueAtTime(enabled?stem.gain:0,at+.025);param.setValueAtTime(enabled?stem.gain:0,end-.04);param.linearRampToValueAtTime(0,end);return at-start;},
        voicesAt(time){const absolute=start+time,b=(absolute-origin)/beat,part=sections.find(s=>b>=s.from&&b<s.to);if(!part)return [];return track.mix.flatMap((_,i)=>{const changes=overrides.get(i)||[],change=changes.filter(c=>c.at<=absolute).at(-1),enabled=change?change.enabled:(!track.originalMix&&part.voices.includes(i));return enabled?[i]:[];});},
        stop(){channels.forEach(({source,gain})=>{try{source.stop();}catch{}source.disconnect();gain.disconnect();});master?.disconnect();}
      };
    };
  }
  async function prepareStems(ctx,track,hero=null){
    const choice=typeof module!=='undefined'?require('./dance-character-choice'):window.DanceCharacterChoice;const voiceSchedule=hero?await choice.prepareVoice(ctx,track,hero,cast,hero==='computer'?null:await choice.loadReferences()):null;
    const buffers=await Promise.all(track.audioStems.map(async path=>{
      const response=await loadLocalAudio(path);
      return ctx.decodeAudioData(await response.arrayBuffer());
    }));
    return start=>{
      const voice=voiceSchedule?.(start);
      const channels=buffers.map((buffer,index)=>{
        const source=ctx.createBufferSource(),gain=ctx.createGain();
        source.buffer=buffer;const routing=hero&&track.audioStems[index].toLowerCase().includes('voices-player')?ctx.createGain():null;source.connect(gain).connect(routing||ctx.destination);routing?.connect(ctx.destination);if(routing){routing.gain.setValueAtTime(choice.replaceSourcePlayer(track,hero,0)?0:1,start);for(const event of track.events||[])if('character' in event)routing.gain.setValueAtTime(choice.replaceSourcePlayer(track,hero,event.time)?0:1,start+event.time);}source.start(start);
        if(track.playbackDuration){gain.gain.setValueAtTime(1,start+Math.max(0,track.playbackDuration-.16));gain.gain.linearRampToValueAtTime(0,start+track.playbackDuration);source.stop(start+track.playbackDuration);}
        return {source,gain,routing,path:track.audioStems[index]};
      });
      const playback={onended:null,setVoice(role,enabled){
        if(role==='player')voice?.setVoice(enabled);
        const channel=channels.find(c=>c.path.toLowerCase().includes('voices-'+role));
        channel?.gain.gain.setValueAtTime(enabled?1:0,ctx.currentTime);
      },stop(){voice?.stop();channels.forEach(({source,gain,routing})=>{routing?.disconnect();source.onended=null;try{source.stop();}catch{}source.disconnect();gain.disconnect();});}};
      channels[0].source.onended=()=>playback.onended?.();
      return playback;
    };
  }
  if(typeof module!=='undefined')module.exports={loadLocalAudio,tracks,sections,prepareStems,prepareMix,prepareLiveMix,parseLyrics,captionAt,captionForTrack};
  else window.DanceMusic={loadLocalAudio,tracks,open,sections,prepareStems,prepareMix,prepareLiveMix,parseLyrics,captionAt,captionForTrack};
})();
