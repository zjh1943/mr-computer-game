const test=require('node:test'),assert=require('node:assert/strict');
const game=require('../../computer-apps'),music=require('../../dance-music');
test('all playable reference songs leave our movements to actual input',()=>{
 for(const song of music.tracks.filter(t=>t.reference)){
  assert.equal(game.shouldAutoPerformNote(song,{side:'player',hit:true},'play'),false,song.id);
  assert.equal(game.shouldManuallyPerform(song,{animate:true}),true,song.id);
  assert.equal(game.shouldAutoPerformNote(song,{side:'dad',hit:false},'play'),true);
  assert.equal(game.shouldAutoPerformNote(song,{side:'player',hit:true},'watch'),true);
 }
});
test('source No Animation notes still judge input without inventing a singing pose',()=>{
 assert.equal(game.shouldManuallyPerform({reference:true},{animate:false}),false);
 assert.equal(game.shouldManuallyPerform({reference:true},{animate:true}),true);
});
test('single player accepts WASD and arrows in the same four directions; duel keeps separate sides',()=>{
 for(const [code,lane] of [['KeyA',0],['KeyS',1],['KeyW',2],['KeyD',3],['ArrowLeft',0],['ArrowDown',1],['ArrowUp',2],['ArrowRight',3]]){
  assert.deepEqual(game.danceKeyInput({code,key:'无'},false),{lane,side:'right'});
  assert.deepEqual(game.danceKeyInput({code,key:'无'},true),{lane,side:code.startsWith('Key')?'left':'right'});
 }
});
test('native Computer can load saved soundtrack without a service worker controlling its URL',async()=>{
 const saved=new Response('saved music');let request;
 const response=await music.loadLocalAudio('./assets/song.m4a?v=new',{fetch:async()=>{throw Error('offline');},caches:{match:async(url,opts)=>{request={url,opts};return saved;}}});
 assert.equal(await response.text(),'saved music');assert.equal(request.opts.ignoreSearch,true);
 await assert.rejects(()=>music.loadLocalAudio('/missing',{fetch:async()=>{throw Error('offline');},caches:{match:async()=>undefined}}),/offline/);
});
test('direction follows the actual rendered flip, including naturally left-facing player sprites',()=>{
 assert.equal(game.orientedLane('player',0,false,1),0);
 assert.equal(game.orientedLane('player',3,false,-1),0);
 assert.equal(game.orientedLane('opponent',0,false,-1),3);
 assert.equal(game.orientedLane('opponent',1,false,-1),1);
 assert.equal(game.orientedLane('player',0,true,-1),0);
});
test('playing does not steal direction keys from editable controls',()=>{
 for(const tagName of ['INPUT','TEXTAREA','SELECT'])assert.equal(game.danceInputBlockedTarget({tagName}),true);
 assert.equal(game.danceInputBlockedTarget({tagName:'DIV',isContentEditable:true}),true);
 assert.equal(game.danceInputBlockedTarget({tagName:'BODY'}),false);
});
test('releasing a second binding leaves the same direction held by the first binding',()=>{
 const held=game.createDanceKeyboardHolds();held.press('ArrowDown',{lane:1,side:'right'});held.press('KeyS',{lane:1,side:'right'});assert.equal(held.release('KeyS'),null);assert.deepEqual(held.release('ArrowDown'),{lane:1,side:'right'});
 held.press('KeyS',{lane:1,side:'left'});held.press('ArrowDown',{lane:1,side:'right'});assert.deepEqual(held.release('KeyS'),{lane:1,side:'left'});held.clear();assert.equal(held.release('ArrowDown'),null);
});

test('empty or wrong-time presses never trigger a singing pose',()=>{for(const song of [{reference:true},{videoAdapted:true},{}]){assert.equal(game.shouldManuallyPerform(song,null),false);assert.equal(game.shouldManuallyPerform(song,undefined),false);assert.equal(game.shouldManuallyPerform(song,{animate:true}),true);}});
