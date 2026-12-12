const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const data=require('../../dance-video-data');
test('Can Can uses original registered pixels and preserves measured cast switches',()=>{
 const t=data.tracks.find(t=>t.sourceVideo==='Xp0wclT7zaA');assert(t.sourceCastCoverage);
 assert.equal(t.initial.player,'can-funki-wenda');assert.equal(t.initial.dad,'can-newphase-oren');
 for(const id of ['can-funki-wenda','can-funky-jevin','can-funky-vineria','can-gray','can-simon']){
  const c=data.characters[id];assert(c.originalSourceFrames);assert(c.registration.offsetsBaked);assert(!c.authoredFrames);assert(fs.existsSync(c.image));
  for(const lane of ['LEFT','DOWN','UP','RIGHT']){assert(c.animations['sing'+lane]?.sourcePrefix);assert(c.animations['sing'+lane].fps>0);}
 }
 const timeline=require('../../assets/dance-video/source-cast-timelines.json').tracks.Xp0wclT7zaA;
 assert.equal(t.events.length,timeline.events.filter(e=>e.trackTime>0).length);
 for(const event of timeline.events.filter(e=>e.trackTime>0))assert(t.events.some(e=>e.time===event.trackTime&&e.side===event.side),JSON.stringify(event));
 assert.equal(t.horrorBackground,'./assets/dance-video/original-can/background.png');
 assert.equal(data.characters['can-gray-player'].animations.singLEFT.sourcePrefix,'gray right');
 assert.equal(data.characters['can-gray-player'].animations.singRIGHT.sourcePrefix,'gray left');
});
test('source computer retains only animations actually defined by its original JSON',()=>{
 const c=data.characters['can-funky-funtimecomputer'];assert(c);assert(c.animations.Hello);assert(!c.animations.singLEFT);assert(c.sourceLimitations);
});
