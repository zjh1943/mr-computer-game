const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const game=require('../../computer-apps');
test('video library links only implemented Sprunki games, leaving non-game videos as videos',()=>{
 const {gameForVideo}=require('../../sprunki-videos');for(const t of require('../../dance-video-data').tracks)assert.equal(gameForVideo(t.sourceVideo),t.id);assert.equal(gameForVideo('_bwDYOzbkBY'),'friend-like-you');assert.equal(gameForVideo('y2XqQaQytOw'),null);assert.equal(gameForVideo('ezdLTJOTwY0'),null);assert.equal(gameForVideo('unknown'),null);
});
test('new stages wait for player input instead of playing their recorded player motions',()=>{
 const song={videoAdapted:true,reference:true};assert.equal(game.shouldAutoPerformNote(song,{side:'player'},'play'),false);assert.equal(game.shouldAutoPerformNote(song,{side:'player'},'practice'),false);assert.equal(game.shouldAutoPerformNote(song,{side:'player'},'watch'),true);assert.equal(game.shouldAutoPerformNote(song,{side:'dad'},'play'),true);assert.equal(game.shouldAutoPerformNote(song,{side:'dad'},'duel'),false);assert.equal(game.shouldAutoPerformNote({}, {side:'player'},'play'),true);assert.equal(game.shouldManuallyPerform(song,{animate:true}),true);assert.equal(game.shouldManuallyPerform({reference:true},{animate:true}),true);
});
test('independent chart judges real four direction input with the existing forgiving window',()=>{
 const notes=[0,1,2,3].map(lane=>({time:2,lane,side:'player'}));for(let lane=0;lane<4;lane++)assert.equal(game.findPlayableDanceNote(notes,lane,2.3,'easy'),notes[lane]);notes[0].done=true;assert.equal(game.findPlayableDanceNote(notes,0,2,'easy'),undefined);assert.equal(game.findPlayableDanceNote(notes,1,5,'easy'),undefined);
});
test('new charts keep opponent and player ownership rather than fabricating both sides',()=>{
 for(const t of require('../../dance-video-data').tracks){const split=game.battleChart(t);assert(split.player.length>60);if(t.singlePerformer)assert.equal(split.opponent.length,0);else assert(split.opponent.length>60);}
});
test('reviewed Sprunki videos become independent audio/chart stages, never video players',()=>{
 const tracks=require('../../dance-video-data').tracks;assert.equal(tracks.length,8);const rejected=['y2XqQaQytOw','mRnHQ92OChY','ezdLTJOTwY0'];for(const t of tracks){assert(!rejected.includes(t.sourceVideo));assert(t.reference);assert(!t.sourceGame&&!t.video&&!t.localVideo,t.id);assert(fs.existsSync(t.audioFile.slice(2)));assert(fs.existsSync(t.menuPreview.slice(2)));assert(t.notes.length>60,t.id);assert.equal(new Set(t.notes.filter(n=>n.side==='player').map(n=>n.lane)).size,4,t.id);assert(t.notes.every(n=>n.time>=0&&n.time<t.duration&&n.hold>=0));assert(t.chartMethod.includes('video')||t.chartMethod==='original-source-chart');assert((t.videoSource||t.source).includes(t.sourceVideo));assert(t.initial.player);assert(Array.isArray(t.events));}
});
