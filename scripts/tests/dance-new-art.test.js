const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const music=require('../../dance-music'),data=require('../../dance-video-data');
test('new songs resolve source-specific actors; original assets retain their actual frame counts',()=>{
 const reference=require('../../dance-reference-data');for(const t of music.tracks.filter(t=>t.videoAdapted))for(const id of Object.values(t.initial).filter(Boolean)){
  if(reference.characters[id]?.sourceVideoReconstruction){const art=reference.characters[id];assert(fs.existsSync(art.image));assert.equal(art.observedPoses.length,5);const poses=['idle','singLEFT','singDOWN','singUP','singRIGHT'].map(p=>art.animations[p]?.frames[0]);assert.equal(new Set(poses).size,5,'each source pose must have its own pixels');assert(!art.partialSourceRecovery);continue;}
  if(t.originalSource||reference.characters[id]?.originalSourceFrames){const art=reference.characters[id];assert(art.originalSourceFrames);assert(!art.authoredFrames);assert(fs.existsSync(art.image));if(art.icon)assert(fs.existsSync(art.icon.image));else assert(t.originalDanceOrDie&&id===t.initial.dad,'only the source-hidden Pinki HUD has no supplied icon');if(id!==t.initial.gf)for(const direction of ['LEFT','DOWN','UP','RIGHT'])assert(art.animations['sing'+direction].frames.length>1);continue;}
  assert(id.startsWith('video-art-'),t.name+' still uses '+id);const art=reference.characters[id];assert(art,id);assert(art.authoredFrames,id);assert(art.name);assert(art.sourceVideo);assert(art.image.startsWith('./assets/dance-video/characters/'));assert(art.icon.image.startsWith('./assets/dance-video/icons/'));assert(fs.existsSync(art.image));assert(fs.existsSync(art.icon.image));
  for(const direction of ['LEFT','DOWN','UP','RIGHT']){const frames=art.animations['sing'+direction].frames;assert.equal(frames.length,9);assert.equal(new Set(frames).size,9);}assert(art.animations.idle.frames.length>=4);
 }
 assert.equal(data.tracks.length,8);
});
