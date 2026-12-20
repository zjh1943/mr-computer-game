const test=require('node:test'),assert=require('node:assert/strict');
const swap=require('../../dance-source-swap'),data=require('../../dance-video-data');
const characters=data.characters;
const event=(time,character,extra={})=>({time,character,side:'dad',sourceVerified:true,...extra});
const song=events=>({videoAdapted:true,initial:{dad:'can-newphase-oren'},events});
test('source swap samples exact original out then in durations on the song clock',()=>{
 const track=song([event(10,'can-newphase-lime')]);
 assert.equal(swap.sample(track,'dad',9.49,characters),null);
 assert.deepEqual(swap.sample(track,'dad',9.5,characters),{id:'can-oren',animation:'out',elapsed:0});
 assert.equal(swap.sample(track,'dad',9.99,characters).animation,'out');
 assert.deepEqual(swap.sample(track,'dad',10,characters),{id:'can-lime',animation:'in',elapsed:0});
 assert.equal(swap.sample(track,'dad',10.333334,characters),null);
 assert.deepEqual(swap.sample(track,'dad',9.5,characters),{id:'can-oren',animation:'out',elapsed:0},'backward seeking does not retain state');
 assert.equal(swap.sample(track,'player',10,characters),null);
});
test('matching original atlases only; no invented substitute for missing swap cells',()=>{
 for(const [id,art] of Object.entries(characters).filter(([id])=>id.startsWith('can-')))for(const animation of ['in','out']){
  const resolved=swap.resolveId(id,animation,characters),candidate=characters[id]?.animations?.[animation]?id:id.replace(/^can-newphase-/,'can-');
  assert.equal(resolved,characters[candidate]?.animations?.[animation]?.sourcePrefix===animation?candidate:null,id+' '+animation);
  if(resolved){assert(characters[resolved].originalSourceFrames);assert.equal(characters[resolved].animations[animation].loop,false);}
 }
 assert.equal(swap.resolveId('can-newphase-oren-player','in',characters),'can-oren-player');
 assert.equal(swap.resolveId('can-newphase-simon-player','in',characters),null);
 assert.equal(swap.resolveId('oren','in',characters),null);
 assert.equal(swap.resolveId('can-oren','idle',characters),null);
});
test('only verified real changes play, with no startup or redundant replay',()=>{
 assert.equal(swap.sample(song([]),'dad',0,characters),null);
 for(const events of [[event(10,'can-newphase-oren')],[event(10,'can-newphase-lime',{sourceVerified:false})],[event(0,'can-newphase-lime')]]){
  const track=song(events);assert.equal(swap.sample(track,'dad',events[0].time,characters),null);assert.deepEqual(swap.prepareIds(track,0,20,characters),[]);
 }
 const track=song([event(10,'can-newphase-lime'),event(11,'can-newphase-lime')]);
 assert.equal(swap.sample(track,'dad',11,characters),null);
 for(const excluded of [{...track,videoAdapted:false},{...track,originalSource:'can'}]){assert.equal(swap.sample(excluded,'dad',10,characters),null);assert.deepEqual(swap.prepareIds(excluded,0,20,characters),[]);}
});
test('rapid and simultaneous switches respect actual onstage character and latest clip',()=>{
 const track=song([event(10,'can-newphase-lime'),event(10.1,'can-newphase-durple')]);
 assert.equal(swap.sample(track,'dad',9.9,characters).id,'can-oren');
 assert.equal(swap.sample(track,'dad',10.05,characters).id,'can-lime');
 assert.equal(swap.sample(track,'dad',10.1,characters).id,'can-durple');
 const simultaneous=song([event(10,'can-newphase-lime'),event(10,'can-newphase-oren')]);
 assert.equal(swap.sample(simultaneous,'dad',10,characters),null);
});
test('all tracked Can switches preload their actual sampled atlases',()=>{
 const track=data.tracks.find(t=>t.sourceVideo==='Xp0wclT7zaA');
 const prepared=new Set(swap.prepareIds(track,0,track.duration,characters));assert(prepared.size>0);
 for(const e of track.events)for(const time of [e.time-.001,e.time,e.time+.01]){
  const result=swap.sample(track,e.side,time,characters);if(!result)continue;
  assert(prepared.has(result.id));const clip=characters[result.id].animations[result.animation];
  assert(result.elapsed>=0&&result.elapsed<clip.frames.length/clip.fps);assert(['in','out'].includes(result.animation));
 }
 assert.deepEqual(swap.prepareIds(track,500,501,characters),[]);
 assert.deepEqual(swap.prepareIds(track,2,1,characters),[]);
 for(const t of [NaN,Infinity,-1])assert.equal(swap.sample(track,'dad',t,characters),null);
});
