const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const music=require('../../dance-music'),data=require('../../dance-video-data');
test('every new song uses newly authored source-specific actors and icons',()=>{
 const reference=require('../../dance-reference-data');for(const t of music.tracks.filter(t=>t.videoAdapted))for(const id of Object.values(t.initial).filter(Boolean)){
  assert(id.startsWith('video-art-'),t.name+' still uses '+id);const art=reference.characters[id];assert(art,id);assert(art.authoredFrames,id);assert(art.name);assert(art.sourceVideo);assert(art.image.startsWith('./assets/dance-video/characters/'));assert(art.icon.image.startsWith('./assets/dance-video/icons/'));assert(fs.existsSync(art.image));assert(fs.existsSync(art.icon.image));
  for(const direction of ['LEFT','DOWN','UP','RIGHT']){const frames=art.animations['sing'+direction].frames;assert.equal(frames.length,9);assert.equal(new Set(frames).size,9);}assert(art.animations.idle.frames.length>=4);
 }
 assert.equal(data.tracks.length,8);
});
