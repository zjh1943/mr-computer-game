const test=require('node:test');
const assert=require('node:assert/strict');
const {danceTouchLead,danceTouchTravel}=require('../../dance-touch-layout');
const fs=require('node:fs');

test('phone defaults to the gray character and preserves explicit choices',()=>{
  assert.equal(danceTouchLead('mobile',null,'computer'),'gray');
  assert.equal(danceTouchLead('mobile','oren','computer'),'oren');
  assert.equal(danceTouchLead('tablet',null,'computer'),'computer');
});
test('tablet notes travel upward to the top receptors; phone stays downward',()=>{
  assert.deepEqual(danceTouchTravel('tablet',600,80,120),{start:640,target:120});
  assert.deepEqual(danceTouchTravel('mobile',600,80,520),{start:-40,target:520});
});
test('standalone website loads the same touch fixes as the Computer entry',()=>{
  const player=fs.readFileSync('game-player.js','utf8');
  const html=fs.readFileSync('computer.html','utf8');
  for(const file of ['dance-touch-layout.js','dance-touch-layout.css']){
    assert(player.includes(file),file+' missing from standalone entry');
    assert(html.includes(file),file+' missing from Computer entry');
  }
  assert(player.indexOf("'dance-touch-layout.js'")<player.indexOf("load('computer-apps.js')"));
});
