const test=require('node:test'),assert=require('node:assert/strict');
const floor=require('../../dance-floor.js');
test('the floor mat only exposes our chart, with no opponent arrow bank',()=>{
 const ours=[{lane:1,time:2}],opponent=[{lane:3,time:2}];
 assert.deepEqual(floor.floorNotes({right:ours,left:opponent}),ours);
 assert.deepEqual(floor.floorNotes({left:opponent}),[]);
});
test('standing at calibration or sliding across a boundary cannot create a stamp',()=>{
 const contacts=floor.createFootContacts(),feet=[{id:0,x:.24,y:.75},{id:1,x:.8,y:.75}],map=p=>p;
 assert(contacts.calibrate(feet,map));
 for(let t=0;t<30000;t+=50)assert.deepEqual(contacts.update(feet,map,t).lanes,[]);
 for(let t=30000;t<31000;t+=50)assert.deepEqual(contacts.update([{...feet[0],x:t%100===0?.249:.251},feet[1]],map,t).lanes,[]);
 contacts.update([{...feet[0],y:.5},feet[1]],map,31100);
 assert.deepEqual(contacts.update(feet,map,31200).lanes,[0]);
 assert.deepEqual(contacts.update([{...feet[0],x:.26},feet[1]],map,31300).lanes,[]);
});
test('bending the knees with feet planted does not arm a stamp',()=>{
 const contacts=floor.createFootContacts(),map=p=>p,feet=[{id:0,x:.2,y:.75,leg:[0,.8,0],down:[0,1,0]},{id:1,x:.8,y:.75,leg:[0,.8,0],down:[0,1,0]}];
 contacts.calibrate(feet,map);
 contacts.update(feet.map(p=>({...p,leg:[0,.55,0]})),map,100);
 assert.deepEqual(contacts.update(feet,map,200).lanes,[]);
});
test('calibrated perspective floor maps corners and interior',()=>{const corners=[{x:.2,y:.3},{x:.8,y:.3},{x:.95,y:.9},{x:.05,y:.9}],map=floor.floorMap(corners);for(let i=0;i<4;i++){const p=map(corners[i]);assert(Math.abs(p.x-[0,1,1,0][i])<1e-6);assert(Math.abs(p.y-[0,0,1,1][i])<1e-6);}assert.equal(floor.laneAt(map({x:.3,y:.4})),0);assert.equal(floor.laneAt({x:.8,y:.2}),3);assert.equal(floor.laneAt({x:.3,y:.8}),1);assert.equal(floor.laneAt({x:1.1,y:.8}),null);assert.equal(floor.floorMap([corners[0],corners[2],corners[1],corners[3]]),null);});
test('steps require stable entry, release on loss, and do not repeat while standing',()=>{const events=[],input=floor.createSteps(l=>events.push('d'+l),l=>events.push('u'+l));input.update([0],0);input.update([0],80);input.update([0],160);assert.deepEqual(events,['d0']);input.update([],200);input.update([],400);assert.deepEqual(events,['d0','u0']);input.update([0,0],500);input.update([0,0],580);assert.deepEqual(events,['d0','u0','d0']);input.clear();assert.deepEqual(events,['d0','u0','d0','u0']);});
test('low confidence feet cannot press and two feet may press different lanes',()=>{const landmarks=Array.from({length:33},()=>({x:.2,y:.8,visibility:.1}));assert.deepEqual(floor.footPoints(landmarks),[]);for(const i of [27,29,31])landmarks[i].visibility=.9;assert.equal(floor.footPoints(landmarks).length,1);});
test('mobile configuration needs a real flat orientation',()=>{assert.equal(floor.canConfigure('desktop',false),true);assert.equal(floor.canConfigure('mobile',false),false);assert.equal(floor.isFlat(null,null),false);assert.equal(floor.isFlat(0,0),true);assert.equal(floor.isFlat(80,0),false);assert.equal(floor.canConfigure('mobile',true),true);});
test('floor retains the same four horizontal directions as the mobile controls',()=>{assert.deepEqual([.125,.375,.625,.875].map(x=>floor.laneAt({x,y:.5})),[0,1,2,3]);});
test('floor coverage only counts recognized ground within the calibrated area',()=>{const frame={width:4,height:4,mask:Uint8Array.from([0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1])};assert.equal(floor.groundCoverage(frame,[{x:0,y:.5},{x:1,y:.5},{x:1,y:1},{x:0,y:1}]),1);assert.equal(floor.groundCoverage(frame,[{x:0,y:0},{x:1,y:0},{x:1,y:.5},{x:0,y:.5}]),0);assert.equal(floor.groundCoverage(null,[]),0);});
test('visible floor divisions match judged lanes under an asymmetric perspective',()=>{const corners=[{x:.1,y:.2},{x:.9,y:.35},{x:.8,y:.9},{x:.2,y:.7}],map=floor.floorMap(corners);for(const x of [.25,.5,.75])for(const y of [0,.5,1]){const p=floor.floorPoint(corners,{x,y}),uv=map(p);assert(Math.abs(uv.x-x)<1e-6);assert(Math.abs(uv.y-y)<1e-6);}});
test('held arrows remain visible for their full duration',()=>{assert.equal(floor.noteVisible({time:2,hold:3,headHit:true},4),true);assert.equal(floor.noteVisible({time:2,hold:3,headHit:true},5.1),false);assert.equal(floor.noteVisible({time:2,hold:0},2.3),false);assert.equal(floor.noteVisible({time:2,hold:3,done:true},3),false);});
test('a floor arrow stays visible for the whole selected judgment window',()=>{assert.equal(floor.noteVisible({time:2,lane:0},2.6,.7),true);assert.equal(floor.noteVisible({time:2,lane:0},2.71,.7),false);});
test('a calibrated foot can lift and stamp the same lane without leaving sideways',()=>{const contacts=floor.createFootContacts(),map=p=>p,feet=[{id:0,x:.2,y:.75},{id:1,x:.8,y:.75}];assert(contacts.calibrate(feet,map));assert.deepEqual(contacts.update(feet,map).lanes,[]);const lifted=contacts.update([{id:0,x:.2,y:.5},feet[1]],map);assert.deepEqual(lifted.lanes,[]);assert.deepEqual(lifted.lifted,[0]);assert.deepEqual(contacts.update([{id:0,x:.2,y:.76},feet[1]],map).lanes,[0]);assert.deepEqual(contacts.update([{id:0,x:.2,y:.74},feet[1]],map).lifted,[]);});
test('tracking reacquisition does not invent a new stamp',()=>{const contacts=floor.createFootContacts(),map=p=>p,feet=[{id:0,x:.2,y:.75},{id:1,x:.8,y:.75}];contacts.calibrate(feet,map);contacts.update([],map,0);assert.deepEqual(contacts.update(feet,map,200).lanes,[]);contacts.update(feet.map(p=>({...p,y:.5})),map);assert.deepEqual(contacts.update(feet,map).lanes,[0,3]);assert.equal(contacts.calibrate([feet[0]],map),false);});
test('unused original video frame sheets are excluded from native offline gameplay',()=>{const manifest=require('../../dance-offline-manifest.json');assert(!manifest.assets.some(p=>p.includes('/source-frames/')));for(const p of ['/dance-floor.js','/dance-floor.css','/assets/dance-floor/pose_landmarker_lite.task','/assets/dance-floor/vision/vision_bundle.mjs'])assert(manifest.assets.includes(p),p);});
test('a cancelled camera request closes a late stream instead of restarting capture',async()=>{
 class Element{constructor(){this.children=[];this.nodes=new Map();this.options=[];this.value='';this.classList={toggle(){}};this.dataset={};}append(...nodes){this.children.push(...nodes);}querySelector(q){if(!this.nodes.has(q))this.nodes.set(q,new Element());return this.nodes.get(q);}getContext(){return {};}setAttribute(){}replaceChildren(){this.options=[];}pause(){}remove(){}play(){plays++;throw Error('Cancelled stream must never play');}}
 const original={};for(const name of ['document','window','navigator','requestAnimationFrame','cancelAnimationFrame'])original[name]=Object.getOwnPropertyDescriptor(globalThis,name);
 let resolve,stops=0,plays=0,layout='desktop';const listeners=new Map();try{Object.defineProperties(globalThis,{document:{configurable:true,value:{hidden:false,createElement:()=>new Element(),addEventListener(){},removeEventListener(){}}},window:{configurable:true,value:{addEventListener(name,fn){listeners.set(name,fn);},removeEventListener(){}}},navigator:{configurable:true,value:{mediaDevices:{getUserMedia:()=>new Promise(r=>resolve=r)}}},requestAnimationFrame:{configurable:true,value:()=>1},cancelAnimationFrame:{configurable:true,value:()=>{}}});const host=new Element(),api=floor.mount({host,stage:new Element(),getLayout:()=>layout,getState:()=>({running:false}),hit(){},release(){},onMode(){}}),panel=host.children[1];const opening=panel.querySelector('[data-action=camera]').onclick();panel.querySelector('[data-action=stop]').onclick();resolve({getTracks:()=>[{stop(){stops++;}}]});await opening;assert.equal(stops,1);assert.equal(api.enabled,false);const pending=panel.querySelector('[data-action=camera]').onclick();layout='mobile';listeners.get('resize')();resolve({getTracks:()=>[{stop(){stops++;}}]});await pending;assert.equal(stops,2);assert.equal(plays,0);api.dispose();}finally{for(const [name,descriptor]of Object.entries(original))if(descriptor)Object.defineProperty(globalThis,name,descriptor);else delete globalThis[name];}
});

