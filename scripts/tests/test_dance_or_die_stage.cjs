const assert=require('node:assert/strict'),fs=require('node:fs');
const api=require('../../dance-or-die-stage.js');
const vm=require('node:vm');
const m=JSON.parse(fs.readFileSync('assets/dance-video/original-dance-or-die/metadata.json','utf8'));
assert.equal(api.sceneAt(0,m).phase,'white-black-silhouettes');
assert.equal(api.sceneAt(12.2,m).phase,'black-white-silhouettes');
assert.equal(api.sceneAt(53.43,m).phase,'source-stage');
assert.equal(api.sceneAt(53.43,m).actors.dad.visible,true);
assert.equal(api.sceneAt(66.8,m).actors.player.visible,false);
assert.equal(api.sceneAt(73.1,m).actors.player.character,'dance-original-red');
assert.equal(api.sceneAt(80,m).actors.dad.visible,false);
assert.equal(api.sceneAt(80,m).actors.player.character,'dance-original-wendabn');
assert.equal(api.sceneAt(80,m).actors.player.x,900);
assert.equal(api.sceneAt(82,m).actors.player.x,350);
assert.equal(api.sceneAt(67,m).extras.length,4);
assert.equal(api.sceneAt(74,m).extras.length,2);
assert.equal(api.sceneAt(80,m).extras.length,0);
assert.equal(api.sceneAt(107,m).endingBlack,true);
assert.equal(api.sceneAt(107,m).actors.player.visible,true,'ending black is a background, not an invented actor disappearance');
const conf=m.characters['dance-original-wenda'];
assert.equal(api.frameAt(conf,'singDOWN',1,0).frame,conf.animations.singDOWN.frames.at(-1));
assert.equal(api.frameAt(conf,'singDOWN',.1,1).index,0,'source holdFix resets after frame one');
assert.equal(api.actorFlip(conf.flip,true),false);
assert.equal(m.track.notes.length,525);
for(const c of Object.values(m.characters))for(const a of Object.values(c.animations))assert.equal(a.frames.length,a.sourceFrameCount);
const particles=api.makeParticles(123);assert.equal(particles.filter(p=>p.front).length,50);assert.equal(particles.filter(p=>!p.front).length,120);
assert.ok(particles.every(p=>p.x>=-1500&&p.x<=3500&&p.y>=-1000&&p.y<=2000));
async function mountedScene(){
 let draws=0,revoked=0;const classList={add(){},remove(){},toggle(){}};
 const context={save(){},restore(){},setTransform(){},clearRect(){},translate(){},scale(){},rotate(){},fillRect(...args){assert.ok(args.every(Number.isFinite));},drawImage(im,...args){assert.ok(im);assert.ok(args.every(Number.isFinite));draws++;}};
 const makeCanvas=()=>({width:300,height:150,setAttribute(){},getContext:()=>context,remove(){}});
 const figures={player:{dataset:{pose:'1',poseStart:'0',sourceAnimation:'singDOWN'}},dad:{dataset:{pose:'2',poseStart:'0',sourceAnimation:'singUP'}}};
 const host={dataset:{},classList,querySelector:s=>s==='.dance-player'?figures.player:figures.dad};
 const stage={clientWidth:1280,clientHeight:720,classList,append(){}};
 class FakeImage{set src(value){this.naturalWidth=4096;this.naturalHeight=4096;queueMicrotask(()=>this.onload?.());}}
 const window={DanceVideoData:{originalDanceOrDie:m},Image:FakeImage,URL:{createObjectURL:()=> 'blob:source',revokeObjectURL(){revoked++;}},fetch:async()=>({ok:true,blob:async()=>new Blob(['source'])}),console};
 const scope={window,document:{createElement:makeCanvas},Image:FakeImage,queueMicrotask,console};vm.createContext(scope);vm.runInContext(fs.readFileSync('dance-or-die-stage.js','utf8'),scope);
 const mounted=window.DanceOrDieStage.mount({host,stage});mounted.sync({originalDanceOrDie:true},0);await new Promise(resolve=>setImmediate(resolve));
 assert.equal(revoked,1,'opening decodes only the visible Wenda sheet, not all later source variants/effects');
 for(const time of [0,12.2,14,27.3,34,42,53.43,67,74,80,82,85.9,86.3,88.5,90,92,94,107]){figures.player.dataset.poseStart=String(time-.1);figures.dad.dataset.poseStart=String(time-.2);mounted.sync({originalDanceOrDie:true},time);await new Promise(resolve=>setImmediate(resolve));mounted.sync({originalDanceOrDie:true},time);}
 mounted.dispose();assert.ok(draws>100);assert.ok(revoked>10,'decoded cached/network image blob URLs are released');
 const cached={ok:true};assert.equal(await api.loadImageResponse('source.png',{fetch:async()=>{throw Error('offline');},caches:{match:async()=>cached}}),cached);
}
mountedScene().then(()=>console.log('Dance or Die source scene, phases, cast, frames and mounted rendering passed')).catch(error=>{console.error(error);process.exitCode=1;});
