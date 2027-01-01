if(new URLSearchParams(location.search).has('embedded'))document.body.classList.add('embedded');
import * as THREE from '/rhythm-world/vendor/three.module.min.js';
const $=id=>document.getElementById(id), world=$('world'), msg=$('message');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x75d7ff);scene.fog=new THREE.FogExp2(0x75d7ff,.014);
const camera=new THREE.PerspectiveCamera(48,1,.1,150);
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});}catch{msg.textContent='此浏览器无法启用 WebGL，请返回 2D 游戏。';$('play').disabled=true;throw Error('WebGL unavailable');}
renderer.setPixelRatio(Math.min(devicePixelRatio,2));world.append(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xd8f4ff,0xffe5bd,2.1));
const sun=new THREE.DirectionalLight(0xfff1d7,2.4);sun.position.set(4,10,5);scene.add(sun);
const rim=new THREE.DirectionalLight(0xa1baff,1.2);rim.position.set(-5,4,-6);scene.add(rim);
const matCache=new Map();
function material(c){if(!matCache.has(c))matCache.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.75}));return matCache.get(c);}
function mesh(geo,c,parent=scene){const m=new THREE.Mesh(geo,material(c));parent.add(m);return m;}
function pos(o,x,y,z){o.position.set(x,y,z);return o;}
const sphere=new THREE.SphereGeometry(1,32,24), box=new THREE.BoxGeometry(1,1,1);
function ball(p,c,x,y,z,a,b=a,d=a){let m=mesh(sphere,c,p);m.scale.set(a,b,d);return pos(m,x,y,z);}
function cube(p,c,x,y,z,a,b,d){let m=mesh(box,c,p);m.scale.set(a,b,d);return pos(m,x,y,z);}
const ground=mesh(new THREE.PlaneGeometry(160,160),0x50c94d);ground.rotation.x=-Math.PI/2;ground.position.y=-.12;
for(const [x,z,r] of [[-20,-19,13],[2,-27,16],[23,-17,15],[-34,5,15],[35,7,15]]){
 ball(scene,0x39b844,x,-3,z,r,5,r*.7);
}
for(let i=0;i<12;i++){let a=i*Math.PI/6,x=Math.cos(a)*23,z=Math.sin(a)*23;
 if(i%3===0){let trunk=mesh(new THREE.CylinderGeometry(.25,.4,3,12),0x986139);pos(trunk,x,1.4,z);ball(scene,0x20a946,x,3.6,z,2,2.1,2);}
 else ball(scene,0xffffff,x,7+(i%3),z,3.6,.65,1.5);
}
const platform=mesh(new THREE.CylinderGeometry(7.1,7.4,.32,64),0x7259a4);pos(platform,0,.02,-.8);
const top=mesh(new THREE.CylinderGeometry(7,7,.07,64),0xb79be0);pos(top,0,.21,-.8);
cube(scene,0x352d50,0,.27,-1,4.2,.09,12);
const colors=[0xdf72eb,0x48dce8,0x7de95c,0xf46b70];
for(let i=0;i<4;i++){let x=(i-1.5)*.93;cube(scene,colors[i],x,.33,-1,.025,.025,11.8);}
const shape=new THREE.Shape();shape.moveTo(-.16,-.4);shape.lineTo(.16,-.4);shape.lineTo(.16,.02);shape.lineTo(.39,.02);shape.lineTo(0,.43);shape.lineTo(-.39,.02);shape.lineTo(-.16,.02);shape.closePath();
const arrowGeo=new THREE.ExtrudeGeometry(shape,{depth:.085,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:2,steps:1});
const angles=[Math.PI/2,Math.PI,0,-Math.PI/2];
function arrow(i){let group=new THREE.Group();scene.add(group);let m=mesh(arrowGeo,colors[i],group);m.rotation.x=-Math.PI/2;m.rotation.z=angles[i];return group;}
const receptors=colors.map((c,i)=>{let a=arrow(i);pos(a,(i-1.5)*.93,.42,3.5);return a;});
function performer(kind,color,side){
 let p=new THREE.Group();scene.add(p);
 let body=mesh(new THREE.CylinderGeometry(.31,.53,1.15,24),color,p);pos(body,0,.85,0);
 const head=new THREE.Group();p.add(head);pos(head,0,1.8,0);
 ball(head,color,0,0,0,.72,.68,.62);
 ball(head,color,-.71,-.02,0,.25,.14,.26);ball(head,color,.71,-.02,0,.25,.14,.26);
 for(let x of [-.26,.26]){ball(head,0x191923,x,.02,.52,.25,.29,.14);ball(head,0xffffff,x,.03,.61,.208,.25,.1);ball(head,0x161622,x+side*.035,.015,.69,.112,.17,.065);}
 ball(head,0x282033,0,-.32,.52,.13,.055,.045);
 if(kind==='simon'||kind==='oren'){for(let x of [-.4,.4]){let rod=mesh(new THREE.CylinderGeometry(.035,.035,.47,12),color,head);pos(rod,x,.75,0);ball(head,color,x,.98,0,.15);}}
 if(kind==='oren'){for(let x of [-.69,.69])ball(head,0xffa329,x,0,0,.18,.35,.32);let band=mesh(new THREE.TorusGeometry(.67,.07,12,36,Math.PI),0xffa329,head);pos(band,0,.05,0);}
 if(kind==='raddy'){for(let x of [-.48,0,.48]){let spike=mesh(new THREE.ConeGeometry(.17,.43,12),color,head);pos(spike,x,.65,0);spike.rotation.z=-x*.5;}}
 const shadow=mesh(new THREE.CircleGeometry(.68,32),0x806fa2,p);shadow.rotation.x=-Math.PI/2;shadow.position.y=.27;
 return {p,head,body};
}
const cast={simon:0xf6df18,oren:0xff8216,raddy:0xf12c2c,boyfriend:0x55c7f3,peter:0x89949e,pico:0x66b84c,simoned:0xf1c51b,orened:0xf47419,raddyed:0xe32f35,grayscared:0x85858f,wendakiller:0xe0e0e0};
let actors=[];
function setCast(t){for(const a of actors){scene.remove(a.p);a.p.traverse(o=>{if(o.geometry&&o.geometry!==sphere&&o.geometry!==box&&o.geometry.type!=='CircleGeometry')o.geometry.dispose();});}actors=[];
 for(const [side,x,z,dir] of [['dad',-4,-1,1],['player',4,-1,-1],['gf',-3.4,-3.5,1]]){
  if(!t.cast?.[side])continue;let id=t.cast[side].split(':').pop().split('-')[0],kind=id.replace(/ed$/,'');let a=performer(kind,cast[id]||cast[kind]||0x9b86e8,dir);pos(a.p,x,.25,z);a.p.rotation.y=dir*.42;actors.push({...a,side,baseY:.25,dir});}
}
const pool=Array.from({length:140},()=>{let a=arrow(0),tail=mesh(box,colors[0],a);tail.visible=false;return a;});
// Each pooled arrow keeps geometry shared and uses its lane material.
function laneColor(o,i){o.children[0].material=material(colors[i]);o.children[0].rotation.z=angles[i];}
const holds=new Map();
let tracks=[],track=null,ctx=null,sources=[],buffers=null,started=0,pausedAt=0,playing=false,loading=false,score=0,combo=0,miss=0,notes=[],cursor=0,actorHits={player:-10,dad:-10},flash=[-10,-10,-10,-10];
const keys=['ArrowLeft','ArrowDown','ArrowUp','ArrowRight'],alt=['KeyD','KeyF','KeyJ','KeyK'];
function reset(){holds.clear();stopSources();playing=false;pausedAt=0;score=combo=miss=0;cursor=0;actorHits={player:-10,dad:-10};notes=(track?.notes||[]).map(n=>({t:n[0],lane:n[1],side:n[2],hold:n[3],done:false})).sort((a,b)=>a.t-b.t);$('score').textContent='得分 0 · 连击 0';$('play').textContent='开始';}
function stopSources(){for(let s of sources){try{s.stop();}catch{}s.disconnect();}sources=[];}
async function loadSong(){if(buffers)return;ctx??=new AudioContext();await ctx.resume();buffers=await Promise.all(track.stems.map(async f=>{let r=await fetch(f);if(!r.ok)throw Error('音频读取失败');return ctx.decodeAudioData(await r.arrayBuffer());}));}
function current(){return playing?ctx.currentTime-started:pausedAt;}
function startSources(){started=ctx.currentTime+(pausedAt===0?2.8:.12)-pausedAt;sources=buffers.map(b=>{let s=ctx.createBufferSource();s.buffer=b;s.connect(ctx.destination);s.start(Math.max(ctx.currentTime,started+pausedAt),Math.max(0,pausedAt));return s;});playing=true;$('play').textContent='暂停';}
function updateScore(){ $('score').textContent='得分 '+score+' · 连击 '+combo+' · 漏拍 '+miss; }
async function toggle(){if(loading||!track)return;if(playing){pausedAt=Math.max(0,current());playing=false;stopSources();$('play').textContent='继续';msg.textContent='已暂停';return;}
 if(track.horror&&!buffers&&!confirm('此歌曲含恐怖内容，是否进入？'))return;
 loading=true;$('play').disabled=true;msg.textContent='正在加载音轨…';
 try{await loadSong();await ctx.resume();if(pausedAt>=track.duration)reset();startSources();msg.textContent='跟随箭头按方向键';}catch(e){msg.textContent='加载失败，请重试。';}finally{loading=false;$('play').disabled=false;}
}
function hit(lane){if(!playing)return;let t=current(),n=notes.find(n=>!n.done&&n.side===1&&n.lane===lane&&Math.abs(n.t-t)<.23);flash[lane]=t;if(n){n.done=true;score+=100;combo++;if(n.hold>.12)holds.set(lane,t+n.hold);actorHits.player=t;msg.textContent=Math.abs(n.t-t)<.08?'漂亮！':'命中';updateScore();}else{combo=0;msg.textContent='稍早或稍晚';updateScore();}}
$('play').onclick=toggle;$('song').onchange=()=>{if(loading)return;reset();track=tracks[Number($('song').value)];buffers=null;setCast(track);msg.textContent='选择开始，拖动可查看舞台背面';};
document.querySelectorAll('[data-lane]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);hit(Number(b.dataset.lane));});for(let type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,()=>holds.delete(Number(b.dataset.lane)));});
addEventListener('keyup',e=>{let l=keys.indexOf(e.key);if(l<0)l=alt.indexOf(e.code);if(l>=0)holds.delete(l);});addEventListener('blur',()=>holds.clear());
addEventListener('keydown',e=>{let l=keys.indexOf(e.key);if(l<0)l=alt.indexOf(e.code);if(l>=0&&!['SELECT','INPUT','TEXTAREA'].includes(e.target.tagName)){e.preventDefault();if(!e.repeat)hit(l);}});
$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>{});};
let yaw=0,pitch=.43,dist=15;function resetCamera(){yaw=0;pitch=.43;dist=15;}$('reset').onclick=resetCamera;
const pointers=new Map();let pinch=0;
function pointerDistance(){let p=[...pointers.values()];return p.length>1?Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]):0;}
renderer.domElement.addEventListener('pointerdown',e=>{renderer.domElement.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);pinch=pointerDistance();});
renderer.domElement.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;let old=pointers.get(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);if(pointers.size>1){let d=pointerDistance();if(pinch>0&&d>0)dist=Math.max(8,Math.min(38,dist*pinch/d));pinch=d;}else{yaw-=(e.clientX-old[0])*.008;pitch=Math.max(-.12,Math.min(1.38,pitch+(e.clientY-old[1])*.006));}});
for(let event of ['pointerup','pointercancel','lostpointercapture'])renderer.domElement.addEventListener(event,e=>{pointers.delete(e.pointerId);pinch=pointerDistance();});
renderer.domElement.addEventListener('wheel',e=>{e.preventDefault();dist=Math.max(8,Math.min(38,dist*Math.exp(e.deltaY*.001)));},{passive:false});
function resize(){let w=innerWidth,h=innerHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}addEventListener('resize',resize);resize();
function frame(){requestAnimationFrame(frame);let t=current();if(!Number.isFinite(t))t=0;
 if(playing){
  if(t<0)msg.textContent='准备 · '+Math.ceil(-t);else if(msg.textContent.startsWith('准备'))msg.textContent='跟随箭头按方向键';
  for(let [lane,end] of holds)if(t>=end){score+=50;holds.delete(lane);updateScore();}
  while(cursor<notes.length&&notes[cursor].t<t-.24){let n=notes[cursor++];if(n.side===1&&!n.done){miss++;combo=0;updateScore();}n.done=true;}
  for(let j=cursor;j<notes.length&&notes[j].t<=t;j++){let n=notes[j];if(!n.sung&&n.side===0){n.sung=true;actorHits.dad=t;}}
  if(t>=track.duration){playing=false;stopSources();pausedAt=track.duration;$('play').textContent='再玩一次';msg.textContent='演唱结束！';}
 }
 let used=0;for(let j=cursor;j<notes.length&&used<pool.length;j++){let n=notes[j],dt=n.t-t;if(dt>3.1)break;if(n.done||dt<-.24)continue;
 let a=pool[used++];a.visible=true;laneColor(a,n.lane);pos(a,(n.lane-1.5)*.93,n.side===1?.48:.40,3.5-dt*2.65);a.scale.setScalar(n.side===1?1:.74);let tail=a.children[1];tail.visible=n.hold>.08;tail.material=material(colors[n.lane]);if(tail.visible){let len=n.hold*2.65;tail.scale.set(.11,.035,len);tail.position.set(0,-.02,-len/2-.23);}
 }for(;used<pool.length;used++)pool[used].visible=false;
 for(let i=0;i<4;i++)receptors[i].scale.setScalar(t-flash[i]<.15?1.22:1);
 let beat=performance.now()*.004;for(let a of actors){let age=t-(actorHits[a.side]??-10),sing=playing&&age>=0&&age<.28;a.p.position.y=a.baseY+Math.abs(Math.sin(beat*2))*(playing?.045:.02);a.head.rotation.z=sing?a.dir*.18:Math.sin(beat)*.035;a.body.rotation.z=sing?a.dir*-.08:0;}
 let viewDist=dist*Math.max(1,1.12/camera.aspect);camera.position.set(Math.sin(yaw)*Math.cos(pitch)*viewDist,1.15+Math.sin(pitch)*viewDist,Math.cos(yaw)*Math.cos(pitch)*viewDist);camera.lookAt(0,.7,-.5);renderer.render(scene,camera);
}
try{let r=await fetch('/assets/dance-menu/sprunki-3d-tracks.json');if(!r.ok)throw Error();tracks=await r.json();tracks.forEach((t,i)=>{let o=document.createElement('option');o.value=i;o.textContent=t.name+(t.horror?' · 恐怖':'');$('song').append(o);});track=tracks[0];setCast(track);reset();frame();}catch{msg.textContent='曲目读取失败，请刷新重试。';$('play').disabled=true;}
