const test=require('node:test'),assert=require('node:assert/strict'),{footPoints,autoFloorCorners,floorGroundReady,createFootContacts}=require('../../dance-floor.js');
function pose(){return Array.from({length:33},()=>({x:.5,y:.5,z:0,visibility:0}));}
test('visible lower legs provide foot contact points even when toes and heels are hidden',()=>{
 const p=pose();
 for(const [id,x] of [[0,.4],[1,.6]]){
  p[23+id]={x,y:.42,z:0,visibility:.9};
  p[25+id]={x,y:.62,z:0,visibility:.9};
  p[27+id]={x,y:.82,z:0,visibility:.75};
 }
 const feet=footPoints(p);
 assert.equal(feet.length,2);
 assert.ok(feet[0].y>=.82&&feet[0].y<.87);
 assert.ok(feet[1].y>=.82&&feet[1].y<.87);
});
test('estimated leg motion can lift and land even when the contact point is clipped',()=>{
 const contacts=createFootContacts(),map=p=>p,feet=[{id:0,x:.2,y:.99,estimated:true,motionY:1.08},{id:1,x:.8,y:.99,estimated:true,motionY:1.08}];
 assert.equal(contacts.calibrate(feet,map),true);
 assert.deepEqual(contacts.update(feet,map).lanes,[]);
 assert.deepEqual(contacts.update([{...feet[0],motionY:1.01},feet[1]],map).lifted,[0]);
 assert.deepEqual(contacts.update(feet,map).lanes,[0]);
});
test('knees and hips can estimate lower leg endpoints within the image',()=>{
 const p=pose();
 for(const [id,x] of [[0,.4],[1,.6]]){
  p[23+id]={x,y:.4,z:0,visibility:.9};
  p[25+id]={x,y:.6,z:0,visibility:.9};
 }
 const feet=footPoints(p);
 assert.equal(feet.length,2);assert.ok(feet[0].y>.75&&feet[0].y<.85);
 assert.equal(footPoints(p.map(()=>({x:.5,y:.5,z:0,visibility:0}))).length,0);
});
test('partly cropped shins can use the bottom of the camera image as a contact estimate',()=>{
 const p=pose();
 for(const [id,x] of [[0,.4],[1,.6]]){
  p[23+id]={x,y:.5,z:0,visibility:.9};
  p[25+id]={x,y:.78,z:0,visibility:.9};
 }
 const feet=footPoints(p);
 assert.equal(feet.length,2);assert.ok(feet.every(p=>p.y>=.9&&p.y<1));
 const corners=autoFloorCorners(null,feet);
 assert.ok(corners);assert.equal(floorGroundReady(null,corners,feet),true);
 assert.equal(floorGroundReady(null,corners,feet.slice(0,1)),false);
});
test('visible knees near the bottom work even if hips and feet are cropped',()=>{
 const p=pose();p[25]={x:.35,y:.76,z:0,visibility:.8};p[26]={x:.65,y:.78,z:0,visibility:.8};
 const feet=footPoints(p);
 assert.equal(feet.length,2);assert.ok(feet.every(p=>p.estimated&&p.y>=.9));
 assert.ok(autoFloorCorners(null,feet));
});
