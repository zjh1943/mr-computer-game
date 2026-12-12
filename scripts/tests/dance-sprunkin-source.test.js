const test=require('node:test'),assert=require('node:assert/strict');
const source=require('../../assets/dance-video/original-sprunkin/metadata.json');
const data=require('../../dance-video-data');
test('Sprunkin uses all original notes and full untrimmed source audio',()=>{
 const track=data.tracks.find(t=>t.sourceVideo==='Rl0rrnO-5uQ');assert.equal(track.originalSprunkin,true);assert.equal(track.sourceStart,0);assert.equal(track.notes.length,938);assert.equal(track.notes.filter(n=>n.hit).length,443);assert.equal(track.notes.filter(n=>!n.hit).length,495);assert.equal(track.audioFile,source.track.audioFile);assert.equal(track.singlePerformer,false);assert.deepEqual(track.notes[0],source.track.notes[0]);
});
test('normal and horror cast switch at the original chart event with all source directional frames',()=>{
 const track=data.tracks.find(t=>t.originalSprunkin);assert(track);assert(track.events.some(e=>e.time===65.6&&e.side==='dad'&&e.character==='sprunkin-wenda-dark'));
 for(const id of ['sprunkin-wenda','sprunkin-wenda-dark','sprunkin-bf','sprunkin-bf-dark']){const a=data.characters[id];assert(a?.sourceImage,id);assert(!a.authoredFrames,id);for(const name of ['idle','singLEFT','singDOWN','singUP','singRIGHT'])assert(a.animations[name]?.frames.length>1,id+name);}
});
