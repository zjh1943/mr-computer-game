const test=require('node:test'),assert=require('node:assert/strict'),data=require('../../dance-video-data');
test('New Phase uses the observed round-eyed Oren with all four source pose reconstructions',()=>{
 const t=data.tracks.find(t=>t.sourceVideo==='Xp0wclT7zaA'),art=data.characters[t.initial.dad];
 assert.equal(t.initial.dad,'can-newphase-oren');
 assert.equal(art.observedPoses[0].sourceTime,10);
 assert.equal(art.observedPoses[0].sourceVideo,'Xp0wclT7zaA');
 assert.equal(art.sourceVideoReconstruction,true);
 assert(art.image.includes('can-newphase-oren'));
 assert.equal(Object.keys(art.animations).length,5);
 assert.equal(art.columns,5);
 assert.equal(t.releaseReview.ready,true);
});
test('New Phase does not count same-name old-mod artwork as a verified new skin',()=>{
 const t=data.tracks.find(t=>t.sourceVideo==='Xp0wclT7zaA');
 const ids=[t.initial.dad,t.initial.player,...t.events.map(e=>e.character)];
 assert(!ids.includes('can-oren'));
 assert(!ids.includes('can-gray'));
 assert.equal(t.sourceCastCoverage.missing.length,0);
 assert.equal(t.releaseReview.castCutsFrameReviewed,true);
});
test('release review still blocks a requested track with unverified artwork',()=>{
 const blocked=require('../check-can-release.cjs').check([{sourceVideo:'Xp0wclT7zaA',name:'New Phase',sourceCastCoverage:{missing:[{character:'oren'}],limited:[]},releaseReview:{ready:false,pending:['exact-new-skins']}}]);
 assert.equal(blocked.length,1);
});
test('release checks require the track, coverage and reviewed evidence even if ready is true',()=>{
 const check=require('../check-can-release.cjs').check;
 assert(check([]).length);
 assert(check([{sourceVideo:'Xp0wclT7zaA',releaseReview:{ready:true}}]).length);
 const t=structuredClone(data.tracks.find(t=>t.sourceVideo==='Xp0wclT7zaA'));
 t.sourceCastCoverage.missing.push({character:'oren'});assert(check([t]).length);
});
test('cast changes use first source-video frame of the new character',()=>{
 const t=data.tracks.find(t=>t.sourceVideo==='Xp0wclT7zaA');
 for(const [side,character,frame]of [['dad','lime',333],['dad','gray',1191],['player','simon',407],['player','tunner',1315],['player','vineria',1569],['player','oren',1735],['player','lime',2017]]){
  const e=t.events.find(e=>e.side===side&&e.sourceCharacter===character);assert.equal(e.time,frame/30);assert.equal(e.sourceFrame,frame);
 }
});
