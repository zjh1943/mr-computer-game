import * as T from 'three';
import {model} from './garage.js';
import {coupe} from './italia.js';
import url from './ferrari.glb';
export async function driving(scene,game,hint,human){
 const {root:original,leaves,wheels}=await coupe(url);
 original.userData.doors=leaves;
 const car=new T.Group();car.add(original);
 let profile,commit,shown=0,extra,requestedOwner,all=[],lastSaved=0,ramp=null;
 const parked=new Map();
 function choose(i){
  if(i===shown)return;
  shown=i;original.visible=!i;
  if(extra){car.remove(extra);extra=null}
  if(i)model(i,original).then(g=>{if(shown===i){extra=g.clone();car.add(extra)}})
 }
 function register(record,save){profile=record;commit=save;state={...record,owner:record.id,speed:0};choose(state.model)}
 function backup(){
  if(profile&&state.owner===profile.id&&role==='driver')commit(state)
 }
 function renderFleet(){
  for(const g of parked.values())g.visible=false;
  for(const c of all){
   if(c.owner===state.owner||c.zone!==game.zone())continue;
   const id=c.owner+'-'+c.model;
   if(!parked.has(id)){
    const g=new T.Group();parked.set(id,g);scene.add(g);
    model(c.model,original).then(m=>{const copy=m.clone();copy.visible=true;g.add(copy)})
   }
   const g=parked.get(id);g.position.set(c.x,.036,c.z);g.rotation.y=c.heading;g.visible=true
  }
 }
 function closeTo(c,x,z){
  const u=x-c.x,v=z-c.z;return Math.abs(u*Math.cos(c.heading)-v*Math.sin(c.heading))<1.23&&Math.abs(u*Math.sin(c.heading)+v*Math.cos(c.heading))<2.49
 }
 function passenger(p){return all.find(c=>c.owner!==profile?.id&&c.zone===game.zone()&&Math.hypot(p.x-c.x-1.32*Math.cos(c.heading),p.z-c.z+1.32*Math.sin(c.heading))<1.12)}
 function parking(p){
  if(game.zone()==='parking')return hint('请走到电梯前按 E');
  return hint('请驾驶到大仟里地下停车场入口，沿坡道下行')
 }
 car.visible=false;scene.add(car);
 const seats=['driver','passenger'],riders=seats.map((key,i)=>{
  const g=human.clone();car.add(g);g.rotation.y=Math.PI;g.scale.setScalar(.77);g.position.set(i?.39:-.39,-.29,.18);
  for(const side of ['L','R']){
   g.getObjectByName('Leg'+side).rotation.x=-1.38;g.getObjectByName('Arm'+side).rotation.x=i?-.6:-1.12
  }
  return g
 });
 let state={zone:'yard',x:10,z:4,heading:0,speed:0},role=null,request='',action=null,speed=0,heading=0,exitPoint;
 const start=new T.Vector3(),swing=[0,0],last=[null,null];
 const solid=(x,z)=>game.driveBlocked(x,z)||game.vehicle(x,z)||all.some(c=>c.owner!==state.owner&&c.zone===game.zone()&&closeTo(c,x,z));
 function fits(x,z,a){
  for(const u of [-1,0,1])for(const v of [-2.28,-1.14,0,1.14,2.28])
   if(solid(x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)))return false;
  return true
 }
 function door(i,d=1.32){const r=(i?1:-1)*d;return new T.Vector3(state.x+r*Math.cos(state.heading),0,state.z-r*Math.sin(state.heading))}
 function near(p){return car.visible?seats.findIndex((_,i)=>door(i).distanceTo(p)<1.13):-1}
 function toggle(p){
  if(request||action)return;
  if(role){
   if(Math.abs(speed)>.45)return hint('请先刹车停稳');
   exitPoint=[1.65,1.45,1.88].map(d=>door(seats.indexOf(role),d)).find(v=>!solid(v.x,v.z));
   if(!exitPoint)return hint('车门被挡住了，请换个位置停车');
   backup();request='exit';speed=0;return
  }
  const friend=passenger(p);requestedOwner=friend?.owner||profile.id;
  if(friend){request='passenger';return}
  const i=near(p);
  if(i<0)return hint('车停在小区右侧停车区，请走到车门旁');
  if(state[seats[i]])return hint('这个座位已经有人了');
  request=seats[i]
 }
 function receive(data,p,body,sent){
  if(!data.car)return;
  all=data.fleet||[];if(sent)requestedOwner=null;
  if(sent&&sent===request)request='';
  if(data.reason)hint(data.reason);
  const prev=role;role=data.seat;
  if(prev==='driver'&&!role)backup();
  if(role!=='driver'||prev!=='driver')state=data.car;
  else{state.driver=data.car.driver;state.passenger=data.car.passenger}
  if(role&&role!==prev){
   start.copy(p);heading=state.heading;speed=0;action={t:0,i:seats.indexOf(role),exit:false}
  }else if(prev&&!role){
   const i=seats.indexOf(prev);start.copy(p);
   const dest=exitPoint||door(i,1.65);exitPoint=null;
   action={t:0,i,exit:true,dest,body};speed=0
  }
  choose(state.model||0);
  if(role==='passenger'&&state.zone!==game.zone()&&(state.zone==='parking'||game.zone()==='parking'))game.changeParking(p,state.zone==='parking',state);
  if(role==='passenger'&&game.zone()==='yard'&&state.zone.startsWith('city'))game.driveOut(p,state);
  if(role==='passenger'){speed=state.speed;heading=state.heading}
 }
 function step(p,forward,side,brake){
  if(action){
   const a=action,t=a.t=Math.min(1,a.t+1/72),u=T.MathUtils.smoothstep(t,.22,.76);
   p.lerpVectors(start,a.exit?a.dest:car.position,u);p.y=.13*Math.sin(Math.PI*u);
   if(t===1){if(a.exit){if((game.mallDistance(p)??Infinity)<12)heading=game.mallHeading;a.body.setTranslation({x:p.x,y:.9,z:p.z},true);a.body.setLinvel({x:0,y:0,z:0},true)}action=null}
   return
  }
  if(role==='passenger'){p.lerp(car.position,.35);return}
  if(!role||request)return;
  if(!ramp&&game.zone()!=='parking'&&game.mallDistance(p)!==null&&(game.mallDistance(p)??Infinity)<4.5&&forward>0){
   ramp={t:0,start:p.clone(),heading};
   speed=Math.min(speed,3.2);
   hint('已进入地下停车场入口坡道 · 保持直行下坡')
  }
  if(ramp){
   ramp.t=Math.min(1,ramp.t+1/180);
   const u=T.MathUtils.smoothstep(ramp.t,.04,.9);
   p.x=ramp.start.x-Math.sin(ramp.heading)*8*u;
   p.z=ramp.start.z-Math.cos(ramp.heading)*8*u;
   p.y=-2.4*u;
   speed=2.5*(1-u);
   if(ramp.t===1){
    const a=game.changeParking(p,true);
    heading=a;speed=0;p.y=0;ramp=null;
    Object.assign(state,{x:p.x,z:p.z,zone:game.zone(),heading,speed});
    backup();hint('已进入大仟里 B2 · 找车位停车，再步行去电梯')
   }
   return
  }
  const slow=game.zone()==='yard';
  if(brake||!forward||forward*speed<0)speed=Math.sign(speed)*Math.max(0,Math.abs(speed)-(brake?14:forward?10:2.6)/60);
  else speed=T.MathUtils.clamp(speed+forward*5.8/60,-5,slow||game.zone()==='parking'?5:17);
  const a=heading-side*Math.sign(speed)*Math.min(1.35,Math.abs(speed)*.22)/60;
  const x=p.x-Math.sin(a)*speed/60,z=p.z-Math.cos(a)*speed/60;
  if(!fits(x,z,a)){speed=0;return}
  heading=a;p.set(x,0,z);
  if(slow&&z< -11.9&&x>=9.6){
   heading=game.driveOut(p);speed=0;hint(game.mallDistance(p)===null?'已驶出小区':'已驶出小区 · 沿商场外侧直行约 36 米抵达大仟里正门')
  }
  Object.assign(state,{x:p.x,z:p.z,zone:game.zone(),heading,speed});
 }
 function draw(p,dt){
  renderFleet();
  if(role==='driver'&&!action&&performance.now()-lastSaved>15000){lastSaved=performance.now();backup()}
  car.visible=game.zone()===state.zone;
  
  if(!role&&passenger(p))return 'V 坐进朋友的副驾驶';
  if(!car.visible){if(game.compound.stage==='yard')game.compound.liftGate(0);return ''}
  car.position.set(ramp?p.x:state.x,ramp?p.y:.036,ramp?p.z:state.z);car.rotation.y=state.heading;
  for(const w of wheels)w.rotateX(-state.speed*dt/.358);
  for(let i=0;i<2;i++){
   const id=state[seats[i]];
   if(id!==last[i]){if(last[i]!==undefined)swing[i]=1.2;last[i]=id}
   swing[i]=Math.max(0,swing[i]-dt);
   const t=action?.i===i?action.t:1-swing[i]/1.2;
   const doors=shown?extra?.userData.doors:leaves;
   if(doors?.[i])doors[i].rotation.y=(i?1:-1)*1.08*Math.min(1,t*4,(1-t)*4);
   riders[i].visible=!!id&&!(action?.i===i&&!action.exit&&action.t<.56)
  }
  if(state.zone==='yard')game.compound.liftGate(T.MathUtils.smoothstep(-state.z,5,9));
  if(action)return action.exit?'开门下车':'开门上车';
  if(request)return '正在确认座位';
  const distance=game.mallDistance(p);
  if(role&&distance!==null&&distance<70)return (distance<7?'大仟里正门 · 驶入坡道 · V 下车':'大仟里正门 '+distance+' 米')+' · '+(role==='driver'?'空格刹车':'副驾驶')+' · '+Math.round(Math.abs(speed)*3.6)+' km/h';
  if(role)return (role==='driver'?'驾驶位 · WASD 驾驶 · 空格刹车':'副驾驶')+' · '+Math.round(Math.abs(speed)*3.6)+' km/h · 停稳后 V 下车';
  const i=near(p);if(i>=0)return state[seats[i]]?'座位已占用':'V 开门坐进'+(i?'副驾驶':'驾驶位');
  return game.zone()==='yard'&&p.z> -10?'车位 A'+(profile.slot+1)+' · 左门 V 驾驶 · 单元门左侧 E 逛 4S 店':''
 }
 return {draw,toggle,receive,step,register,backup,original,choose,parking,get vehicle(){return requestedOwner||((role||action)?state.owner:profile?.id)},get role(){return role},get active(){return !!role||!!action},get boarding(){return action?(action.exit?action.t:1-action.t):0},get angle(){return heading},get speed(){return speed},get request(){return request},get state(){return state},
 footprint(){return car.visible?{x:state.x,z:state.z,dx:-Math.sin(state.heading),dz:-Math.cos(state.heading),half:2.28}:null},
 touches(x,z){if(all.some(c=>c.zone===game.zone()&&c.owner!==state.owner&&closeTo(c,x,z)))return true;if(!car.visible||role)return false;const u=x-state.x,v=z-state.z;return Math.abs(u*Math.cos(state.heading)-v*Math.sin(state.heading))<1.24&&Math.abs(u*Math.sin(state.heading)+v*Math.cos(state.heading))<2.54}}
}
