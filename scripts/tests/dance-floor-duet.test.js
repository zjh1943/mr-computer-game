const test=require('node:test'),assert=require('node:assert/strict');
const {danceDuelEnabled,shouldAutoPerformNote}=require('../../computer-apps.js');
const {floorPlaying}=require('../../dance-floor.js');
test('floor cooperation leaves the opponent automatic even after selecting duel',()=>{
 assert.equal(danceDuelEnabled(true,'duel'),false);
 assert.equal(danceDuelEnabled(false,'duel'),true);
 assert.equal(danceDuelEnabled(false,'solo'),false);
 assert.equal(shouldAutoPerformNote({reference:true},{side:'dad'},'play'),true);
});
test('floor scoring waits for the song clock after count-in',()=>{
 assert.equal(floorPlaying({running:true,time:-.2}),false);
 assert.equal(floorPlaying({running:true,time:0}),true);
 assert.equal(floorPlaying({running:false,time:5}),false);
});