test('brief foot tracking gaps preserve a hold without an extra press',()=>{const contacts=floor.createFootContacts(),map=p=>p,feet=[{id:0,x:.2,y:.75},{id:1,x:.8,y:.75}];contacts.calibrate(feet,map);contacts.update(feet.map(p=>({...p,y:.5})),map);contacts.update(feet,map);assert.deepEqual(contacts.update([],map,0).lanes,[0,3]);assert.deepEqual(contacts.update(feet,map,60).lanes,[0,3]);contacts.invalidate();assert.deepEqual(contacts.update(feet,map,100).lanes,[]);});
test('lifting and landing a foot emits a fresh judged input for the same tile',()=>{const contacts=floor.createFootContacts(),map=p=>p,feet=[{id:0,x:.2,y:.75},{id:1,x:.8,y:.75}],events=[],steps=floor.createSteps(lane=>events.push('d'+lane),lane=>events.push('u'+lane));contacts.calibrate(feet,map);const update=(points,time)=>{const state=contacts.update(points,map,time);steps.update(state.lanes,time,state.lifted);};update(feet,0);update(feet,60);update([{...feet[0],y:.5},feet[1]],100);update(feet,150);update(feet,210);update([{...feet[0],y:.5},feet[1]],250);update(feet,300);update(feet,360);assert.deepEqual(events,['d0','u0','d0']);});
test('world leg height distinguishes walking forward on a tile from lifting the foot',()=>{const contacts=floor.createFootContacts(),map=p=>p,feet=[{id:0,x:.2,y:.75,leg:[0,.8,0],down:[0,1,0]},{id:1,x:.8,y:.75,leg:[0,.8,0],down:[0,1,0]}];contacts.calibrate(feet,map);assert.deepEqual(contacts.update([{...feet[0],y:.5},feet[1]],map).lanes,[]);assert.deepEqual(contacts.update([{...feet[0],y:.3,leg:[0,.55,0]},feet[1]],map).lifted,[0]);assert.deepEqual(contacts.update([{...feet[0],y:.45},feet[1]],map).lanes,[0]);});

