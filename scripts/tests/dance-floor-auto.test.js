const test=require('node:test'),assert=require('node:assert/strict'),floor=require('../../dance-floor.js');
test('automatic calibration requires visible ground and both feet inside the floor',()=>{
 const feet=[{x:.42,y:.82},{x:.58,y:.85}],ground={width:20,height:20,mask:new Uint8Array(400).fill(1)};
 const corners=floor.autoFloorCorners(ground,feet);
 assert.equal(corners.length,4);
 const map=floor.floorMap(corners);
 assert.ok(feet.every(p=>floor.laneAt(map(p))!==null));
 assert.equal(floor.autoFloorCorners({...ground,mask:new Uint8Array(400)},feet),null);
 assert.equal(floor.autoFloorCorners(ground,feet.slice(0,1)),null);
});
