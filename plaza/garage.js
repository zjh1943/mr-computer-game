import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import a from './car2.glb';
import b from './car3.glb';
import c from './car4.glb';
import d from './car5.glb';
import e from './car7.glb';
const urls=[null,a,b,c,d,e],pool=new Map();
export const names=['Ferrari 458 Italia','Bugatti Bolide','Dodge Challenger R/T','Ford GT40 Mk II','Lancia 037 Stradale','Tesla Roadster'];
const prices=[0,28,12,19,14,22];
function genericDoors(root){
 if(root.userData.doors)return root.userData.doors;
 const material=new T.MeshStandardMaterial({color:0x8f1822,metalness:.28,roughness:.3});
 const windowMaterial=new T.MeshStandardMaterial({color:0x274553,metalness:.1,roughness:.12,transparent:true,opacity:.72});
 const doors=[-1,1].map(side=>{
  const pivot=new T.Group();
  pivot.position.set(side*.82,.62,.08);
  const panel=new T.Mesh(new T.BoxGeometry(.055,.66,1.28),material);
  panel.position.x=side*.2;
  panel.castShadow=true;
  pivot.add(panel);
  const glass=new T.Mesh(new T.BoxGeometry(.065,.28,.92),windowMaterial);
  glass.position.set(side*.23,.34,.08);
  pivot.add(glass);
  root.add(pivot);
  return pivot
 });
 root.userData.doors=doors;
 return doors
}
export function model(i,original){
 if(!i)return Promise.resolve(original);
 if(!pool.has(i))pool.set(i,(async()=>{
  const g=(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(urls[i])).scene;
  const root=new T.Group();root.add(g);g.rotation.y=Math.PI;
  let bounds=new T.Box3().setFromObject(g,true);
  g.scale.multiplyScalar(4.54/(bounds.max.z-bounds.min.z));bounds=new T.Box3().setFromObject(g,true);
  const mid=bounds.getCenter(new T.Vector3());g.position.set(-mid.x,-bounds.min.y,-mid.z);
  genericDoors(root);
  return root
 })());
 return pool.get(i)
}
const $=id=>document.getElementById(id);
export async function garage(room,name,game,driver,life,hint,me){
 const key='garage.v1.'+room+'.'+name;
 const secret=localStorage[key+'.key']||=Array.from(crypto.getRandomValues(new Uint8Array(24)),v=>v.toString(16).padStart(2,'0')).join('');
 let record=JSON.parse(localStorage[key]||'null'),status='本机备份',chain=Promise.resolve();
 async function api(save){
  const r=await fetch('/plaza-api/garage',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({room,secret,save}),signal:AbortSignal.timeout(9500),keepalive:true});
  if(!r.ok)throw Error('storage');const v=await r.json();status=v.cloud?'云端已保存':'服务器已保存';return v.record
 }
 try{const remote=await api();if(!record||remote.rev>=record.rev)record=remote;else{record.slot=remote.slot;record.id=remote.id;await api(record)}}catch{status='仅本机备份'}
 record??={slot:0,id:secret.slice(0,20),owned:[0],model:0,zone:'yard',x:10,z:4,heading:0,rev:0};
 localStorage[key]=JSON.stringify(record);
 function save(){
  record.rev=Math.max(Date.now(),record.rev+1);const copy={...record};localStorage[key]=JSON.stringify(copy);status='正在保存';
  chain=chain.then(()=>api(copy)).catch(()=>{status='仅本机备份';hint('车库已存到本机，云端暂时不可用')});return chain
 }
 driver.register(record,car=>{
  if(car.owner!==record.id||!['parking','yard','city0','city1','city2','city3','city4','city5'].includes(car.zone))return;
  if(car.zone===record.zone&&Math.hypot(car.x-record.x,car.z-record.z)<.02&&Math.abs(car.heading-record.heading)<.01)return;
  Object.assign(record,{zone:car.zone,x:car.x,z:car.z,heading:car.heading});save()
 });
 let chosen=record.model,renderer,display,cam,item,seq=0;
 const dlg=$('garageDialog');
 function place(){return record.zone==='parking'?'大仟里 · B2 '+bay(record.x,record.z):record.zone==='yard'?'小区停车场 · '+(Math.hypot(record.x-10-record.slot*4.4,record.z-4)<2?'A'+(record.slot+1):'临停区'):'街道 · '+Math.round(record.x)+' / '+Math.round(record.z)}
 function dealer(){return game.compound.stage==='yard'&&Math.hypot(me.position.x+6,me.position.z-11)<3.2}
 async function show(i){
  chosen=i;const n=++seq,owned=record.owned.includes(i),busy=driver.active;
  $('gTitle').textContent=dealer()?'4S 店 · 选购与交车':'我的车库 · A'+(record.slot+1);
  $('gStatus').textContent=place()+'　|　'+status+'　|　'+life.money+' 金币';
  $('gModel').textContent=names[i];$('gList').replaceChildren(...names.map((s,j)=>{
   const b=document.createElement('button');b.textContent=s+'　'+(record.model===j?'使用中':record.owned.includes(j)?'已拥有':prices[j]+' 金币');b.className=j===i?'selected':'';b.onclick=()=>show(j);return b
  }));
  const buy=$('gBuy'),home=record.zone==='yard'&&Math.hypot(record.x-10-record.slot*4.4,record.z-4)<1.9;
  buy.textContent=record.model===i?'当前车辆':!dealer()?'到小区单元门左侧 4S 店办理':!home?'请先把车开回自己的车位':owned?'换成这辆车':life.money<prices[i]?'金币不足':'购买并交车 · '+prices[i]+' 金币';
  buy.disabled=busy||!home||!dealer()||i===record.model||!owned&&life.money<prices[i];
  $('gFind').disabled=busy;
  buy.onclick=()=>{if(buy.disabled||!dealer()||driver.active)return;
   if(!owned){if(!life.spend(prices[i]))return;record.owned.push(i)}
   record.model=i;driver.choose(i);save().then(()=>show(i));show(i)
  };
  if(!renderer){
   renderer=new T.WebGLRenderer({canvas:$('gCanvas'),antialias:true,alpha:true});renderer.setSize(720,300,false);
   display=new T.Scene();cam=new T.PerspectiveCamera(32,2.4,.1,50);cam.position.set(-4.6,2.15,-5.7);cam.lookAt(0,.58,0);
   const light=new T.DirectionalLight(0xfff5ed,3);light.position.set(-4,7,-2);display.add(light,new T.HemisphereLight(0xffffff,0xa5b6c7,2.25));
   $('gCanvas').onpointermove=ev=>{if(item&&ev.buttons){item.rotation.y+=ev.movementX*.013;renderer.render(display,cam)}}
  }
  const template=await model(i,driver.original);if(n!==seq)return;
  if(item)display.remove(item);item=template.clone();item.position.set(0,0,0);item.rotation.set(0,.26,0);display.add(item);renderer.render(display,cam)
 }
 function open(){if(driver.active)return hint('请先停车下车');dlg.showModal();show(record.model)}
 $('garageBtn').onclick=open;$('gClose').onclick=()=>dlg.close();
 $('gFind').onclick=async()=>{dlg.close();await game.findCar(record,me.position);hint('已到停车点旁 · 车辆位置保持不变')};
 return {record,secret,open,dealer,status:()=>status}
}
export function bay(x,z){const k=Math.round((x+11)/4.4);return k>=0&&k<6&&Math.abs(x+11-k*4.4)<1.85&&Math.abs(z+4)<3.1?'B'+(k+1):'临停区'}
