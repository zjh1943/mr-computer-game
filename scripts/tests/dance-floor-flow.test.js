const test=require('node:test'),assert=require('node:assert/strict'),floor=require('../../dance-floor.js');
test('floor setup belongs to the entered game and cancelling returns to song selection',()=>{
 class Element{constructor(){this.children=[];this.nodes=new Map();this.options=[];this.value='';this.classList={toggle(){}};this.dataset={};this.clientWidth=1040;this.clientHeight=900;this.fills=0;}append(...nodes){this.children.push(...nodes);}querySelector(q){if(!this.nodes.has(q))this.nodes.set(q,new Element());return this.nodes.get(q);}getContext(){return new Proxy({}, {get:(_,key)=>key==='fill'?()=>this.fills++:()=>{},set:()=>true});}setAttribute(){}pause(){}remove(){}}
 const originals={};for(const name of ['document','window','navigator','requestAnimationFrame','cancelAnimationFrame'])originals[name]=Object.getOwnPropertyDescriptor(globalThis,name);
 try{Object.defineProperties(globalThis,{document:{configurable:true,value:{hidden:false,createElement:()=>new Element(),addEventListener(){},removeEventListener(){}}},window:{configurable:true,value:{addEventListener(){},removeEventListener(){}}},navigator:{configurable:true,value:{}},requestAnimationFrame:{configurable:true,value:()=>1},cancelAnimationFrame:{configurable:true,value:()=>{}}});
  let starts=0,cancels=0,hits=0;const host=new Element(),stage=new Element(),api=floor.mount({host,stage,getLayout:()=> 'desktop',getState:()=>({running:false}),hit(){hits++;},release(){},onMode(){},onCancel(){cancels++;}}),entry=host.children[0],panel=host.children[1];
  assert.equal(entry.hidden,true);assert.equal(panel.hidden,true);assert.equal(api.available,true);assert.equal(panel.querySelector('canvas').hidden,true);
  const board=stage.children.find(node=>node.className==='dance-floor-board'),camera=stage.children.find(node=>node.className==='dance-floor-camera-source');
  assert.equal(camera.hidden,true);
  assert.equal(api.enter(()=>starts++),true);assert.equal(panel.hidden,false);assert.equal(api.active,true);assert.equal(board.hidden,false);assert.equal(board.fills,4);assert.equal(panel.querySelector('canvas').hidden,true);assert.equal(starts,0);assert.equal(hits,0);
  panel.querySelector('header button').onclick();assert.equal(panel.hidden,true);assert.equal(api.active,false);assert.equal(cancels,1);assert.equal(board.hidden,true);assert.equal(starts,0);
  api.enter(()=>starts++);api.disable();assert.equal(api.active,false);assert.equal(entry.hidden,true);assert.equal(panel.hidden,true);assert.equal(cancels,1);api.dispose();
 }finally{for(const [name,descriptor]of Object.entries(originals))if(descriptor)Object.defineProperty(globalThis,name,descriptor);else delete globalThis[name];}
});
