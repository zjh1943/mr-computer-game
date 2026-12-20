const test=require('node:test'),assert=require('node:assert/strict'),{createMotionContacts}=require('../../dance-floor.js');
const frame=(lane=-1,value=100)=>{const width=96,height=72,data=new Uint8Array(width*height).fill(100);
 if(lane>=0)for(let y=48;y<71;y++)for(let x=Math.floor(lane*width/4);x<Math.floor((lane+1)*width/4);x++)data[y*width+x]=value;
 return {width,height,data};};
test('camera motion emits one step and releases after settling without scoring a parked foot',()=>{
 const m=createMotionContacts();
 assert.deepEqual(m.update(frame(),0).lanes,[]);
 assert.deepEqual(m.update(frame(1,170),50).lanes,[]);
 assert.deepEqual(m.update(frame(1,170),120).lanes,[1]);
 m.update(frame(1,170),250);
 assert.deepEqual(m.update(frame(1,170),450).lifted,[1]);
 assert.deepEqual(m.update(frame(1,170),800).lanes,[]);
});
test('a whole-camera brightness jump does not count as four steps',()=>{
 const m=createMotionContacts();m.update(frame(),0);
 const bright=frame();bright.data.fill(180);
 m.update(bright,50);assert.deepEqual(m.update(bright,150).lanes,[]);
});
