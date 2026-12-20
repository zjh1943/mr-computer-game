const test=require('node:test');
const assert=require('node:assert/strict');
const {previewRoles,previewBackground,idlePreviewTime,previewIdleArt}=require('../../dance-menu.js');
const music=require('../../dance-music.js');
const reference=require('../../dance-reference-data.js');
const video=require('../../dance-video-data.js');
const horror=require('../../dance-horror-data.js');
const characters={...reference.characters,...video.characters,...horror.characters};
test('all fifteen selectable tracks preview every actual cast member with native idle frames',()=>{
 const tracks=music.tracks.filter(t=>!t.originalMix&&!t.tutorial);assert.equal(tracks.length,15);
 for(const track of tracks){
  const roles=previewRoles(track);assert.deepEqual(roles.map(r=>r.id),[...new Set([...['dad','gf','player'].map(k=>track.initial?.[k]),...(track.events||[]).map(e=>e.character)].filter(Boolean))],track.id);
  for(const role of roles)assert.ok(previewIdleArt(role.id,characters),track.id+': '+role.id);
  assert.ok(previewBackground(track));assert.ok(!/preview|thumbnail|\.mp4/i.test(previewBackground(track)));
 }
});
test('preview role fallback preserves identities and unknown actors remain detectable',()=>{
 assert.deepEqual(previewRoles({lead:'simon',rivals:['oren','raddy']}),[{side:'dad',id:'oren'},{side:'dad',id:'raddy'},{side:'player',id:'simon'}]);
 assert.deepEqual(previewRoles({initial:{dad:'missing',player:'simon'},lead:'boyfriend'}),[{side:'dad',id:'missing'},{side:'player',id:'simon'}]);
 assert.deepEqual(previewRoles(null),[]);
});
test('native nonlooping idle clips repeat and reduced motion selects their first frame',()=>{
 const art={animations:{idle:{frames:[2,3,4,5],fps:4,loop:false}}};
 assert.equal(idlePreviewTime(art,1.25,false),.25);assert.equal(idlePreviewTime(art,1.25,true),0);
});
