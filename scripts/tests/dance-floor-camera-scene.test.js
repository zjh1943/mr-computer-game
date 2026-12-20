const test=require('node:test'),assert=require('node:assert/strict'),floor=require('../../dance-floor.js');
test('camera image fits the middle of the stage without cropping calibration coordinates',()=>{
 const r=floor.cameraRect(1000,600,640,480);
 assert.deepEqual(r,{x:240,y:105,width:520,height:390});
});
test('floor coordinates project back onto the live camera image',()=>{
 const corners=[{x:.2,y:.5},{x:.8,y:.5},{x:.95,y:.95},{x:.05,y:.95}];
 const p=floor.cameraFloorPoint(corners,{x:.5,y:1},{x:240,y:105,width:520,height:390});
 assert.ok(Math.abs(p.x-500)<.001);assert.ok(Math.abs(p.y-475.5)<.001);
});
