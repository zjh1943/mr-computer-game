const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const relative='assets/dance-video/original-can/source-chart/bluey-can-can-hard.json';
function decode(song,offset=1.2){
 const notes=[],tempo=[{time:0,bpm:song.bpm}],bpm0=song.bpm;let bpm=bpm0,time=0;
 song.notes.forEach((section,sectionIndex)=>{
  if(section.changeBPM&&section.bpm>0&&section.bpm!==bpm){bpm=section.bpm;tempo.push({time:time+offset,bpm});}
  section.sectionNotes.forEach((n,noteIndex)=>{
   if(n[1]<0||n[1]>=8)return;
   const hit=section.mustHitSection?(n[1]<4):(n[1]>=4);
   const time=n[0]/1000+offset,animationFrame=Math.floor(time*30+1e-7)+1;
   notes.push({time,animationTime:animationFrame/30,animationFrame,lane:n[1]%4,side:hit?'player':'dad',hit,hold:n[2]/1000,animate:true,sourceSection:sectionIndex,sourceNoteIndex:noteIndex});
  });
  time+=(section.sectionBeats||section.lengthInSteps/4||4)*60/bpm;
 });
 return {notes:notes.sort((a,b)=>a.time-b.time),tempo,bpm:bpm0};
}
function apply(track){
 const bytes=fs.readFileSync(path.resolve(__dirname,'..',relative)),song=JSON.parse(bytes).song,chart=decode(song);
 track.notes=chart.notes;track.bpm=chart.bpm;track.sourceTempoMap=chart.tempo;
 track.sourceChart={source:'https://gamebanana.com/mods/434694',file:'./'+relative,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),offset:1.2,noteCount:chart.notes.length,performanceFps:30,calibration:'Original chart matches 556 video-observed same-side/same-lane notes within 55ms; median offset 1.20638s at 30fps. Preserve original note intervals on the 1.2s intro grid. Automatic visual performance starts on the next captured source frame (first flash frame37); cast events are applied first on that frame.'};
 return track;
}
module.exports={decode,apply};
