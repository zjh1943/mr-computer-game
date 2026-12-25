import {inventory} from './goods.js';
import * as T from 'three';
import {floors} from './bao.js';
// Photographic references 70,74,86. Unit numbers determine sequence only, not measured coordinates.
const levels=Object.keys(floors),H=5.6,R=9;
export function atrium(scene,human){
 const group=new T.Group();scene.add(group);
 const goods=inventory(group);
 const cube=new T.BoxGeometry(),pose=new T.Object3D(),rows=[],panes=[],units=[],steps=[],people=[];
 const ivory=0xf4ede2,ink=0x233637,gold=0xcb9e62,glass=0x88bcb9;
 function box(x,y,z,w,h,d,c,tilt=0,yaw=0){
  pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(tilt,yaw,0);pose.updateMatrix();(c===glass?panes:rows).push([pose.matrix.clone(),c])
 }
 function sign(text,x,y,z,w,h,a,bg='#153836',fg='#fff6dc'){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=128;
  const ctx=canvas.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,768,128);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 72px Microsoft YaHei, sans-serif';ctx.fillStyle=fg;ctx.fillText(text,384,66,722);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));m.position.set(x,y,z);m.rotation.y=a;group.add(m)
 }
 const colors=['#a53929','#1c4940','#a06d46','#3d4147','#963b53','#24587a'];
 for(const [f,l] of levels.entries()){
  const y=f*H,shops=units[f]=[];
  const list=floors[l].map(([name,no,kind,id],i)=>({name,no,kind,id,i})).sort((a,b)=>(a.no||'末').localeCompare(b.no||'末','zh',{numeric:true}));
  for(const s of [-1,1]){
   box(s*12,y-.26,0,12,.52,34,ivory);box(0,y-.26,s*13,12,.52,8,ivory);
   box(s*18,y+2.65,0,.2,5.3,34,0xc8b69d);
   box(0,y+2.65,s*17,36,5.3,.16,0xe2d6c3);
   for(let j=-16;j<=16;j+=2)box(s*9,y+.004,j,6,.009,.019,0xb9b1a4);
   for(let j=0;j<3;j++)box(s*(6.25+j*.15),y+.01,0,.05,.015,32,gold);
   // Curved balcony fascia and low tinted glass guard.
   for(let j=-9;j<9;j++){
    const curve=z=>6-.92*Math.cos(z*Math.PI/18),a=curve(j),b=curve(j+1);
    for(const [v,h,c] of [[-.36,.7,ivory],[-.12,.075,gold],[.48,.84,glass],[.96,.064,ink]])
     box(s*(a+b)/2,y+v,j+.5,.12,h,1.04,c,0,Math.atan(s*(b-a)));
    box(s*(6+a)/2,y-.26,j+.5,6-a+.15,.52,1.01,ivory)
   }
   for(const end of [-1,1]){
    box(s*4.24,y+.51,end*9,3.55,1.02,.11,glass);box(s*4.24,y+1.04,end*9,3.55,.07,.13,ink);
    for(let j=0;j<5;j++)box(s*(3+j*.52),y+2.62,end*16.8,.12,5,.2,gold);
   }
   // The 2024 tour places the market beside the studio. L276–280 is a continuous unit range.
   const side=l==='L2'?(s===1?['俄货集市','海马体照相馆','KKV'].map(n=>list.find(t=>t.name===n)):list.filter(t=>!['俄货集市','海马体照相馆','KKV'].includes(t.name))):list.filter((_,i)=>i%2===(s+1)/2),span=32/Math.max(1,side.length);
   if(!side.length)box(s*12,y+2.5,0,.25,5,34,0xb8a488);
   side.forEach(({i,name,no,kind,id},j)=>{
    const z=16-span*(j+.5),w=span/2,food=/restaurant|cafe|fast_food|tea/.test(kind),tech=kind==='electronics',books=kind==='books',cinema=kind==='cinema',toy=kind==='toys';
    const market=name==='俄货集市',studio=kind==='studio';
    const bg=market?'#183279':studio?'#183d49':name==='KKV'?'#f4b416':({22:'#ff6500',12:'#20242a',21:'#1956ce',14:'#006648',39:'#185a76',46:'#ae2822',16:'#cf5881',3:'#171635'})[id]||colors[(i+f)%6];
    const accent=parseInt(bg.slice(1),16);shops.push({s,z,w,i,name});
    if(market){
     // BV1NKvUeoE4b, about 00:47–00:59. Alternating tiles, blue piers and gridded ceiling.
     for(let r=0;r<8;r++)for(let k=0;k<14;k++)box(12.375+.75*r,y+.015,z+(k-6.5)*.75,.747,.03,.747,(r+k)%2?0x659ad4:0xffedbb);
     box(15,y+4.8,z,5.96,.12,span-.1,0x233249);
     for(let k=-4;k<=4;k++)box(15,y+4.68,z+k,5.85,.09,.065,0xf6fdff);
     for(const e of [-1,1]){
      box(12.32,y+1.55,z+e*4.5,.62,3.1,.62,0x3766ad);
      box(15.3,y+2.25,z+e*2.6,.5,4.5,.5,0x71bcdf);
      for(let k=0;k<5;k++)box(12.32+k*1.24,y+4.61,z+e*2.6,.07,.08,5,0xabbcd2)
     }
     sign('巧 克 力 区',13.01,y+.62,z+1.72,1.55,.45,-Math.PI/2,'#e7edfa','#142861');
     sign('俄罗斯雪糕',13.01,y+.62,z-1.72,1.55,.45,-Math.PI/2,'#e7edfa','#142861')
    }
    if(studio){
     box(17.33,y+1.8,z, .09,3.6,4,0x8cb7c7);
     for(const e of [-1,1]){
      box(16,y+1,z+e*1.24,.07,2,.07,ink);
      box(16,y+2.08,z+e*1.24,.22,.82,.64,0xffffff)
     }
    }
    for(const e of [-1,1]){
     box(s*15,y+2.54,z+e*w,6,5.08,.13,ivory);
     box(s*12,y+1.65,z+e*(w-.16),.33,3.3,.32,accent);
     box(s*12,y+.44,z+e*(w+1.25)/2,.26,.88,w-1.25,gold);
     for(let a=1.65;a<w-.2;a+=1.9){
      const v=z+e*a;
      for(const u of [13.6,16.1]){
       box(s*u,y+.4,v,1.38,.8,.77,food?0x955936:ivory);
       box(s*u,y+.84,v,1.5,.08,.86,tech?0xdfb175:accent);
       if(market){
        for(let tier=0;tier<(a>2?5:1);tier++){
         box(u,y+.9+tier*.36,v,1.5,.05,.8,ivory);
         for(let k=0;k<3;k++)for(let row=0;row<5;row++)
          goods.put(a<2&&e<0?2:(tier*2+row+Math.floor(k/2)+j)%6,u-.59+row*.28,y+1.08+tier*.36,v+(k-1)*.25,.25,.31,.225,s)
        }
       }else if(studio){
        box(u,y+1.12,v,.22,.5,.7,ink);box(u-.12,y+1.12,v,.04,.43,.58,0xb6ced9)
       }else if(kind==='clothes'){
        box(s*u,y+1.8,v,1.55,.05,.05,ink);
        for(let q=-2;q<=2;q++){
         const hue=[0x334451,0xb84741,0xf1e6cc,0x526257,0x9a6746][q+2];
         box(s*u+q*.27,y+1.38,v,.14,.72,.53,hue);
         box(s*u+q*.27,y+1.59,v,.14,.22,.82,hue)
        }
       }else if(food){
        for(const d of [-1,1])box(s*(u+d*.95),y+.25,v,.38,.5,.57,0x70412d);
        box(s*u,y+.92,v,.36,.08,.38,ivory);goods.put(14+(i%2),s*u+.42,y+1.04,v,.15,.31,.17,s)
       }else if(cinema)box(s*u,y+1.08,v+.33,1.46,.6,.15,0x882342);
       else for(let k=-2;k<=2;k++)for(let b=0;b<(books||toy?4:1);b++){
        const id=(tech?12:books?8:toy?10:kind==='bakery'?6:0)+(k+b+2)%(tech||books||toy||kind==='bakery'?2:8);
        goods.put(id,s*u+k*.27,y+1.04+b*.36,v,tech?.04:.23,tech?.25:.3,tech?.16:.24,s);
        if(books||toy)box(s*u,y+1.22+b*.36,v,1.47,.04,.6,gold)
       }
      }
     }
    }
    box(s*12,y+4,z,.42,1.9,span-.08,accent);
    box(s*15,y+4.96,z,6,.16,span,ivory);
    box(s*17.7,y+2.1,z,.2,4.1,span-.18,cinema?ink:food?0xb48562:ivory);
    sign(name+(no?'  '+no:''),s*11.77,y+3.85,z,Math.min(7,span-.36),1,-s*Math.PI/2,bg);
    sign(name,s*17.54,y+2.3,z,Math.min(4,span-.6),.8,-s*Math.PI/2,bg);
   })
  }
  if(l==='L3'||l==='L4'){
   const song=l==='L3',wood=song?0x9a3526:0x89623c;
   sign(song?'上 河 坊':'农 市 井',0,y+3.31,-12.42,4.6,.93,0,song?'#4e2019':'#31513c');
   for(let j=-5;j<=5;j++){
    const x=j*2;
    box(x,y+3.98,-13.6,2.05,.25,2.6,wood);
    for(let k=0;k<6;k++)box(x,y+4.18+k*.093,-12.35-k*.45,2.04,.14,.49,song?0x343941:0x96825b);
    if(j%2){
     box(x,y+1.95,-14.9,.24,3.9,.25,wood);
     box(x,y+3.62,-12.62,.04,.5,.04,gold);
     const lamp=new T.Mesh(new T.SphereGeometry(.28,12,8),new T.MeshBasicMaterial({color:song?0xf04b27:0xffdc88}));
     lamp.position.set(x,y+3.16,-12.62);lamp.scale.y=1.23;group.add(lamp)
    }
   }
   for(const e of [-1,1]){
    const x=e*7;
    box(x,y+.48,-15.72,3.15,.96,1.27,wood);
    if(song){
     box(x,y+2.1,-15.7,.36,3.2,.35,0x64432b);
     for(let j=0;j<11;j++){
      const crown=new T.Mesh(new T.IcosahedronGeometry(.74,1),new T.MeshStandardMaterial({color:j%2?0x446e38:0x698f45}));
      crown.position.set(x+Math.sin(j*2)*1.4,y+3.17+.32*Math.cos(j),-15.7+.55*Math.cos(j*2));group.add(crown);
      box(x+Math.sin(j*2)*1.6,y+2.4+.24*Math.cos(j),-14.94,.12,.43,.05,0xc73024)
     }
    }else for(let j=0;j<12;j++)for(let k=0;k<4;k++)box(x-1.32+j*.24,y+1.1,-16.1+k*.24,.21,.24,.21,[0xb43b22,0x679444,0xe5ad3f][Math.floor(j/4)])
   }
  }
  sign(l+'   /   大 仟 里',0,y+3.3,-16.82,5,1,0);
  sign(f===1?'出口  EXIT   ·   F 推门':l+'   /   MAXLAND',0,y+3.3,16.82,5,1,Math.PI);
  if(f===1)for(const s of [-1,1])box(s*1.2,y+1.36,16.8,2.34,2.72,.1,0x385663);
  for(const d of [-1,1]){
   if(f+d<0||f+d>=6){box(0,y+.52,d*9,5,1.04,.13,glass);continue}
   sign((d>0?'↑ 上行  ':'↓ 下行  ')+levels[f+d],-d*1.27,y+2.85,d*9.8,2.4,.56,d>0?0:Math.PI)
  }
  if(f===5)continue;
  for(const d of [-1,1]){
   const x=-d*1.27,angle=Math.atan2(H,18),len=Math.hypot(H,18);
   box(x,y+H/2-.33,0,2,.52,len,ink,angle);
   for(const e of [-1,1]){
    box(x+e*1.03,y+H/2+.49,0,.1,1,len,glass,angle);
    box(x+e*1.03,y+H/2+1,0,.15,.09,len,ink,angle)
   }
   steps.push([x,y,d])
  }
 }
 for(let i=-9;i<=9;i++)box(i*2,H*6,0,.1,.24,34,ivory);
 for(let i=-8;i<=8;i++)box(0,H*6,i*2,36,.25,.1,ivory);
 box(0,H*6+.25,0,36,.1,34,0xb5e1ee);
 const bush=new T.IcosahedronGeometry(.66,2),leaf=new T.MeshStandardMaterial({color:0x52855c});
 for(const s of [-1,1])for(let j=0;j<6;j++){
  const z=(j%3-1)*6,y=H*(j+.62);
  box(s*4.2,(y+H*6)/2,z,.025,H*6-y,.025,gold);
  const ball=new T.Mesh(bush,leaf);ball.position.set(s*4.2,y,z);group.add(ball);
  box(s*4.2,y-.46,z,.86,.32,.86,gold)
 }
 goods.finish();
 const mesh=new T.InstancedMesh(cube,new T.MeshStandardMaterial({roughness:.55}),rows.length);
 rows.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c))});group.add(mesh);
 const glazing=new T.InstancedMesh(cube,new T.MeshStandardMaterial({color:glass,transparent:true,opacity:.34,roughness:.15,depthWrite:false}),panes.length);
 panes.forEach(([m],i)=>glazing.setMatrixAt(i,m));group.add(glazing);
 const belts=new T.InstancedMesh(cube,new T.MeshStandardMaterial(),steps.length*40);belts.frustumCulled=false;group.add(belts);
 for(let i=0;i<belts.count;i++)belts.setColorAt(i,new T.Color(i%4?0x747e82:gold));
 for(let i=0;i<10;i++){const g=human.clone();people.push(g);group.add(g)}
 let f,ride,target;
 function reset(){f=1;ride=null;target=null}
 function shop(x,z){return units[f].find(a=>a.s*x>0&&Math.abs(z-a.z)<a.w-.24)}
 function blocked(x,z){
  if((f===3||f===4)&&z< -14.45&&(Math.abs(Math.abs(x)-7)<2||Math.abs(x)<10&&Math.abs(Math.abs(x)%4-2)<.4))return true;
  if(ride||Math.abs(z)>16.45||Math.abs(x)>17.2)return true;
  if(Math.abs(z)<9&&Math.abs(x)<6.25)return true;
  if(Math.abs(x)<11.6)return false;
  const a=shop(x,z);return !a||Math.abs(z-a.z)>(Math.abs(x)<12.55?1.01:.92)
 }
 function step(p){
  if(!ride){
   p.y=f*H;const d=Math.sign(p.z);
   if(Math.abs(p.z)>9.15||Math.abs(p.x+d*1.27)>.78||!levels[f+d])return;
   ride={d,t:0,x:p.x}
  }
  const {d,x}=ride,t=ride.t=Math.min(1,ride.t+1/300);
  p.x=T.MathUtils.lerp(x,-d*1.27,Math.min(1,t*10));p.z=d*(9.15-19.55*t);p.y=H*(f+d*T.MathUtils.clamp((9-d*p.z)/18,0,1));
  if(t===1){f+=d;ride=null}
 }
 function tick(p,t){
  steps.forEach(([x,y,d],i)=>{for(let j=0;j<40;j++){
   const u=((j+d*t*8)%40+40)%40/40;
   pose.position.set(x,y+u*H-.09,9-18*u);pose.rotation.set(0,0,0);pose.scale.set(1.97,.18,.46);pose.updateMatrix();belts.setMatrixAt(i*40+j,pose.matrix)
  }});belts.instanceMatrix.needsUpdate=true;
  people.forEach((g,i)=>{const a=t*.23+i*2;g.position.set((i%2?1:-1)*(7.3+i%3*1.3),f*H,14*Math.sin(a));g.rotation.y=Math.cos(a)>0?0:Math.PI});
  return [levels[f],Math.abs(p.x)>12.25?shop(p.x,p.z)?.i??-1:-1]
 }
 function tip(p){
  if(ride)return '乘梯中   →   '+levels[f+ride.d];
  if(target?.exit&&f===1&&p.z>14.8&&Math.abs(p.x)<2.6)return 'F 推门回到街道';
  if(target?.exit&&f===1)return '南侧出口 ↓  ·  '+Math.ceil(Math.hypot(p.x,16-p.z))+' m  ·  靠近后按 F';
  const dest=target?.f??f;
  const a=dest===f?target?.unit:null;
  const d=dest===f?(f===5||f>0&&p.z<0?-1:1):Math.sign(dest-f);
  const exit=dest===f&&!a&&f===1&&p.z>14.85&&Math.abs(p.x)<2.6;
  if(exit)return 'F 推门回到街道';
  const x=a?a.s*12:-d*1.27,z=a?a.z:d*9;
  return (a?a.name:(d>0?'上行':'下行')+'扶梯 → '+levels[f+d])+'  ·  '+Math.ceil(Math.hypot(x-p.x,z-p.z))+' m  ·  '+(Math.abs(x-p.x)>1?(x>p.x?'东':'西'):'')+(Math.abs(z-p.z)>1?(z>p.z?'南':'北'):'')+'   |   E 导览'
 }
 return {group,reset,step,blocked,tick,tip,setFloor(l){const i=levels.indexOf(l);if(i>=0){f=i;ride=null;target=null}},mark(l,i){target={exit:l==="L1"&&i===undefined,f:levels.indexOf(l),unit:units[levels.indexOf(l)].find(a=>a.i===i)}},get riding(){return !!ride}}
}
