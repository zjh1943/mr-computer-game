const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..'),metadata=require('../../assets/dance-menu/source-scenes/metadata.json');
const read=file=>fs.readFileSync(path.join(root,file.replace(/^\.\//,'')));
test('all retained original assets match recorded archive byte hashes',()=>{
 assert(metadata.originals.length>25);
 for(const file of metadata.originals)assert.equal(crypto.createHash('sha256').update(read(file.path)).digest('hex'),file.sha256,file.path);
});
test('native GF and Black use actual source animation frames, timing and source files',()=>{
 for(const [id,count,fps,loop] of [['girlfriend',22,24.4,true],['black',3,8,true]]){
  const art=metadata.characters[id],idle=art.animations.idle,png=read(art.image);assert.equal(idle.frames.length,count);assert.equal(idle.sourceFrameCount,count);assert.equal(idle.fps,fps);assert.equal(idle.loop,loop);assert(art.originalSourceFrames);
  assert.equal(png.readUInt32BE(16),art.cell[0]*art.columns);assert.equal(png.readUInt32BE(20),art.cell[1]*Math.ceil(count/art.columns));
  assert(art.sourceFiles.every(file=>read(file).length>0));assert.equal(art.sourceFrameNames.length,count);
 }
 assert.equal(metadata.characters.girlfriend.posterCompatible,true);assert.equal(metadata.characters.black.posterCompatible,false);
 const lua=read(metadata.scenes.bf.sourceLua).toString();assert.match(lua,/'girlfriend','backdrop\/girlfriend',1510,830/);assert.match(lua,/'anim',24\.4,true/);
});
test('each scene retains original background and overlay images with exact Lua transforms',()=>{
 for(const name of ['standard','bf','erect']){
  const scene=metadata.scenes[name],lua=read(scene.sourceLua).toString(),stage=JSON.parse(read(scene.sourceStage));
  assert.equal(scene.backgroundPaths.length,4);assert.equal(scene.overlayPaths.length,2);assert.equal(stage.defaultZoom,.9);
  for(const layer of scene.layers){assert(lua.includes("'"+layer.sourceImage+"'"));assert.equal(read(layer.image).subarray(1,4).toString(),'PNG');assert.equal(layer.scale.length,2);assert.equal(layer.scrollFactor.length,2);}
  assert.deepEqual(scene.layers.map(l=>l.position),[[-250,-80],[-150,450],[-200,700],[-100,1050],[-400,-125],[-100,-125]]);
 }
 assert.deepEqual(JSON.parse(read(metadata.scenes.bf.sourceStage)).boyfriend,[1190,780]);
 assert.deepEqual(metadata.scenes.bf.actors[0].position,[1510,830]);
});
test('literal source cover props retain clipping and recorded source image bytes',()=>{
 const props=require('../../assets/dance-menu/source-scenes/props/metadata.json');assert.equal(props.length,4);
 for(const prop of props){
  const png=read(prop.image);assert.equal(crypto.createHash('sha256').update(png).digest('hex'),prop.imageSHA256);assert.equal(crypto.createHash('sha256').update(read(prop.source)).digest('hex'),prop.sourceSHA256);
  assert.equal(png.readUInt32BE(16),prop.bounds[2]);assert.equal(png.readUInt32BE(20),prop.bounds[3]);assert.equal(png[25],6,'RGBA cutout');assert(prop.opaquePixelCount>100);assert(prop.opaquePixelCount<prop.pixelCount*.98,'background was removed');assert(prop.originalClipping);assert.equal(prop.render,'literal-cover-cutout');assert.match(prop.maskMethod,/No inpaint/);
 }
});
