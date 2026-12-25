import * as T from 'three';
export function parking(scene){
 const group=new T.Group(),ramp=new T.Group();scene.add(group,ramp);group.visible=false;ramp.visible=false;
 const cube=new T.BoxGeometry(),mats=new Map();
 function box(x,y,z,w,h,d,color){
  if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.65}));
  const m=new T.Mesh(cube,mats.get(color));m.scale.set(w,h,d);group.add(m);return m
 }
 function boxOn(parent,x,y,z,w,h,d,color){
  if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.65}));
  const m=new T.Mesh(cube,mats.get(color));m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);return m
 }
 function sign(x,y,z,text,w=3){
  const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');
  ctx.fillStyle='#0a5555';ctx.fillRect(0,0,512,128);ctx.font='bold 68px sans-serif';ctx.fillStyle='white';ctx.textAlign='center';ctx.fillText(text,256,88,470);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(w,.84),new T.MeshBasicMaterial({map:tex}));m.position.set(x,y,z);group.add(m)
 }
 box(0,-.12,0,34,.24,30,0x596468);box(0,5,0,34,.18,30,0x797e81);
 for(const s of [-1,1]){box(17*s,2.5,0,.2,5,30,0xb2b6b5);box(0,2.5,15*s,34,5,.2,0xb2b6b5)}
 for(let k=0;k<6;k++){
  const x=-11+4.4*k;
  box(x,.012,-4,4.25,.024,6,0x42645f);box(x-2.16,.03,-4,.095,.03,6,0xfff5d8);
  box(x,.12,-7,2.3,.24,.22,0xf4b62b);sign(x,2.5,-8,'B'+(k+1));
  box(x,4.7,0,.19,.13,29,0xaa372c);
  for(const z of [-6,3,10])box(x,4.53,z,2.6,.12,.32,0xe9ffff)
 }
 box(13.2,.03,-4,.1,.03,6,0xffffff);
 for(const x of [-14,14]){box(x,2.5,-9,.84,5,.84,0xf9bf38);sign(x,2.3,-8.56,'B2',1.4)}
 sign(0,3.3,-14.8,'大仟里  B2  ·  走到电梯',8);
 for(let k=-3;k<=3;k++)box(k*4,.02,6,2,.025,.09,0xffe0a1);
 // The entrance is a shallow, marked ramp. The car crosses it under its own control.
 boxOn(ramp,0,-.08,-3,8,.16,16,0x434c50);
 boxOn(ramp,-4,1,-3,.18,2,16,0xffc34e);boxOn(ramp,4,1,-3,.18,2,16,0xffc34e);
 for(let z=-9;z<=3;z+=3)boxOn(ramp,0,.02,z,7.6,.04,.12,0xf6e5a5);
 const elevator={x:11.5,z:10};
 box(elevator.x,2.5,elevator.z,4.6,5,.22,0x213a40);
 box(elevator.x,2.5,elevator.z-2.1,4.6,5,.18,0x213a40);
 box(elevator.x,5.1,elevator.z,4.8,.2,4.4,0x18272c);
 box(elevator.x,2.5,elevator.z-1.95,1.7,4.5,.08,0x77959b);
 sign(elevator.x,4.7,elevator.z-2.08,'电梯  L1–L5',3.2);
 const elevatorCabin=box(elevator.x,.25,elevator.z-1.86,3.2,.12,.08,0x9cc8c4);
 group.userData.ramp=ramp;
 group.userData.showRamp=(position,rotation)=>{ramp.position.copy(position);ramp.rotation.y=rotation;ramp.visible=true};
 group.userData.hideRamp=()=>{ramp.visible=false};
 group.userData.elevator=elevator;
 group.userData.nearElevator=p=>Math.hypot(p.x-elevator.x,p.z-elevator.z)<3.4;
 group.userData.setLiftProgress=k=>{elevatorCabin.position.y=.25+k*4.4};
 return group
}
