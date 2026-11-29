const fs=require('fs');
const source=require('../dance-reference-data').tracks.find(t=>t.id==='reference-colorful-bunch');
const {Q,BAR,buildNotation,toMusicXML}=require('./build-colorful-notation.cjs');
const pitches=require('../output/music/colorful-player-pitches.json');
const pitchByIndex=new Map(pitches.notes.map(n=>[n.index,n]));
const pitchNames=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
function buildEasy(track=source){
 const full=buildNotation(track),beat=60/track.bpm,step=Q/4,chosen=new Map();
 track.notes.forEach((n,index)=>{if(n.side!=='player')return;const tick=Math.round(n.time/beat*Q/step)*step;const old=chosen.get(tick);if(!old||(n.hold||0)>(old.hold||0))chosen.set(tick,{...n,originalIndex:index,time:tick/Q*beat,hold:n.hold?Math.max(step,Math.round(n.hold/beat*Q/step)*step)/Q*beat:0});});
 const rightNotes=[...chosen.values()].sort((a,b)=>a.time-b.time);
 const reduced=buildNotation({...track,notes:rightNotes});
 for(let i=0;i<full.measures.length;i++){
  const part=reduced.measures[i].parts[1];
  for(const v of part.voices)for(const e of v.events)if(!e.rest){const head=e.heads[0],originalIndex=head.originalIndex,p=pitchByIndex.get(originalIndex);e.heads=[{...head,index:originalIndex,...(p?{pitch:pitchNames[p.violinMidi%12]+(Math.floor(p.violinMidi/12)-1),pitchReview:p.review}: {})}];}
  // Suggested violin bowing: short connected runs within a beat, distinct from held-note ties.
  for(const voice of part.voices){for(let beat=0;beat<4;beat++){
   const start=full.measures[i].from+beat*Q,run=voice.events.filter(e=>e.start>=start&&e.start<start+Q);
   if(run.length>=2&&run.length<=4&&run.every(e=>!e.rest&&e.attack&&!e.tieIn&&!e.tieOut)&&run.at(-1).start+run.at(-1).duration<=start+Q){run[0].slurStart=true;run.at(-1).slurStop=true;}
  }}
  full.measures[i].parts[1]=part;
 }
 return full;
}
if(require.main===module){const model=buildEasy();let xml=toMusicXML(model).replaceAll('Violin rhythm study - original chart positions','Player melody study - automatic pitch draft').replaceAll('Original chart rhythm / four-position practice mapping','Player stem pitch estimate; opponent four-position rhythm study');xml=xml.replace(/<words>([^<]*)<\/words>/g,(_,label)=>{const labels=label.split(' / ');return '<words font-size="8">'+labels.slice(0,2).join(' / ')+(labels.length>2?' 等':'')+'</words>';});fs.writeFileSync('output/music/colorful-bunch-violin-easy.musicxml',xml);fs.writeFileSync('output/music/colorful-player-practice-notes.json',JSON.stringify(model.measures.flatMap(m=>m.parts[1].voices.flatMap(v=>v.events.filter(e=>!e.rest).map(e=>({time:e.start/Q*60/model.bpm,duration:e.duration/Q*60/model.bpm,pitch:e.heads[0].pitch,index:e.heads[0].index,tieIn:!!e.tieIn,tieOut:!!e.tieOut})))),null,2));console.log('Player melody draft with sixteenth-note detail, source holds and stem pitch estimates.');}
module.exports={buildEasy};
