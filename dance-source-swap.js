/* Original source swap cells, sampled against the song clock only. */
(()=>{
 'use strict';
 function clip(characters,id,animation){
  const art=characters?.[id],value=art?.animations?.[animation];
  return art?.originalSourceFrames&&value?.sourcePrefix===animation&&Array.isArray(value.frames)&&value.frames.length&&Number.isFinite(value.fps)&&value.fps>0&&!value.loop?value:null;
 }
 function resolveId(id,animation,characters){
  if(typeof id!=='string'||!id.startsWith('can-')||!['in','out'].includes(animation))return null;
  // Only the corresponding original character can supply missing newphase cells.
  const original=id.replace(/^can-newphase-/,'can-');
  return clip(characters,id,animation)?id:original!==id&&clip(characters,original,animation)?original:null;
 }
 function duration(id,animation,characters){const value=clip(characters,id,animation);return value?value.frames.length/value.fps:0;}
 function changes(song,side){
  let previous=song.initial?.[side]??null;const result=[];
  const events=(song.events||[]).filter(event=>event.side===side&&Object.hasOwn(event,'character')&&Number.isFinite(event.time)).slice().sort((a,b)=>a.time-b.time);
  // Coalesce simultaneous updates: only the final onstage character exists at that time.
  for(let i=0;i<events.length;){let event=events[i++];while(i<events.length&&events[i].time===event.time)event=events[i++];
   if(event.character!==previous){result.push({time:event.time,from:previous,to:event.character,verified:event.time>0&&event.sourceVerified===true});previous=event.character;}
  }
  return result;
 }
 const eligible=song=>!!song?.videoAdapted&&!song.originalSource;
 function sample(song,side,time,characters){
  if(!eligible(song)||!Number.isFinite(time)||time<0)return null;
  const events=changes(song,side);
  for(let i=events.length-1;i>=0;i--){
   const event=events[i];if(!event.verified)continue;
   const incoming=time>=event.time,animation=incoming?'in':'out',id=resolveId(incoming?event.to:event.from,animation,characters);
   if(!id)continue;
   const length=duration(id,animation,characters),start=incoming?event.time:Math.max(0,event.time-length),end=incoming?event.time+length:event.time;
   // A later switch supersedes an incoming clip; the next outgoing clip wins overlaps.
   if(time>=start&&time<end&&time>=(events[i-1]?.time??0)&&(!incoming||time<(events[i+1]?.time??Infinity)))return {id,animation,elapsed:time-start};
  }
  return null;
 }
 function prepareIds(song,from,to,characters){
  if(!eligible(song)||!Number.isFinite(from)||!Number.isFinite(to)||to<from)return [];
  const ids=new Set();
  for(const side of new Set([ ...Object.keys(song.initial||{}),...(song.events||[]).map(event=>event.side) ]))for(const event of changes(song,side)){
   if(!event.verified)continue;
   for(const [character,animation] of [[event.from,'out'],[event.to,'in']]){
    const id=resolveId(character,animation,characters);if(!id)continue;
    const length=duration(id,animation,characters),start=animation==='in'?event.time:Math.max(0,event.time-length),end=animation==='in'?event.time+length:event.time;
    if(end>from&&start<=to)ids.add(id);
   }
  }
  return [...ids];
 }
 const api={resolveId,sample,prepareIds};
 if(typeof module!=='undefined')module.exports=api;else window.DanceSourceSwap=api;
})();
