const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),data=require('../../dance-video-data');
test('Can Can horror opening uses the visually matched original Funki engine actor',()=>{
 const t=data.tracks.find(t=>t.sourceVideo==='CWK0QuJANsk'),key='can-funki-wenda-evil',art=data.characters[key];
 assert.equal(t.initial.player,key);assert.equal(t.events.find(e=>e.side==='player'&&e.sourceCharacter==='gray').character,key);
 assert.equal(art.sourceMatch.engineCharacter,'wendaEVIL');assert.equal(art.originalSourceFrames,true);assert.equal(art.sourceVideoReconstruction,undefined);
 const original=JSON.parse(fs.readFileSync(art.sourceConfig,'utf8'));
 for(const a of original.animations){const actual=art.animations[a.anim];assert(actual.frames.length>1);assert.equal(actual.sourcePrefix,a.name);assert.deepEqual(actual.sourceOffsets,a.offsets);assert.equal(actual.fps,a.fps);}
 for(const file of [art.image,art.sourceConfig,art.sourceXml,art.sourceAtlas,art.icon.image])assert(fs.existsSync(file),file);
 assert.equal(art.registration.offsetsBaked,true);assert.equal(t.sourceCastCoverage.missing.filter(e=>e.character==='gray').length,0);
 // The rejected masks are evidence only and must never become production art.
 for(const role of [t.initial.player,t.initial.dad,...t.events.map(e=>e.character)])assert(!role.startsWith('can-source-'));
});
