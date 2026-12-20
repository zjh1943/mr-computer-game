const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const layout=require('../../dance-preview-layout'),manifest=require('../../assets/dance-menu/preview-layouts.json'),reference=require('../../dance-reference-data'),video=require('../../dance-video-data');
const modules={DanceOrDieStage:require('../../dance-or-die-stage'),DanceAbandonedStage:require('../../dance-abandoned-stage'),DanceTemuStage:require('../../dance-temu-stage'),DanceSprunkinStage:require('../../dance-sprunkin-stage')};
test('poster coordinates refer to actual source image dimensions and observed subset only',()=>{
 const png=fs.readFileSync('assets/dance-menu/sprunki-preview.png');assert.deepEqual(manifest.poster.size,[png.readUInt32BE(16),png.readUInt32BE(20)]);
 const scene=layout.layout(reference.tracks[0],{player:'wenda',dad:'boyfriend'},460,249,reference.characters);
 assert.equal(scene.kind,'poster');assert.deepEqual(scene.placements.map(p=>p.id),['mr_sun','mr_tree','jevin','brud','raddy','vineria','sky','pinki','oren','simon']);
 for(const p of scene.placements){assert.deepEqual([p.x,p.y,p.width,p.height],p.sourceBounds);assert.equal(p.animation,'idle');assert.equal(p.fit,'visible-idle-bounds');}
 assert.equal(scene.placements.find(p=>p.id==='simon').facing,'left');assert.equal(scene.placements.find(p=>p.id==='oren').facing,'right');
 assert(!scene.placements.some(p=>['computer','wenda','boyfriend','gray'].includes(p.id)));assert.equal(scene.props[0].id,'computer-on-stand');
});
test('resizing preserves poster proportions and occlusion order',()=>{
 const small=layout.layout(reference.tracks[0],null,460,249,reference.characters),big=layout.layout(reference.tracks[0],null,920,498,reference.characters);
 for(let i=0;i<small.placements.length;i++){for(const key of ['x','y','width','height'])assert.equal(big.placements[i][key],small.placements[i][key]*2);assert.equal(big.placements[i].z,small.placements[i].z);}
 const wide=layout.layout(reference.tracks[0],null,600,249,reference.characters);assert.equal(wide.viewport.x,70);assert.equal(wide.placements[0].x,small.placements[0].x+70);
});
test('poster selection never assigns an unobserved alternate cover',()=>{
 for(const id of manifest.poster.trackIds)assert.equal(layout.layout({id},null,460,249,reference.characters).kind,'poster');
 assert.equal(layout.layout({id:manifest.poster.trackIds[1],menuPreview:'./different.png'},null,460,249,reference.characters),null);
 assert.equal(layout.layout({id:'unknown'},null,460,249,reference.characters),null);
});
test('actual music menu covers resolve to individually observed layouts with black bars cropped',()=>{
 const music=require('../../dance-music');
 const expected={
  'reference-colorful-bunch':['mr_sun','mr_tree','jevin','brud','raddy','vineria','sky','pinki','oren','simon'],
  'reference-colorful-bunch-(bf-mix)':['simon','boyfriend'],
  'reference-colorful-bunch-erect':['simon','sky']
 };
 for(const [id,ids] of Object.entries(expected)){
  const track=music.tracks.find(t=>t.id===id);assert(track.menuPreview);
  const scene=layout.layout(track,null,480,270,reference.characters);
  assert.equal(scene.kind,'poster',id);assert.equal(scene.reference,track.menuPreview);assert.deepEqual(scene.contentBounds,[0,45,480,270]);assert.deepEqual(scene.placements.map(p=>p.id),ids);
  for(const p of scene.placements){assert.equal(p.x,p.sourceBounds[0]);assert.equal(p.y,p.sourceBounds[1]-45);}
  const large=layout.layout(track,null,960,540,reference.characters);for(let i=0;i<ids.length;i++)for(const key of ['x','y','width','height'])assert.equal(large.placements[i][key],scene.placements[i][key]*2);
 }
 const bf=layout.layout(music.tracks.find(t=>t.id.includes('(bf-mix)')),null,480,270,reference.characters);assert(bf.unresolved.some(p=>p.id==='girlfriend'));assert.deepEqual(bf.props,[]);
 const erect=layout.layout(music.tracks.find(t=>t.id.endsWith('-erect')),null,480,270,reference.characters);assert.deepEqual(erect.unresolved,[]);assert(erect.props.some(p=>p.id==='angled-monitor'&&p.image));assert(erect.props.some(p=>p.id==='unidentified-pink-fragment'&&p.image));
});
test('exact source Girlfriend with speaker animates as one actor and mismatched Black stays excluded',()=>{
 const imported=require('../../assets/dance-menu/source-scenes/metadata.json'),arts={...reference.characters,...imported.characters},music=require('../../dance-music');
 const bf=layout.layout(music.tracks.find(t=>t.id.includes('(bf-mix)')),null,480,270,arts),gf=bf.placements.find(p=>p.id==='girlfriend');
 assert.deepEqual(gf.sourceBounds,[325,116,155,199]);assert.equal(gf.y,71);assert.equal(bf.scene,'bf');assert(!bf.unresolved.some(p=>p.id==='girlfriend'));
 const erect=layout.layout(music.tracks.find(t=>t.id.endsWith('-erect')),null,480,270,arts);assert(!erect.placements.some(p=>p.id==='black'));assert(erect.props.some(p=>p.id==='clipped-white-eye-cameo'&&p.render==='literal-cover-cutout'));assert.equal(erect.scene,'erect');
});
test('original central source logo uses measured JPEG location and is never added to BF or Erect',()=>{
 const music=require('../../dance-music'),track=music.tracks.find(t=>t.id==='reference-colorful-bunch'),scene=layout.layout(track,null,480,270,reference.characters),logo=scene.props.find(p=>p.id==='source-logo');
 assert.equal(logo.image,'./assets/dance-menu/source-logo.png');assert.deepEqual(logo.bounds,[226,181,128,123]);assert.deepEqual([logo.x,logo.y,logo.width,logo.height],[226,136,128,123]);assert(logo.z>Math.max(...scene.placements.map(p=>p.z)));assert(logo.measurement.normalizedSquaredDifference<.03);
 assert(scene.props.findIndex(p=>p.id==='computer-on-stand')<scene.props.findIndex(p=>p.id==='source-logo'),'stand draws before foreground title');
 const large=layout.layout(track,null,960,540,reference.characters).props.find(p=>p.id==='source-logo');assert.deepEqual([large.x,large.y,large.width,large.height],[452,272,256,246]);
 for(const id of ['reference-colorful-bunch-(bf-mix)','reference-colorful-bunch-erect'])assert(!layout.layout(music.tracks.find(t=>t.id===id),null,480,270,reference.characters).props.some(p=>p.id==='source-logo'));
});
test('native stages use exact stage coordinates, source registration and original scene camera',()=>{
 for(const track of video.tracks.filter(t=>t.originalSource)){
  const spec=manifest.native[track.originalSource],metadata=video[spec.metadata],scene=layout.layout(track,null,1280,720,video.characters,video,modules);
  assert.equal(scene.kind,'native-stage');assert(scene.placements.length>0,track.originalSource);
  const stage=metadata.stage||metadata.stages[metadata.track.initialStage].stage;
  for(const p of scene.placements){assert.deepEqual(p.base,stage[p.side==='player'?'boyfriend':p.side==='gf'?'girlfriend':'opponent']);const a=metadata.characters[p.id],u=a.registration.sourceUnitsPerCellPixel*(a.sourceScale||1);assert.equal(p.world.width,a.cell[0]*u);assert.equal(p.x,640+(p.world.x-scene.camera[0])*scene.zoom);assert.equal(p.fit,'registered-cell');}
 }
});
test('missing source metadata or missing art never gets an invented position',()=>{
 assert.equal(layout.layout(video.tracks.find(t=>t.originalSource),null,460,249,{},{}),null);
 assert.deepEqual(layout.layout(reference.tracks[0],null,460,249,{}).placements,[]);
 assert.equal(layout.layout(reference.tracks[0],null,0,249,reference.characters),null);
});
