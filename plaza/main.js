import {materials} from './materials.js';
import {world} from './world.js';
import {driving} from './driving.js';
import {garage} from './garage.js';
let garageUI,driver,maps,game,duel=false,hp=100,attack='',swing=0;
import * as T from 'three';
import R from '@dimforge/rapier3d-compat';
import {city} from './city.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import model from './person.glb';
import {menu} from './menu.js';
import {life} from './life.js';
let human,updateCity,pitch=0,survival,nickname='',room='river',joined=false,online=false,combatHP=100,lastHit=0;
const $=id=>document.getElementById(id),chat=$('chat'),log=$('log'),keys=new Set();
let intro,worldSettings;
import {dress,wardrobe} from './fashion.js';
async function begin(chosen,name){
 room=chosen.id;nickname=name;worldSettings=room.startsWith('w_')?chosen:undefined;const homeID=localStorage.simHomeID ||= Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join('');
 await game.start(chosen,name,worldSettings?'shared':homeID);
 survival=life(T,scene,person,game,hint,chosen,name);wardrobe(game,me,survival);garageUI=await garage(room,name,game,driver,survival,hint,me);joined=true;sync();setInterval(sync,180)
}
$('exit').onclick=()=>{driver?.backup();survival?.save();location.reload()};
$('mute').onclick=()=>{chat.hidden=log.hidden=!log.hidden;$('mute').textContent=log.hidden?'显示聊天':'隐藏聊天';chat.blur()};
const scene=new T.Scene(),camera=new T.PerspectiveCamera(64,1,.08,3200);
const renderer=new T.WebGLRenderer({antialias:true});
document.body.append(renderer.domElement);
function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio,Number($('quality').value)));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
resize();window.onresize=resize;
const sky=document.createElement('canvas');sky.width=2;sky.height=512;const skyCtx=sky.getContext('2d'),gradient=skyCtx.createLinearGradient(0,0,0,512);
 gradient.addColorStop(0,'#498ac8');gradient.addColorStop(.62,'#c9d8e2');gradient.addColorStop(1,'#ebdfcd');skyCtx.fillStyle=gradient;skyCtx.fillRect(0,0,2,512);scene.background=new T.CanvasTexture(sky);scene.background.colorSpace=T.SRGBColorSpace;scene.fog=new T.FogExp2(0xc9d8e2,.0066);
