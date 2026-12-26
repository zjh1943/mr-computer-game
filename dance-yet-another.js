/* Local Yet Another Sprunki charts use the existing game's scoring and duet modes. */
((root,factory)=>{
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.DanceYetAnother=api;
})(typeof globalThis!=='undefined'?globalThis:this,()=>{
  const captions=new WeakMap();
  function withDifficulty(song,difficulty){
    if(song?.sourceCollection!=='yet-another')return song;
    const variant=song.sourceVariants?.[{easy:'easy',normal:'normal',extreme:'hard'}[difficulty]];
    return variant?{...song,...variant}:song;
  }
  function stageAt(song,time){
    const changes=song?.sourceStageChanges||[];
    let lo=0,hi=changes.length;
    while(lo<hi){const mid=(lo+hi)>>>1;if(changes[mid].time<=time)lo=mid+1;else hi=mid;}
    return lo? song.sourceStages?.[changes[lo-1].stage]||song.sourceStage : song?.sourceStage;
  }
  function captionAt(song,time){
    if(!song)return '';
    let events=captions.get(song);
    if(!events){events=(song.sourceEffects||[]).filter(e=>e.name==='subtitles').slice().sort((a,b)=>a.time-b.time);captions.set(song,events);}
    let lo=0,hi=events.length;
    while(lo<hi){const mid=(lo+hi)>>>1;if(events[mid].time<=time)lo=mid+1;else hi=mid;}
    if(lo){const cue=events[lo-1],duration=Number(cue.value2);return (!Number.isFinite(duration)||time<cue.time+Math.max(0,duration))?String(cue.value1||'').trim():'';}
    return '';
  }
  return {withDifficulty,stageAt,captionAt};
});
