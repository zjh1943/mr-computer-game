const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const data=require('../../dance-video-data'),runtime=require('../../computer-apps');
test('New Phase reads all original Bluey chart notes and original tempo changes',()=>{
 const t=data.tracks.find(t=>t.sourceVideo==='Xp0wclT7zaA');assert.equal(t.bpm,195);assert.equal(t.notes.length,569);assert(t.sourceChart);
 assert.equal(t.notes[0].time,1.2);assert.equal(t.notes[1].lane,3);assert.equal(t.notes[1].side,'player');
 assert(t.sourceTempoMap.some(e=>e.bpm===390));
 const raw=JSON.parse(fs.readFileSync('assets/dance-video/original-can/source-chart/bluey-can-can-hard.json')).song;
 raw.notes.forEach((s,section)=>s.sectionNotes.forEach((n,index)=>{if(n[1]<0||n[1]>=8)return;const x=t.notes.find(x=>x.sourceSection===section&&x.sourceNoteIndex===index);assert(x);assert.equal(x.time,n[0]/1000+1.2);assert.equal(x.lane,n[1]%4);assert.equal(x.hit,s.mustHitSection?(n[1]<4):(n[1]>=4));assert.equal(x.hold,n[2]/1000);}));
 assert.equal(t.sourceChart.noteCount,569);
});
test('tempo changes apply to active poses and held human input retains a singing pose',()=>{
 const song={bpm:195,sourceTempoMap:[{time:1,bpm:390}]};
 assert.equal(runtime.sourcePoseActive(song,.9,.7,0,4),true);
 assert.equal(runtime.sourcePoseActive(song,1.01,.7,0,4),false);
 assert.equal(runtime.sourcePoseActive(song,1.01,.7,0,4,true),true);
});
test('right-pose samples are taken from the right input, not mirrored left input',()=>{
 for(const name of ['oren','lime']){
  const p=data.characters['can-newphase-'+name].observedPoses.find(p=>p.pose==='right');
  assert.equal(p.sourceLane??p.lane,3,name+' right source input');
  assert.equal(p.sourceSide,'dad',name+' right reference side');
  assert(p.geometry.headX>p.geometry.footX,name+' right pose must match the observed head-right lean');
 }
});
test('automatic source performance shares the source cast-change frame',()=>{
 const t=data.tracks.find(t=>t.sourceVideo==='Xp0wclT7zaA');
 assert.equal(runtime.performanceNoteTime(t.notes[0]),37/30);
 const n=t.notes.find(n=>n.side==='player'&&n.time>57.8&&n.time<57.9);
 const cut=t.events.find(e=>e.side==='player'&&e.sourceCharacter==='oren');
 assert.equal(runtime.performanceNoteTime(n),cut.time);
 assert(runtime.performanceNoteTime(n)>n.time);
});
test('long creator idle sequences finish instead of restarting every beat',()=>{
 const anim={frames:Array.from({length:21},(_,i)=>i),fps:24,loop:false};
 let state=runtime.sourceIdleClock({},0,0,anim);
 state=runtime.sourceIdleClock(state,120/195,2,anim);assert.equal(state.start,0);assert(state.elapsed>.6);
 state=runtime.sourceIdleClock(state,1,3.25,anim);assert.equal(state.start,0);assert.equal(state.elapsed,1);
 state=runtime.sourceIdleClock(state,240/195,4,anim);assert.equal(state.start,240/195);
 assert(Math.abs(runtime.sourceBeatAt({bpm:195,sourceChart:{offset:1.2},sourceTempoMap:[{time:0,bpm:195}]},1.2))<1e-8);
 const replay=runtime.sourceIdleClock({...state,lastTime:8},.1,0,anim);assert.equal(replay.start,.1);assert.equal(replay.elapsed,0);
});
test('native source singing duration follows tempo and does not stretch in watch mode',()=>{
 assert(Math.abs(runtime.performanceHold('dad','oren',false,0,{bpm:195,singDuration:4})-0.33846153846)<1e-8);
 assert.equal(runtime.performanceHold('dad','oren',true,0,{bpm:195,singDuration:4}),runtime.performanceHold('dad','oren',false,0,{bpm:195,singDuration:4}));
 assert(Math.abs(runtime.performanceHold('dad','oren',false,.5,{bpm:195,singDuration:4})-.83846153846)<1e-8);
});
