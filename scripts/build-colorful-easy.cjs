// Opponent keeps its source rhythm; player uses a monophonic eighth-note reduction.
const fs=require('fs');
const source=require('../dance-reference-data').tracks.find(t=>t.id==='reference-colorful-bunch');
const {Q,BAR,buildNotation,toMusicXML}=require('./build-colorful-notation.cjs');
function buildEasy(track=source){
 const full=buildNotation(track),step=Q/2;
 for(const measure of full.measures){
  const original=measure.parts[1],candidates=original.voices.flatMap(v=>v.events).filter(e=>!e.rest),events=[];
  for(let start=measure.from;start<measure.from+BAR;start+=step){
   const candidatesHere=candidates.filter(e=>e.start<start+step&&e.start+e.duration>start);
   // Prefer a new attack; otherwise carry the selected long tone without rearticulating it.
   const chosen=candidatesHere.sort((a,b)=>Number(b.attack)-Number(a.attack)||a.start-b.start)[0];
   const head=chosen?.heads[0];events.push(head?{start,duration:step,type:'eighth',heads:[head],source:chosen.source,attack:true}:{start,duration:step,type:'eighth',rest:true});
  }
  const merged=[];
  for(const event of events){const prev=merged.at(-1);if(prev&&prev.rest&&event.rest&&prev.start%Q===0&&prev.duration===step){prev.duration=Q;prev.type='quarter';}else if(prev&&!prev.rest&&!event.rest&&prev.heads[0].index===event.heads[0].index){prev.duration+=step;}else merged.push(event);}
  const {split}=require('./build-colorful-notation.cjs');const final=[];
  for(const e of merged){if(e.rest){final.push(e);continue;}for(const f of split(e.start,e.duration)){final.push({...e,...f,attack:f.start===e.start,tieIn:f.start>e.start,tieOut:f.start+f.duration<e.start+e.duration});}}
  if(final.every(e=>e.rest))final.splice(0,final.length,{start:measure.from,duration:BAR,type:'whole',rest:true,fullRest:true});
  measure.parts[1]={...original,voices:[{voice:1,events:final}]};
 }
 return full;
}
if(require.main===module){const m=buildEasy();let xml=toMusicXML(m).replaceAll('Violin rhythm study - original chart positions','Opponent original rhythm / player simplified').replaceAll('Original chart rhythm / four-position practice mapping','Opponent original chart / player eighth-note reduction');xml=xml.replace(/<words>([^<]*)<\/words>/g,(_,label)=>{const labels=label.split(' / ');return '<words font-size="8">'+labels.slice(0,2).join(' / ')+(labels.length>2?' 等':'')+'</words>';});fs.writeFileSync('output/music/colorful-bunch-violin-easy.musicxml',xml);console.log('Opponent rhythm preserved; player eighth-note reduction.');}
module.exports={buildEasy};
