import {parking} from './parking.js';
import {atrium} from './atrium.js';
import {towerNames,guide,floors,mallName,estateName} from './bao.js';
import {describe} from './retail.js';
import {estate} from './estate.js';
import * as T from 'three';
import {doorway} from './door.js';
import {places} from './places.js';
import {geo} from './geo.js';
import {interior} from './interior.js';
const $=id=>document.getElementById(id);
const types={gate:'前城滨海花园',mall:'购物中心',home:'住宅',hotel:'酒店',office:'办公室',shop:'餐馆',cafe:'咖啡厅'};
export async function world(scene,outdoor,maps,city,hint,teleport,sun,renderer,human){
 const streets=geo(scene,maps,city.faces,hint),room=await interior(T,scene,maps,human);
 const door=doorway(scene,maps,city.faces),view=new T.PerspectiveCamera(86,1.75,.12,900),targets=[0,1,2].map(i=>new T.WebGLRenderTarget(i===1?512:1024,340));
 let apartment,house,spawnOutside,ownerName,homeZone,arrival=0;let opening=null,spawn=[0,0],lastView=-1;
 function windowView(p,t){
 if(!inside||t-lastView>=0&&t-lastView<.38)return;lastView=t;
 const hide=scene.children.filter(o=>o.visible&&o!==outdoor&&o!==streets.group&&!o.isLight&&o!==sun.target);
 hide.forEach(o=>o.visible=false);const layer=index?streets.group:outdoor;layer.visible=true;
 const a=inside.normal;view.position.set(inside.x+Math.sin(a)*.65,1.75+(inside.zone===homeZone?(apartment.floor-1)*3.1:0),inside.z+Math.cos(a)*.65);
 
 if(index)streets.drive(view,t);else city(view,t);
 for(let i=0;i<3;i++){
 const side=i-1;
 view.aspect=side?3.15:1.6;view.fov=side?48:72;view.updateProjectionMatrix();
 view.rotation.set(inside.zone===homeZone?-.08-Math.min(.56,(apartment.floor-1)*.028):-.025,a+Math.PI+side*.86+p.x*.015,0,'YXZ');
 renderer.setRenderTarget(targets[i]);renderer.render(scene,view)
 }
 renderer.setRenderTarget(null);
 layer.visible=false;hide.forEach(o=>o.visible=true)
 }
 const compound=estate(scene,maps,human),basement=parking(scene);
 function transition(part,reverse=false){
 room.hide();compound.show(part,apartment);building=null;opening=null;
 if(!part){const out=house||spawnOutside;inside=null;arrive(out.x,out.z,out.type==='gate'?out.normal:out.normal+Math.PI);refresh();return}
 inside={type:'estate',zone:part==='yard'?'yard':homeZone+'_'+part};
 if(part==='lobby'&&apartment.floor===1&&!reverse){teleport(0,1,Math.PI);refresh();return}
 const z=part==='yard'?11:4.5;teleport(0,reverse?-z:z,reverse?Math.PI:0);refresh()
 }
 function backHome(){
 compound.show('',apartment);inside={...(house||spawnOutside),type:'home',zone:homeZone};lastView=-1;
 room.show('home',targets.map(t=>t.texture));arrive(0,5.3,0);refresh()
 }
 let mall,baoHome=false;
 function floorAt(level,shop=-1){
 if(!inside?.bao||!floors[level]||opening)return;
 const t=floors[level][shop];
 const store=t?describe({name:t[0],kind:t[2],source:'directory'}):undefined;
 if(store){
 const special={'俄货集市':['俄罗斯雪糕','黑巧克力','威化饼干'],'喜家德虾仁水饺':['虾仁水饺','三鲜水饺','拌黄瓜'],'克茗冰室':['菠萝油','港式奶茶','叉烧饭'],'陈鹏鹏潮汕饭店':['卤鹅','潮汕粿条','蚝烙'],'太二酸菜鱼':['酸菜鱼','米饭','冰粉'],'回味黑鸭煲':['黑鸭煲','米饭','藕片'],'曼格活海鲜火锅自助':['海鲜自助餐','虾滑','鱼片'],'大鸽饭':['红烧乳鸽','鸽汤泡饭','盐焗鸽'],'蔡澜点心':['虾饺','叉烧包','肠粉'],'同仁四季椰子鸡火锅':['椰子鸡','竹笙','椰子水'],'元气寿司':['三文鱼寿司','玉子寿司','鳗鱼寿司'],'原石牛扒':['西冷牛扒','菲力牛扒','薯角'],'很久以前羊肉串':['羊肉串','烤馒头','烤鸡翅'],'麺屋猪一':['豚骨面','溏心蛋','煎饺'],'星巴克咖啡':['美式咖啡','拿铁','抹茶星冰乐']};
 if(special[store.name])store.goods=special[store.name]
 }
 inside={...inside,level,store,type:store?(store.layout==='cafe'?'cafe':'shop'):'mall',zone:'maxland'};
 inside.shop=shop;refresh()
 }
 const mark=(l,i)=>{mall.mark(l,i);hint('已标记 '+(floors[l][i]?.[0]||l)+' · 请步行前往')};
 const showGuide=guide(mark,mark);
 $('floorBtn').onclick=()=>showGuide(inside.level);
 function openLift(){
 const dlg=$('mallLiftDialog');
 if(!dlg)return hint('电梯界面暂时不可用');
 [...dlg.querySelectorAll('[data-floor]')].forEach(button=>button.onclick=()=>{dlg.close();liftRide={time:performance.now(),level:button.dataset.floor==='B1'?'L1':button.dataset.floor};hint('电梯门关闭，正在前往 '+button.textContent)});
 dlg.showModal()
 }
 function interact(p){
 if(compound.stage)return compound.action(p);
 if(inside?.zone==='parking'){
  if(basement.userData.nearElevator?.(p)){openLift();return '选择要去的大仟里楼层'}
  return '请走到电梯门前按 E'
 }
 if(inside?.bao){
 if(inside.store){$(inside.store.layout==='fashion'?'closet':'stock').click();return inside.store.name}
 showGuide(inside.level);return '选择目的地后步行前往'
 }
 return room.interact(p)
 }
 const town=[['中央商业街',10,8,0],['金融区',-150,-230,.3],['滨江大桥',380,5,-1.57],['西城老街',-630,568,0],['东郊住宅区',650,-552,0]];
 const cities=['晴川市',...Object.keys(places)];
 let index=0,label='晴川市 · 中央商业街',inside=null,building=null,loading=false,shadow='',liftRide=null;
 const zone=()=>inside?inside.zone:'city'+index;
 function refresh(){
 const outsideMall=!inside&&label.includes(mallName)&&spawnOutside;
 basement.visible=inside?.zone==="parking";
 if(basement.userData.ramp&&spawnOutside){basement.userData.ramp.position.set(spawnOutside.x,0,spawnOutside.z);basement.userData.ramp.rotation.y=spawnOutside.normal;basement.userData.ramp.visible=!!outsideMall}
 if(mall)mall.group.visible=!!inside?.bao;door.reset();$('travel').disabled=!!compound.stage||inside?.zone===homeZone&&!!inside;$('goHome').disabled=!!compound.stage;
 outdoor.visible=!index&&!inside;streets.group.visible=!!index&&!inside;
 $('streetBtn').hidden=!!inside||!label.includes(mallName);
 $('photosBtn').hidden=!(inside?.bao||label.includes(mallName)||baoHome&&compound.stage);
 $('floorBtn').hidden=!inside?.bao;
 $('stock').hidden=!inside?.store||inside.store.layout==='fashion';
 $('closet').hidden=inside?.zone!==homeZone&&inside?.type!=='mall'&&inside?.store?.layout!=='fashion';
 $('closet').textContent=inside?.bao?'服装换装':inside?.store?.layout==='fashion'?'购买服装':inside?.type==='mall'?'织物社 · 买衣服':'我的衣柜';
 $('goHome').hidden=!!compound.stage||inside?.zone===homeZone;$('brand').textContent=cities[index];$('nearest').hidden=!!inside;$('district').textContent=label+(inside?' · '+(inside.zone===homeZone?ownerName+'的家 · '+apartment.address:inside.store?.name||(inside.bao?'大仟里 '+inside.level:types[inside.type])):'');
 $('bookCredit').hidden=cities[index]!=='北京';$('credits').hidden=!index||!!compound.stage;streets.radar.style.display=index&&!inside?'block':'none';
 $('tip').textContent='';shadow='';renderer.shadowMap.needsUpdate=true;
 }
 function visit(i){
 $('dest').replaceChildren();[...$('regions').children].forEach((b,k)=>b.classList.toggle('active',i===k));
 (i?places[cities[i]]:town).forEach(([name,X,Z,angle],n)=>{
 const b=document.createElement('button');b.textContent=name;
 b.onclick=async()=>{
 if(loading||opening)return;loading=true;b.disabled=true;b.textContent='读取地图…';
 try{
 const {x,z,heading}=i?await streets.select(cities[i],n):{x:X,z:Z};
 index=i;inside=null;room.hide();label=cities[i]+' · '+name;building=null;
 spawnOutside={x,z,normal:(heading??angle??0)+Math.PI};teleport(x,z,heading??angle??0,false);refresh();if($('map').open)$('map').close();hint(name)
 }catch(e){console.error(e);$('summary').textContent='这个位置暂时无法读取，请重新选择。'}
 finally{loading=false;b.disabled=false;b.textContent=name}
 };
 $('dest').append(b)
 })
 }
 cities.forEach((name,i)=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>visit(i);$('regions').append(b)});visit(0);refresh();
 async function start(w,name,homeID){
 arrival=w.id.startsWith('w_')?(w.count||0)%5:0;ownerName=name;homeZone='home_'+homeID;
 const {estate=0,block=1,floor=8}=w;
 baoHome=cities[w.region]==='深圳'&&[mallName,'宝安区'].includes(places['深圳'][w.point]?.[0]);
 apartment={estate,block,floor,address:baoHome?estateName+' '+(towerNames[block-1]||'模拟楼座')+' '+floor+'楼':['福隆府','瑞业府','海棠花园','云景湾'][estate]+' '+block+'栋 '+floor+'楼'};
 spawn=[w.region||0,baoHome?places['深圳'].findIndex(p=>p[0]===mallName):w.point||0];await respawn()
 }
 async function respawn(){
 compound.show('',apartment);opening=null;spawnOutside=null;visit(spawn[0]);await ($('dest').children[spawn[1]]||$('dest').children[0]).onclick();
 if(!spawnOutside){visit(0);await $('dest').children[0].onclick();hint('所选地点暂时无法加载，已回到晴川市')}
 house=index?streets.residence(spawnOutside.x,spawnOutside.z,apartment.estate,apartment.block,apartment.floor,baoHome):null;
 inside={...(house||spawnOutside),type:'home',zone:homeZone};lastView=-1;
 room.show('home',targets.map(t=>t.texture));arrive(0,5.3,0);refresh();hint('欢迎回家 · 按 F 出门')
 }
 $('goHome').onclick=()=>{if(!loading&&!opening)respawn()};
 function arrive(x,z,angle){
 const side=[0,1.25,-1.25,2.5,-2.5][arrival];
 for(const step of [side,-side,0]){
 const X=x+Math.cos(angle)*step,Z=z-Math.sin(angle)*step;
 if(!step||(!blocked(X,Z)&&(inside||!(index?streets.vehicle(X,Z):city.blocked(X,Z))))){
 teleport(X,Z,angle,false);break
 }
 }
 }
 function enter(p){if(inside?.zone==='parking')return hint('停车层不能直接传送，请走到电梯前按 E');
 if(opening||loading)return;
 if(inside?.bao&&(inside.level!=='L1'||mall.riding||p.z<14.8||Math.abs(p.x)>2.6)){mall.mark('L1');return hint('请从 L1 南侧大门离开')}
 if(compound.stage){
 const yard=compound.stage==='yard';
 if(yard?(Math.abs(p.z)<11||Math.abs(p.x)>1.95):(p.z<4.15||Math.abs(p.x)>2.42))return hint(yard?'请走到小区正门或单元门':'走近电梯按 E，或走到走廊另一端的门前');
 opening={time:performance.now(),p:p.clone(),normal:0};return
 }
 if(inside?.zone===homeZone&&inside&&(p.z<4.7||Math.abs(p.x)>1.7))return hint('请走到家门前再按 F');
 if(!inside&&building&&(door.group.visible||door.outlet?.hinge)&&Math.hypot(p.x-door.group.position.x,p.z-door.group.position.z)>5.5)return hint('请走到入口门前');
 if(!inside&&!building)return hint('请先走到建筑外墙旁');
 const normal=inside?0:door.group.rotation.y;
 opening={time:performance.now(),p:p.clone(),normal,b:building,store:inside||!building||house&&index===spawn[0]&&building.x===house.bx&&building.z===house.bz?undefined:describe(door.outlet)};
 }
 function animateDoor(p){
 if(!opening)return;
 const {time,p:pos,normal,b,store}=opening;
 const ratio=Math.min(1,(performance.now()-time)/950),k=T.MathUtils.smoothstep(ratio,.08,.8);
 if(compound.stage){
 if(compound.stage!=='yard'||pos.z<0)compound.swing(k);
 if(ratio<1)return;
 opening=null;
 if(compound.stage==='yard')return pos.z<0?transition(''):transition('lobby');
 if(compound.stage==='hall')return backHome();
 return transition('yard')
 }
 if(inside?.bao){p.z=pos.z+k*.35}else if(inside){room.openDoor(k);if(pos.z>4.8&&Math.abs(pos.x)<1.6)p.lerpVectors(pos,new T.Vector3(0,0,7.42),k)}
 else{
 door.open(k);
 const goal=door.group.position.clone().addScaledVector(new T.Vector3(Math.sin(normal),0,Math.cos(normal)),.32);
 p.lerpVectors(pos,goal,T.MathUtils.smoothstep(ratio,0,.96))
 }
 if(ratio<1)return;
 opening=null;
 
 if(inside&&inside.zone===homeZone)return transition(apartment.floor===1?'lobby':'hall');
 if(inside){const {x,z,normal}=inside;inside=null;room.hide();arrive(x,z,normal+Math.PI);refresh();return}
 if(b.type==='gate'){if(baoHome)return transition('yard',true);return hint('前城滨海花园 · 住户入口')}
 if(!store&&house&&index===spawn[0]&&b.x===house.bx&&b.z===house.bz){transition('yard',true);return}
 inside={x:pos.x,z:pos.z,normal,store,type:store?(store.layout==='cafe'?'cafe':'shop'):b.type,zone:'city'+index+'_'+Math.round((store||b).x*10)+'_'+Math.round((store||b).z*10)};
 if(b.name===mallName){inside.bao=true;mall??=atrium(scene,human);mall.reset();floorAt('L1');teleport(-1.27,13.8,0);p.y=5.6;return}
 lastView=-1;room.show(inside.type,targets.map(t=>t.texture),store);arrive(0,5.5,0);refresh();hint('E 操作设备，F 推门离开')
 }
 let lastX=0,lastZ=0;
 function update(camera,t,p,angle){lastX=p.x;lastZ=p.z;animateDoor(p);
 if(compound.stage){
 const was=compound.stage;$('tip').textContent=compound.tick(p);
 if(was!==compound.stage){inside.zone=homeZone+'_'+compound.stage;teleport(0,-6.65,Math.PI)}
 $('district').textContent=apartment.address+' · '+(compound.stage==='yard'?'小区花园':compound.floor+' 楼 · '+(compound.stage==='hall'?'住宅走廊':'单元门厅'));
 }else if(inside?.zone==='parking'){
 if(liftRide){
  const ratio=Math.min(1,(performance.now()-liftRide.time)/2200);basement.userData.setLiftProgress?.(ratio);p.y=4.4*ratio;$('tip').textContent='电梯运行中 · '+liftRide.level;
  if(ratio>=1){const level=liftRide.level;liftRide=null;basement.userData.setLiftProgress?.(0);inside={bao:true,level,shop:-1,type:'mall',zone:'maxland'};mall??=atrium(scene,human);mall.reset();mall.setFloor?.(level);floorAt(level);teleport(-1.27,13.8,0);p.y=5.6;refresh();hint('已到达大仟里 '+level+' · 请步行探索店铺')}
 }else $('tip').textContent='大仟里 B2 · 走到电梯按 E · 停车后步行到电梯'
 }else if(inside?.bao){
 const [l,i]=mall.tick(p,t);if(l!==inside.level||i!==inside.shop)floorAt(l,i);
 $('tip').textContent=inside.store?inside.store.name+' · E 查看商品 · 步行出店':mall.tip(p)
 }else if(inside){room.tick(t);windowView(p,t);$('tip').textContent=inside.bao&&!inside.store?'大仟里 '+inside.level+' · E 进店或选层 · F '+(inside.level==='L1'?'出口':'回一楼'):inside.store?inside.store.name+' · '+(inside.store.layout==='fashion'?'点击购买服装':'B 查看商品')+' · F 离开':'E 操作设备　·　F 离开'+types[inside.type]}
 else{
 if(index){streets.update(p.x,p.z);streets.drive(camera,t,p);streets.draw(p.x,p.z,angle);building=streets.entrance(p.x,p.z)}
 else{city(camera,t,p);building=city.entrance(p.x,p.z)}
 const myDoor=house&&building&&index===spawn[0]&&building.x===house.bx&&building.z===house.bz;
 door.place(building,p,myDoor?apartment.address:types[building?.type]);$('tip').textContent=building?'F 推门进入'+(door.outlet?.name||(myDoor?apartment.address:types[building.type])):''
 }
 if(index||inside){
 const k=Math.round(p.x/16)+','+Math.round(p.z/16);
 if(k!==shadow){shadow=k;sun.position.set(p.x+42,85,p.z+37);sun.target.position.set(p.x,0,p.z);renderer.shadowMap.needsUpdate=true}
 }
 }
 function blocked(x,z){if(inside?.zone==='parking')return Math.abs(x)>16.4||Math.abs(z)>14.4||(z< -6.8&&z> -7.3&&Math.abs(x)<13.3)||Math.abs(Math.abs(x)-14)<.83&&Math.abs(z+9)<.83;if(inside?.bao)return mall.blocked(x,z);return compound.stage?compound.blocked(x,z):inside?Math.abs(x)>6.6||Math.abs(z)>7.45||room.collide({x,z}):index&&streets.blocked(x,z)}
 $('streetBtn').onclick=()=>{
 if(inside||opening)return;
 const list=$('streetList');list.replaceChildren();
 const places=streets.baoShops();
 for(const dest of places){
 const b=document.createElement('button');b.textContent=dest.name+'　↗';
 b.onclick=()=>{$('streetGuide').close();teleport(dest.x,dest.z,dest.heading);hint('已到 '+dest.name+' · F 进入')};
 list.append(b)
 }
 $('streetGuide').showModal()
 };
 $('streetDone').onclick=()=>$('streetGuide').close();
 $('nearest').onclick=()=>{
 if(opening||inside)return;
 if(!index){teleport(10.6,21,-Math.PI/2,false);hint('按 F 进入咖啡厅');return}
 const p=streets.door(lastX,lastZ);if(!p)return hint('附近没有建筑，请换个位置');
 teleport(p.x,p.z,Math.atan2(p.x-p.b.x,p.z-p.b.z),false);hint('按 F 进入'+types[p.b.type])
 };
 function driveOut(p,remote){
 const out=house||spawnOutside,a=out.normal;
 compound.show('',apartment);inside=null;building=null;opening=null;
 const h=out.type==='gate'?a-Math.PI/2:a+Math.PI;
 p.set(remote?.x??out.x+Math.sin(a)*(baoHome?10.4:5),0,remote?.z??out.z+Math.cos(a)*(baoHome?10.4:5));
 refresh();return remote?.heading??h
 }
 function changeParking(p,toGarage,remote){
   liftRide=null;
   if(toGarage){inside={zone:'parking',type:'mall'};building=null;room.hide();compound.show('',apartment);p.set(remote?.x??-2.2,0,remote?.z??9)}
   else{inside=null;p.set(remote?.x??spawnOutside.x,0,remote?.z??spawnOutside.z)}
   refresh();return remote?.heading??(toGarage?0:spawnOutside.normal-Math.PI/2)
 }
 async function findCar(c,p){
  if(c.zone==='yard'){if(index!==spawn[0])await respawn();transition('yard')}
  else{
   const region=c.zone==='parking'?4:Number(c.zone.slice(4));visit(region);compound.show('',apartment);
   const idx=region===4?places['深圳'].findIndex(q=>q[0]===mallName):region===spawn[0]?spawn[1]:0;
   await $('dest').children[idx].onclick();
   if(c.zone==='parking')changeParking(p,true,c)
  }
  teleport(c.x-1.58*Math.cos(c.heading),c.z+1.58*Math.sin(c.heading),c.heading)
 }
 return {driveOut,findCar,changeParking,get elevatorRide(){return !!liftRide},get mallHeading(){return spawnOutside.normal-Math.PI},mallDistance(p){return !inside&&label.includes(mallName)?Math.round(Math.hypot(p.x-spawnOutside.x,p.z-spawnOutside.z)):null},driveBlocked:(x,z)=>compound.stage==='yard'?(z< -13.4?x<8.55||x>222:compound.blocked(x,z)):inside?.zone==='parking'?blocked(x,z):index?streets.blocked(x,z):city.solid(x,z),get mall(){return inside?.bao?mall:null},room,start,respawn,compound,get store(){return inside?.store},get shopping(){return inside?.type==='mall'||inside?.store?.layout==='fashion'},get address(){return apartment?.address},get anchored(){return !!house},get atHome(){return inside?.zone===homeZone},vehicle:(x,z)=>!inside&&(index?streets.vehicle(x,z):city.blocked(x,z)),get crowd(){return inside?0:index?streets.crowd:8},get opening(){return !!opening||compound.riding},get facing(){return inside?0:(opening?.normal??0)+Math.PI},zone,enter,update,blocked,interact,get level(){return inside?.level},walk:streets.walk,get inside(){return !!inside},get real(){return !!index},get nearby(){return building?.type},get label(){return label}}
}
