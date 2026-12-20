const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const data=require('../../dance-video-data'),game=require('../../computer-apps');
test('phones and touch tablets select native gameplay without mutating desktop source songs',()=>{
 const tracks=data.tracks.filter(t=>t.sourcePlayback);assert.equal(tracks.length,4);
 for(const song of tracks){
   for(const layout of ['mobile','tablet']){const native=game.dancePlaybackSong(song,layout);assert.equal(native.sourcePlayback,undefined);assert.equal(native.audioFile,song.audioFile);assert.equal(native.notes,song.notes);assert.equal(native.initial,song.initial);assert.equal(native.video,undefined);assert.notEqual(native,song);}
   assert.equal(game.dancePlaybackSong(song,'desktop'),song);assert(song.sourcePlayback);
 }
 for(const song of data.tracks.filter(t=>t.originalSource))assert.equal(game.dancePlaybackSong(song,'mobile'),song);
});
test('source stages use complete local original-frame packs and one original audio file',()=>{for(const song of data.tracks){if(song.originalSource){assert(!song.sourcePlayback);continue;}const spec=song.sourcePlayback,pack=spec.frameAtlas;assert(spec,song.id);assert.equal(spec.audioFile,song.audioFile);assert.equal(spec.start,0);assert.equal(spec.sourceVideoStart,song.sourceStart||0);assert.equal(spec.sharedScene,true);assert.equal(pack.fps,15);assert.equal(pack.files.length,Math.ceil(pack.frameCount/(pack.columns*pack.rows)));assert(fs.existsSync(spec.audioFile));for(const file of pack.files){assert(fs.existsSync(file),file);assert.match(file,/-[a-f0-9]{12}\.webp$/);}}});

test('live source-video player notes remain judged from keyboard and touch input',()=>{
 const song=data.tracks.find(t=>t.sourceVideo==='Xp0wclT7zaA');
 assert.equal(game.shouldAutoPerformNote(song,{side:'player'},'play'),false);
 assert.equal(game.shouldManuallyPerform(song,{animate:true}),true);
 const n=song.notes.find(n=>n.side==='player');assert(game.findPlayableDanceNote([{...n,done:false}],n.lane,n.time,'easy'));
});
test('all game entry points and the offline pack include the shared stage',()=>{
 for(const file of ['computer-portal.js','game-player.js'])assert(fs.readFileSync(file,'utf8').includes('dance-source-video-stage.js'),file);
 const html=fs.readFileSync('computer.html','utf8');assert(html.includes('dance-source-video-stage.css'));
 const manifest=require('../../dance-offline-manifest.json');for(const song of data.tracks.filter(t=>t.sourcePlayback))for(const file of [song.sourcePlayback.audioFile,...song.sourcePlayback.frameAtlas.files,...song.sourcePlayback.idleSegments.map(p=>p.file)])assert(manifest.assets.includes(file.slice(1)),file);
 assert(manifest.assets.includes('/dance-source-video-stage.js'));assert(manifest.assets.includes('/dance-source-video-stage.css'));
});

test('video-authored player sprites keep their observed facing instead of getting mirrored twice',()=>{const art=data.characters['can-newphase-simon-player'];assert.equal(art.observedPoses[0].outputOrientation,'player');assert.equal(game.sourceRenderScale('player',art),1);assert.equal(game.sourceRenderScale('opponent',art),-1);assert.equal(game.sourceRenderScale('opponent',data.characters['can-newphase-oren']),1);assert.equal(game.sourceRenderScale('player',{flip:false}),-1);});

test('each source role has contiguous phase-specific idle coverage with real registered images',()=>{for(const song of data.tracks.filter(t=>t.sourcePlayback)){for(const side of ['left','right']){const entries=song.sourcePlayback.idleSegments.filter(p=>p.side===side).sort((a,b)=>a.from-b.from);let end=0;for(const p of entries){assert.equal(p.from,end,song.id+side);assert(p.to>p.from);assert(p.verifiedSourceFrame);assert(fs.existsSync(p.file));assert(p.camera.scale>0);assert(p.clipRect.width>0);end=p.to;}assert.equal(end,song.duration);}}});

test('native mobile sprite layout removes transparent atlas padding without changing source pixels',()=>{const pixels=new Uint8ClampedArray(8*12*4);for(let y=6;y<12;y++)for(let x=2;x<6;x++)pixels[(y*8+x)*4+3]=255;assert.deepEqual(game.sourceSpriteLayout(8,12,pixels),{scale:2,bottom:0,centerX:0});assert.equal(game.sourceSpriteLayout(2,2,new Uint8ClampedArray(16)),null);});
