const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),data=require('../../dance-video-data');
test('Can Can preserves original normal and losing health icons',()=>{
 for(const name of ['oren','lime','durple','gray','simon','brud','funbot','tunner','computer']){
  const expected=name==='computer'?'./assets/dance-reference/health-icons/computer.png':'./assets/dance-video/original-can/icon-can-'+name+'.png';
  for(const suffix of ['','-player']){
   const icon=data.characters['can-newphase-'+name+suffix].icon;
   assert.equal(icon.image,expected);assert.equal(icon.frames,2);assert(fs.existsSync(icon.image));
  }
 }
});
test('New Phase replaces every mismatched skin with source-video five-pose artwork',()=>{
 const t=data.tracks.find(t=>t.sourceVideo==='Xp0wclT7zaA');
 assert.equal(t.releaseReview.ready,true);
 const ids=new Set([t.initial.dad,t.initial.player,...t.events.map(e=>e.character)]);
 for(const name of ['oren','lime','durple','gray','simon','brud','funbot','tunner','computer']){
  const matched=[...ids].filter(id=>id==='can-newphase-'+name||id==='can-newphase-'+name+'-player');
  assert(matched.length,'missing replacement '+name);
  for(const id of matched){const a=data.characters[id];assert(a.sourceVideoReconstruction);assert(!a.partialSourceRecovery);assert(fs.existsSync(a.image));assert.match(a.image,/-[a-f0-9]{10}\.runtime\.png$/,'revised pixels need a fresh cache URL');
   for(const pose of ['idle','singLEFT','singDOWN','singUP','singRIGHT'])assert(a.animations[pose]?.frames.length,id+' '+pose);
   assert.equal(a.observedPoses.length,5);
  }
 }
 assert.equal(t.sourceCastCoverage.missing.length,0);
 assert.equal(t.sourceCastCoverage.limited.length,0);
});
test('source poses share one scale and retain crouch height relative to idle',()=>{
 for(const name of ['oren','lime','durple','gray','simon','brud','funbot','tunner','computer']){
  const poses=data.characters['can-newphase-'+name].observedPoses;
  assert.equal(new Set(poses.map(p=>p.frameDraw.scale)).size,1,name+' pose scale');
  for(const p of poses){const {destination:[x,y],outputSize:[w,h]}=p.frameDraw;assert(h<=384,name+' clipped pose');assert(x>=0&&y>=0&&x+w<=320&&y+h<=400,name+' cropped pose '+p.pose);}
 }
 const p=data.characters['can-newphase-gray'].observedPoses;
 assert(p.find(p=>p.pose==='down').frameDraw.outputSize[1]<p.find(p=>p.pose==='idle').frameDraw.outputSize[1]);
});