scene.add(new T.HemisphereLight(0xfffaff,0xffdfbf,1.65));
const sun=new T.DirectionalLight(0xffebc4,2.45);sun.position.set(10,18,8);scene.add(sun);
renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-26,right:26,bottom:-26,top:26,far:220});sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.035;
let physics,body;
function block(x,z,w,d,h){physics.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,h/2,z))}
const npcs=[],others=new Map();let me;
function person(color,name,npc=false){
 const g=human.clone();scene.add(g);
 g.traverse(m=>{if(!m.isMesh)return;m.receiveShadow=true;
 const tint=mat=>{const a=mat.clone();a.map=maps[({Skin:'skin',Hair:'leather',Leather:'leather',Buckle:'metal',Sole:'leather',Eye:'glass',Lip:'skin'})[mat.name]||'fabric'];if(mat.name==='Shirt')a.color.set(color);return a};
 m.material=Array.isArray(m.material)?m.material.map(tint):tint(m.material)});
 g.limbs=['LegL','ArmL','LegR','ArmR'].map(n=>g.getObjectByName(n));
 const shadow=new T.Mesh(new T.CircleGeometry(.33,16),new T.MeshBasicMaterial({color:0x25221d,transparent:true,opacity:.34}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.046;g.add(shadow);
 if(name){g.tag=document.createElement('span');g.tag.textContent=name;if(!npc)g.tag.style.background='#0964ad';$('labels').append(g.tag)}
 return g
}
function pose(g,t,speed){
 const walk=Math.abs(speed),stride=t*(walk>.6?12:8),s=Math.sin(stride);
 g.limbs.forEach((joint,i)=>{
 const arm=i%2===1,sign=i===0||i===3?1:-1;
 joint.rotation.x=s*speed*sign*(arm?.85:1);joint.rotation.z=arm?(i===1?-.08:.08):0;
 if(!arm&&joint.userData.bend)joint.userData.bend(Math.max(0,-Math.cos(stride)*sign)*walk*.95)
 });
 const torso=g.getObjectByName('Body');
 if(torso){torso.rotation.y=Math.sin(stride)*walk*.17;torso.position.y=.045*walk*Math.abs(Math.cos(stride))}
 if(!g.tag)return;
 const v=g.position.clone();v.y+=2.12;v.project(camera);
 g.tag.hidden=!g.visible||v.z>1||v.z< -1||g.position.distanceTo(camera.position)>17;
 g.tag.style.left=(v.x+1)*50+'%';g.tag.style.top=(1-v.y)*50+'%';
}
const token=(performance.getEntriesByType('navigation')[0]?.type==='reload'&&sessionStorage.plazaToken)||Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
sessionStorage.plazaToken=token;
window.addEventListener('pagehide',()=>{driver?.backup();survival?.save();if(joined)navigator.sendBeacon('/plaza-api/sync?room='+room,new Blob([JSON.stringify({token,x:0,y:0,z:0,yaw:0,leave:true})],{type:'application/json'}))});
let nextRetry=0;
let busy=false,pending='',lastSend=0,lastLog='',yaw=Math.PI,angle=.22;
function note(s){$('info').textContent=s}
let hintUntil=0;
function hint(s){note(s);hintUntil=Date.now()+3000}
async function sync(){
 if(busy||!joined||(!online&&Date.now()<nextRetry))return;
 nextRetry=Date.now()+4000;busy=true;
 const message=pending,target=attack,zone=game.zone();pending=attack='';
 try{
 const {x,z}=driver.role?driver.state:me.position,y=me.position.y,sent=driver.request;
 const resp=await fetch('/plaza-api/sync?room='+room,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,nickname,garage:garageUI.record,garageKey:garageUI.secret,vehicle:driver.vehicle,seat:sent,speed:driver.speed,heading:driver.angle,look:survival.look,world:worldSettings,x,y,z,yaw,message,zone,duel,attack:target}),signal:AbortSignal.timeout(4000)});
 if(resp.status===503){hint('房间已满，请退出换房');return}if(!resp.ok)throw Error();
 const data=await resp.json();if(zone!==game.zone())return;online=true;driver.receive(data,me.position,body,sent);
 const self=data.players.find(p=>p.id===data.id);combatHP=self?.hp??100;
 $('duel').textContent=duel?(hp?'切磋中 · '+hp+' HP':'倒地 · 等待恢复'):'开启切磋';
 if(Date.now()>hintUntil)note(data.name+' · '+data.players.length+' 人在线');
 for(const [id,g] of others)if(!data.players.some(p=>p.id===id)){scene.remove(g);g.tag.remove();others.delete(id)}
 for(const p of data.players)if(p.id!==data.id){
 if(!others.has(p.id)){const g=person(0x278bd4,p.name);g.position.copy(p);others.set(p.id,g)}
 const peer=others.get(p.id);dress(peer,p.look);peer.target=p;
 peer.visible=!p.driving;
 peer.tag.textContent=p.name+(p.duel?' · '+p.hp+' HP':'');peer.tag.style.background=p.duel?'#ab4b31':'#0964ad';
 }
 const key=data.messages.map(m=>m.id).join();
 if(lastLog!==key){lastLog=key;log.replaceChildren(...data.messages.map(m=>{const div=document.createElement('div');div.textContent=m.name+'　'+m.text;return div}));log.scrollTop=log.scrollHeight}
 }catch{online=false;for(const g of others.values()){scene.remove(g);g.tag.remove()}others.clear();note(message?'发送失败':'单人探索 · 正在重连');log.replaceChildren();lastLog=''}
 finally{busy=false}
}
$('duel').onclick=()=>{duel=!duel;attack='';$('duel').classList.toggle('active',duel);hint(duel?'双方都开启后，靠近按 J 切磋':'已退出切磋');sync();$('duel').blur()};
chat.onfocus=()=>keys.clear();
window.onkeydown=e=>{
 if(!joined||e.isComposing)return;
 if($('inventory').open&&e.code==='KeyI')return $('inventory').close();
 if(document.querySelector('dialog[open]'))return;
 if(document.activeElement===chat){
 if(e.key==='Escape'){chat.value='';chat.blur()}
 if(e.key==='Enter'){
 if(chat.value.trim()){
 if(!online)return hint('离线时无法发送');
 if(Date.now()-lastSend<1200||pending)return hint('请稍后再发送');
 lastSend=Date.now();pending=chat.value.trim();chat.value='';sync()
 }chat.blur()
 }return}
 if(e.code==='Enter'&&!chat.hidden){e.preventDefault();chat.focus();return}
 if(!hp||game.opening)return;
 if(e.code==='KeyP'&&!e.repeat){hint('请驾驶进入大仟里地下停车场入口坡道');return}
 if(e.code==='KeyV'){if(!e.repeat){keys.clear();driver.toggle(me.position);sync();pitch=0}return}
 if(driver.active&&['KeyJ','KeyG','KeyF','KeyE','Space','KeyM'].includes(e.code)){e.preventDefault();if(e.code==='Space')keys.add(e.code);return}
 if(e.code==='KeyB'&&game.store&&!$('stock').hidden)return $('stock').click();
 if(e.code==='KeyM')return $('travel').click();if(e.code==='KeyH')return intro();
 if(e.repeat&&['KeyF','KeyG','KeyJ','Digit1','Digit2','KeyI'].includes(e.code))return;
 if(e.code==='KeyI')return $('bag').click();
 if(e.code==='Digit1')return $('eat').click();if(e.code==='Digit2')return $('drink').click();
 if(e.code==='KeyG')return survival.take(me);
 if(e.code==='KeyF'){keys.clear();game.enter(me.position);if(game.opening){yaw=game.facing;angle=yaw-Math.PI;pitch=0}return}
 if(e.code==='KeyJ'){
 if(performance.now()-lastHit<390)return;
 lastHit=performance.now();swing=lastHit+320;
 if(survival.hit(me))return;
 if(!duel)return hint('靠近店主攻击，或双方开启切磋');
 const peer=[...others.values()].filter(g=>g.target.duel&&g.target.hp>0&&g.position.distanceTo(me.position)<=3).sort((a,b)=>a.position.distanceTo(me.position)-b.position.distanceTo(me.position))[0];
 if(!peer)return hint('三米内没有开启切磋的玩家');
 attack=peer.target.id;yaw=Math.atan2(peer.position.x-me.position.x,peer.position.z-me.position.z);sync();return
 }
 if(e.code==='KeyE'){
 if(garageUI.dealer())return garageUI.open();
 if(game.inside)return hint(game.interact(me.position)||'请走近开关、电脑或其他设备');
 const n=npcs.find(n=>n.visible&&n.position.distanceTo(me.position)<3);
 return hint(n?n.tag.textContent+'：'+n.line:'走近居民再按 E')
 }
 if(e.code==='Space'){e.preventDefault();if(!e.repeat&&me.position.y<.05&&Math.abs(body.linvel().y)<.2)body.setLinvel({x:0,y:5.4,z:0},true)}
 keys.add(e.code)
};
window.onkeyup=e=>keys.delete(e.code);window.onblur=()=>keys.clear();
renderer.domElement.onpointermove=e=>{if(e.buttons&&joined){angle-=e.movementX*Number($('sense').value)/1000;pitch=T.MathUtils.clamp(pitch-e.movementY*.005,-.8,1.1)}};
let last=performance.now(),acc=0;
function tick(now){
 const dt=Math.min(.1,(now-last)/1000);last=now;
 const t=Date.now()/1000;
 const held=(a,b)=>Number(keys.has(a)||keys.has(b));
 const side=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),forward=held('KeyW','ArrowUp')-held('KeyS','ArrowDown');
 const paused=!joined||game.opening||game.elevatorRide||!!document.querySelector('dialog[open]');
 if(paused)keys.clear();
 const speed=!hp||paused?0:(held('ShiftLeft','ShiftRight')?6:3.4)/Math.max(1,Math.hypot(side,forward));
 const x=(side*Math.cos(angle)-forward*Math.sin(angle))*speed,z=(-forward*Math.cos(angle)-side*Math.sin(angle))*speed;
 if(x||z)yaw=Math.atan2(x,z);
 acc+=dt;
 if(game.elevatorRide){acc=0
 }else if(driver.active){
  while(acc>=1/60){driver.step(me.position,forward,side,paused||!hp||keys.has('Space'));acc-=1/60}
  if(!driver.active)angle=driver.angle;
  angle+=Math.atan2(Math.sin(driver.angle-angle),Math.cos(driver.angle-angle))*(1-Math.exp(-7*dt));yaw=driver.angle+Math.PI
 }else if(game.opening){acc=0}else if(game.real||game.inside){
 while(acc>=1/60){
 const nx=me.position.x+x/60,nz=me.position.z+z/60;
 if(!driver.touches(nx,me.position.z)&&!game.blocked(nx,me.position.z)&&!game.vehicle(nx,me.position.z))me.position.x=nx;
 if(!driver.touches(me.position.x,nz)&&!game.blocked(me.position.x,nz)&&!game.vehicle(me.position.x,nz))me.position.z=nz;
 if(game.mall){game.mall.step(me.position);acc-=1/60;continue}
 const vy=body.linvel().y-10/60;me.position.y=Math.max(0,me.position.y+vy/60);body.setLinvel({x:0,y:me.position.y?vy:0,z:0},true);acc-=1/60
 }
 }else{
 while(acc>=1/60){const p=body.translation(),stop=driver.touches(p.x+x/60,p.z+z/60)||game.vehicle(p.x+x/60,p.z+z/60);body.setLinvel({x:stop?0:x,y:body.linvel().y,z:stop?0:z},true);physics.step();acc-=1/60}
 me.position.copy(body.translation());me.position.y=Math.max(0,me.position.y-.89)
 }
 me.rotation.y=yaw;
 me.visible=joined&&(!driver.active||driver.boarding>.24);me.position.auto=driver.footprint();
 const viewAngle=angle+(driver.boarding?(driver.role==='passenger'?1:-1)*.8*Math.sin(driver.boarding*Math.PI):0);
 const dir=new T.Vector3(Math.sin(viewAngle),0,Math.cos(viewAngle));
 let distance=driver.active?7.2:game.inside?3.0:game.label.includes('王府井书店')?8.6:4.4;
 if(game.real||game.inside){
 for(let step=.2;step<distance;step+=.16){
 const cx=me.position.x+dir.x*step,cz=me.position.z+dir.z*step;
 if(game.zone()==='parking'?game.blocked(cx,cz):game.mall?Math.abs(cx)>17.65||Math.abs(cz)>16.68:game.compound.stage?game.blocked(cx,cz):game.inside?Math.abs(cx)>6.78||Math.abs(cz)>7.72:game.blocked(cx,cz)){distance=Math.max(.15,step-.15);break}
 }
 }else{
 const ray=new R.Ray({x:me.position.x,y:me.position.y+1.6,z:me.position.z},dir);
 const hit=physics.castRay(ray,distance,true,undefined,undefined,undefined,body);
 if(hit)distance=Math.max(.16,hit.timeOfImpact-.2)
 }
 camera.position.copy(me.position).addScaledVector(dir,distance);camera.position.y+=driver.active?3.65:game.inside?2.12:2.38;
 camera.rotation.order='YXZ';camera.rotation.set(pitch-Math.atan2(driver.active?2.55:1.02,distance),viewAngle,0);
 if(!joined){
 camera.position.set(3.4,7.4,22);camera.lookAt(0,5,-48)
 }
 camera.updateMatrixWorld();
 game.update(camera,t%86400,me.position,angle);
 const carTip=driver.draw(me.position,dt);if(carTip)$('tip').textContent=carTip;
 if(garageUI?.dealer()&&!driver.active)$('tip').textContent='E 进入 4S 店 · 选购或换车';
 if(game.zone()==='parking'&&driver.active)$('tip').textContent='大仟里 B2 · 空格刹停 · V 下车';
 for(const id of ['travel','goHome','nearest','streetBtn'])$(id).disabled=driver.active||(id==='travel'&&(!!game.compound.stage||game.atHome))||(id==='goHome'&&!!game.compound.stage);
 pose(me,t,Math.hypot(x,z)>.1?(speed>=5?.78:.46):0);
 if(now<swing)me.limbs[3].rotation.x=-1.55*Math.sin((swing-now)/320*Math.PI);
 if(game.opening){pose(me,t,.34);me.limbs[3].rotation.x=-1.46;me.limbs[1].rotation.x=-.52}
 if(survival?.action)me.limbs[3].rotation.x=-2.1;
 if(survival){survival.update(paused?0:dt,t,me,combatHP,!!(x||z)&&speed>=5);hp=survival.hp}
 me.rotation.z=hp?0:1.35;
 const crowd=game.crowd;npcs.forEach((g,i)=>{
 g.visible=i<crowd;g.tag.hidden=!g.visible;if(!g.visible)return;
 if(game.real){game.walk(g,i,t,me.position.x,me.position.z);if(g.visible)pose(g,t+i,.35);return}
 const axis=i%2,side=(i%4<2?1:-1),road=Math.round((axis?me.position.x:me.position.z)/80)*80;
 const base=Math.floor((axis?me.position.z:me.position.x)/80)*80;
 const a=(t*.036+i*2.44),along=base+40+Math.sin(a)*32;
 const across=(road===400&&axis?400+side*18:road+side*(i<4?10.6:7.35));
 g.position.set(axis?across:along,.036,axis?along:across);
 g.rotation.y=(axis?0:Math.PI/2)+(Math.cos(a)<0?Math.PI:0);pose(g,t+i,.35)
 });
 for(const g of others.values()){const p=g.target;const moving=g.position.distanceTo(p)>.08;g.position.lerp(p,1-Math.exp(-dt*15));g.rotation.y=p.yaw;g.rotation.z=p.hp===0?1.35:0;pose(g,t,moving?.48:0)}
 window.plaza={garage:garageUI?.record,seat:driver.role,mallDistance:game.mallDistance(me.position),car:driver.state,boarding:driver.boarding,driving:driver.active,carSpeed:driver.speed,thirdPerson:true,riding:game.mall?.riding,level:game.level,store:game.store?.name,stage:game.compound.stage,floor:game.compound.floor,address:game.address,anchored:game.anchored,peerLooks:[...others.values()].map(g=>g.userData.look),look:survival?.look,nickname,money:survival?.money,loot:survival?.loot,bag:survival?.bag,opening:game.opening,zone:game.zone(),inside:game.inside,nearby:game.nearby,location:game.label,hp,duel,atHome:game.atHome,npcs:crowd,others:others.size,x:me.position.x,z:me.position.z,y:me.position.y,room,joined};
 renderer.render(scene,camera);requestAnimationFrame(tick)
}
async function init(){
 await R.init();physics=new R.World({x:0,y:-10,z:0});
 physics.createCollider(R.ColliderDesc.cuboid(810,.1,810).setTranslation(0,-.1,0));
 maps=await materials(T);human=(await new GLTFLoader().loadAsync(model)).scene;
 const outdoor=new T.Group();scene.add(outdoor);updateCity=await city(outdoor,block,sun,renderer,maps);
 scene.add(sun.target);
 function teleport(x,z,a,first){
 keys.clear();body.setTranslation({x,y:.9,z},true);body.setLinvel({x:0,y:0,z:0},true);me.position.set(x,0,z);angle=a;yaw=a+Math.PI;pitch=game?.compound.stage ? .15 : game&&!game.inside&&game.label.includes('王府井书店')?.21:game&&!game.inside&&/大仟里|壹方城|壹方天地|益田假日广场/.test(game.label)?.17:0;attack='';
 for(const g of others.values()){scene.remove(g);g.tag.remove()}others.clear();
 }
 game=await world(scene,outdoor,maps,updateCity,hint,teleport,sun,renderer,human);
 driver=await driving(scene,game,hint,human);
 intro=menu({resize,begin,clear:()=>keys.clear()});
 $('travel').onclick=()=>{if(game.opening)return;keys.clear();$('map').showModal()};
 body=physics.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(10+(Math.random()-.5)*1.6,.9,8).lockRotations());
 physics.createCollider(R.ColliderDesc.capsule(.55,.34).setFriction(0),body);
 me=person(0xf05a36);bendKnees(me);me.position.set(0,0,8);
 ['小禾','阿南','桃子','林叔','小雨','安安','木木','乐乐','大鹏','果果','若溪','晨晨','秋月','小文','小墨','飞飞','晓东','琪琪','嘉明','萌萌','小飞','一帆'].forEach((name,i)=>{
 const g=person([0xe9aa2f,0x308c84,0xd45e79,0x8062ae][i%4],name+' · 居民',true);
 g.line=['欢迎来商业街！','按住 Shift 可以跑起来。','一起去看看花吧！','今天阳光真好。','去过滨江大桥吗？','试试空格跳起来！','你也喜欢散步吗？','拖动鼠标看看四周吧。'][i%8];npcs.push(g)});
 tick(performance.now());$('start').disabled=false;$('load').textContent='六个地区　·　第三人称　·　多人在线'
}
init().catch(e=>{$('load').textContent='加载失败，请刷新或检查浏览器的硬件加速。';console.error(e)});

function bendKnees(g){
 for(const joint of [g.limbs[0],g.limbs[2]]){
 const parts=[];
 joint.traverse(m=>{if(m.isMesh){m.geometry=m.geometry.clone();const a=m.geometry.attributes.position;parts.push([a,a.array.slice()])}});
 joint.userData.bend=angle=>{
 for(const [a,base] of parts){
 for(let i=0;i<a.count;i++){
 const y=base[i*3+1]+.4,z=base[i*3+2];if(y>.055)continue;
 const k=angle*T.MathUtils.smoothstep(-y,-.055,.06);
 a.setY(i,y*Math.cos(k)-z*Math.sin(k)-.4);a.setZ(i,y*Math.sin(k)+z*Math.cos(k))
 }
 a.needsUpdate=true
 }
 }
 }
}