test('only a new stamp on the matching arriving note scores, never a parked foot',()=>{
 const game=require('../../computer-apps.js'),contacts=floor.createFootContacts(),feet=[{id:0,x:.2,y:.75},{id:1,x:.8,y:.75}],map=p=>p;
 const notes=[{time:1,lane:0},{time:2,lane:0},{time:3,lane:1},{time:4,lane:0}];let now=0,score=0,presses=0;
 const steps=floor.createSteps(lane=>{presses++;const n=game.findPlayableDanceNote(notes,lane,now/1000,'easy');if(n){n.done=true;score+=2;}},()=>{});
 contacts.calibrate(feet,map);
 const frame=(points,t)=>{now=t;const c=contacts.update(points,map,t);steps.update(c.lanes,t,c.lifted);};
 for(let t=0;t<900;t+=50)frame(feet,t);
 assert.equal(presses,0);assert.equal(score,0);
 frame([{...feet[0],y:.5},feet[1]],900);frame(feet,950);frame(feet,1000);assert.equal(score,2);
 for(let t=1050;t<=2200;t+=50)frame(feet,t);assert.equal(score,2);assert.equal(notes[1].done,undefined);
 frame([{...feet[0],y:.5},feet[1]],2850);frame(feet,2950);frame(feet,3000);assert.equal(score,2);assert.equal(notes[2].done,undefined);
 frame([{...feet[0],y:.5},feet[1]],3850);frame(feet,3950);frame(feet,4000);assert.equal(score,4);
 contacts.invalidate();steps.clear();for(let t=4050;t<=4500;t+=50)frame(feet,t);assert.equal(presses,3);
});
