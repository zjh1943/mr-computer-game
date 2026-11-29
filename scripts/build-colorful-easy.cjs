// Beginner reduction: one pitch per bank per beat; no chords, tuplets or fast ornaments.
const fs=require('fs');
const source=require('../dance-reference-data').tracks.find(t=>t.id==='reference-colorful-bunch');
const {rolesAt,names}=require('../colorful-bunch-violin-score');
const {Q,BAR,toMusicXML}=require('./build-colorful-notation.cjs');
function buildEasy(track=source){
 const beat=60/track.bpm,pitches=['E4','G4','B4','D5'],measures=[];
 for(let bar=0;bar<Math.ceil(track.duration/beat/4);bar++){
  const parts=['left','right'].map(part=>{
   const events=[],characters=new Set();
   for(let b=0;b<4;b++){
    const nbeat=bar*4+b,from=nbeat*beat,to=(nbeat+1)*beat;
    const candidates=track.notes.map((n,index)=>({...n,index})).filter(n=>(n.side==='player')===(part==='right')&&((n.time>=from-.00001&&n.time<to-.00001)||(n.hold>0&&n.time<from&&n.time+n.hold>from+.00001)));
    for(const n of candidates)characters.add(rolesAt(track,n.time)[n.side]);
    const chosen=candidates.sort((a,b)=>a.time-b.time||a.lane-b.lane)[0];
    events.push(chosen?{start:nbeat*Q,duration:Q,type:'quarter',attack:true,heads:[{...chosen,pitch:pitches[chosen.lane],character:rolesAt(track,chosen.time)[chosen.side]}]}:{start:nbeat*Q,duration:Q,type:'quarter',rest:true});
   }
   if(events.every(e=>e.rest))events.splice(0,4,{start:bar*BAR,duration:BAR,type:'whole',rest:true,fullRest:true});
   return {part,characters:[...characters].filter(Boolean),voices:[{voice:1,events}]};
  });measures.push({number:bar+1,from:bar*BAR,parts});
 }
 return {q:Q,barTicks:BAR,bpm:track.bpm,sourceHeads:track.notes.length,measures};
}
if(require.main===module){const m=buildEasy();let xml=toMusicXML(m).replaceAll('Violin rhythm study - original chart positions','Beginner violin rhythm study').replaceAll('Original chart rhythm / four-position practice mapping','Simplified beat reduction / four-position practice mapping');xml=xml.replace(/<words>([^<]*)<\/words>/g,(_,label)=>{const labels=label.split(' / ');return '<words font-size="8">'+labels.slice(0,2).join(' / ')+(labels.length>2?' 等':'')+'</words>';});fs.writeFileSync('output/music/colorful-bunch-violin-easy.musicxml',xml);console.log('Easy attacks',m.measures.flatMap(m=>m.parts.flatMap(p=>p.voices[0].events)).filter(e=>!e.rest).length);}
module.exports={buildEasy};
