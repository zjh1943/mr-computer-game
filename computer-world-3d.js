/* Three-dimensional landscape for the Computer home scene. */
export function createComputerLandscape(THREE) {
  const canvas=document.createElement('canvas');
  canvas.className='computer-landscape-canvas';
  canvas.setAttribute('aria-hidden','true');
  document.body.prepend(canvas);
  let renderer;
  try {
    renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
  } catch(error) {
    canvas.remove();
    return {draw(){},dispose(){}};
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.2;
  const scene=new THREE.Scene();
  const camera=new THREE.OrthographicCamera(-8,8,4,-4,.1,80);
  camera.position.set(0,0,25);
  camera.lookAt(0,0,0);
  const skyLight=new THREE.HemisphereLight(0xd8eeff,0x667044,2);
  scene.add(skyLight);
  const sunLight=new THREE.DirectionalLight(0xffebc5,2.6);
  sunLight.position.set(-7,9,10);scene.add(sunLight);
  const fill=new THREE.DirectionalLight(0x83bcff,.7);
  fill.position.set(6,4,5);scene.add(fill);
  const landscape=new THREE.Group();scene.add(landscape);
  const props=new THREE.Group();scene.add(props);
  const actors=new THREE.Group();scene.add(actors);
  const actorMap=new Map(), textureCache=new Map(), textureLoader=new THREE.TextureLoader();
  const reliefCache=new Map();
  function reliefGeometry(texture) {
    if(reliefCache.has(texture))return reliefCache.get(texture);
    const n=96, surface=document.createElement('canvas');
    surface.width=n;surface.height=n;
    const ctx=surface.getContext('2d',{willReadFrequently:true});
    let pixels;
    try {
      ctx.drawImage(texture.image,0,0,n,n);
      pixels=ctx.getImageData(0,0,n,n).data;
    } catch {
      reliefCache.set(texture,spritePlane);return spritePlane;
    }
    const dist=new Float32Array(n*n);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const i=y*n+x;
      dist[i]=(x===0||y===0||x===n-1||y===n-1||pixels[i*4+3]<100)?0:200;
    }
    for(let y=1;y<n;y++)for(let x=1;x<n-1;x++){
      const i=y*n+x;dist[i]=Math.min(dist[i],dist[i-1]+1,dist[i-n]+1,dist[i-n-1]+1.414,dist[i-n+1]+1.414);
    }
    for(let y=n-2;y>=0;y--)for(let x=n-2;x>0;x--){
      const i=y*n+x;dist[i]=Math.min(dist[i],dist[i+1]+1,dist[i+n]+1,dist[i+n+1]+1.414,dist[i+n-1]+1.414);
    }
    const geo=new THREE.PlaneGeometry(1,1,n-1,n-1), pos=geo.attributes.position;
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const i=y*n+x;
      pos.setZ(i,Math.min(dist[i]/12,1)*.13);
    }
    pos.needsUpdate=true;geo.computeVertexNormals();
    reliefCache.set(texture,geo);return geo;
  }
  function actorTexture(url) {
    if(!textureCache.has(url)) {
      const entry={texture:null,failed:false};
      textureCache.set(url,entry);
      textureLoader.load(url,texture=>{
        texture.colorSpace=THREE.SRGBColorSpace;entry.texture=texture;
      },undefined,()=>{entry.failed=true;});
    }
    return textureCache.get(url).texture;
  }
  const spritePlane=new THREE.PlaneGeometry(1,1);
  function updateActors(w,h) {
    const nodes=[...document.querySelectorAll('.beat-runner')];
    for(const [el,item] of actorMap) if(!nodes.includes(el)) {
      actors.remove(item.group);el.classList.remove('runner-3d-ready');
      item.materials.forEach(m=>m.dispose());actorMap.delete(el);
    }
    const unit=8/h;
    for(const el of nodes) {
      const bg=getComputedStyle(el).backgroundImage;
      const url=bg.match(/^url\(["']?(.*?)["']?\)$/)?.[1];
      if(!url) {el.classList.remove('runner-3d-ready');continue;}
      const texture=actorTexture(url);
      if(!texture)continue;
      let item=actorMap.get(el);
      if(!item) {
        const group=new THREE.Group(), materials=[];
        for(let i=0;i<5;i++) {
          const m=new THREE.MeshStandardMaterial({map:texture,alphaTest:.38,roughness:.72,side:THREE.DoubleSide,color:i===4?0xffffff:0x8c9aab});
          materials.push(m);
          const layer=new THREE.Mesh(spritePlane,m);
          if(i===4) layer.geometry=reliefGeometry(texture);
          layer.position.set((i-4)*.012,0,(i-4)*.025);group.add(layer);
        }
        actors.add(group);item={group,materials,url};actorMap.set(el,item);
      }
      if(item.url!==url) {
        item.materials.forEach(m=>{m.map=texture;m.needsUpdate=true;});item.url=url;
        item.group.children[4].geometry=reliefGeometry(texture);
      }
      const r=el.getBoundingClientRect(), iw=texture.image.width, ih=texture.image.height;
      if(!r.width||!r.height||!iw||!ih)continue;
      const scale=Math.min(r.width/iw,r.height/ih), sw=iw*scale, sh=ih*scale;
      item.group.position.set((r.left+r.width/2-w/2)*unit,(h/2-r.bottom+sh/2)*unit,-2);
      item.group.scale.set(sw*unit,sh*unit,1);
      el.classList.add('runner-3d-ready');
    }
  }
  const sphere=new THREE.SphereGeometry(1,40,24);
  const box=new THREE.BoxGeometry(1,1,1);
  const materials=new Map();
  function mat(color,roughness=.7,emissive=0) {
    const key=[color,roughness,emissive].join(',');
    if(!materials.has(key)) materials.set(key,new THREE.MeshStandardMaterial({color,roughness,emissive}));
    return materials.get(key);
  }
  function add(geo,material,x,y,z,sx,sy,sz,parent=landscape) {
    const m=new THREE.Mesh(geo,material);
    m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;
  }
  const clouds=[];
  let sunGroup, ground;
  let lastW=0,lastH=0,lastState='',lastDraw=0;
  let lastProps=0, propItems=[];
  const shadowMat=new THREE.MeshBasicMaterial({color:0x254018,transparent:true,opacity:.24,depthWrite:false});
  function makeProp(kind,night) {
    const g=new THREE.Group();
    const part=(geo,material,x,y,z,a=1,b=1,c=1)=>{
      const m=new THREE.Mesh(geo,material);
      m.position.set(x,y,z);m.scale.set(a,b,c);g.add(m);return m;
    };
    part(sphere,shadowMat,.08,-.02,-.25,.72,.075,.18);
    if(kind==='house') {
      const wall=mat(night?0x71567a:0xf1bc68), roof=mat(night?0x84465c:0xd95e42);
      part(box,wall,0,.34,0,.92,.68,.65);
      const shape=new THREE.Shape();
      shape.moveTo(-.61,.66);shape.lineTo(.61,.66);shape.lineTo(0,1.13);shape.closePath();
      const geo=new THREE.ExtrudeGeometry(shape,{depth:.84,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:2});
      geo.translate(0,0,-.42);
      part(geo,roof,0,0,0);
      part(box,mat(0x764829),.21,.22,.334,.22,.44,.045);
      part(box,mat(night?0xffdf73:0x96d9ee,.28,night?0x4b3007:0),-.23,.39,.338,.25,.24,.045);
    } else {
      part(box,mat(0x82501f),0,.29,0,.19,.58,.19);
      const leaf=mat(night?0x28522c:0x31a63a);
      part(sphere,leaf,0,.76,0,.38,.44,.32);
      part(sphere,leaf,-.25,.63,.01,.26,.28,.25);
      part(sphere,leaf,.25,.64,.01,.27,.29,.25);
    }
    return g;
  }
  function updateProps(w,h,night) {
    const nodes=[...document.querySelectorAll('.lawn-home,.tree')].filter(el=>el.getBoundingClientRect().width>0);
    if(nodes.length!==propItems.length || nodes.some((el,i)=>propItems[i]?.el!==el || propItems[i]?.night!==night)) {
      props.clear();propItems=nodes.map(el=>{
        const kind=el.classList.contains('lawn-home')?'house':'tree';
        const g=makeProp(kind,night);props.add(g);return {el,g,kind,night};
      });
    }
    const unit=8/h;
    for(const {el,g,kind} of propItems) {
      const r=el.getBoundingClientRect();
      const size=kind==='house'?r.width*.96:r.width*1.12;
      g.position.set((r.left+r.width/2-w/2)*unit,(h/2-r.bottom)*unit,-3);
      g.scale.setScalar(size*unit);
      g.rotation.order='YXZ';g.rotation.y=-.42;g.rotation.x=.10;
    }
  }
  function rebuild(w,h,state) {
    landscape.clear();clouds.length=0;
    const half=4*w/h, night=state.includes('night-mode'), snow=state.includes('weather-snow'), wet=state.includes('weather-rain');
    skyLight.intensity=night?.8:2;
    sunLight.intensity=night?1.1:2.6;
    sunLight.color.set(night?0x9db9ff:0xffebc5);
    camera.left=-half;camera.right=half;camera.updateProjectionMatrix();
    const far=mat(snow?0xc4dce1:night?0x355346:0x5c9956);
    const hill=mat(snow?0xe3f2f6:night?0x456743:0x73b84c);
    const turf=mat(snow?0xe4f1ff:wet?0x559555:night?0x34582c:0x65ac38);
    add(sphere,far,-half*.6,-3.15,-12,half*1.15,2.4,2);
    add(sphere,far,half*.72,-3.4,-13,half*1.18,2.6,2);
    add(sphere,hill,-half*.85,-3.3,-9,half*1.22,2.25,2);
    add(sphere,hill,half*.72,-3.6,-8.8,half*1.2,2.55,2);
    ground=add(box,turf,0,-3.12,-7,half*2.3,4.15,1);
    // Small tufts catch the same light as the hills.
    const bladeGeo=new THREE.ConeGeometry(1,1,3);
    const tufts=new THREE.InstancedMesh(bladeGeo,mat(snow?0xeaf8ff:night?0x416735:0x71b841),Math.min(1600,Math.max(400,Math.round(half*115))));
    const dummy=new THREE.Object3D();
    let seed=1907;
    function rand(){seed=(seed*16807)%2147483647;return (seed-1)/2147483646;}
    for(let i=0;i<tufts.count;i++){
      const x=(rand()*2-1)*half,y=-1.12-rand()*2.95;
      const size=.014+rand()*.035;
      dummy.position.set(x,y,-6.45+rand()*.03);
      dummy.scale.set(size*.35,size*(1+rand()),size*.35);
      dummy.rotation.z=(rand()-.5)*.6;dummy.updateMatrix();tufts.setMatrixAt(i,dummy.matrix);
    }
    landscape.add(tufts);
    const cloudMat=mat(night?0x8496bc:0xe5f3ff);
    for(const [rx,y,scale] of [[-.08,2.75,.75],[.30,2.4,.72],[.72,3.1,1.0],[-.84,1.65,.65]]) {
      const cloud=new THREE.Group();
      cloud.position.set(rx*half*2,y,-10);cloud.scale.setScalar(scale);
      add(sphere,cloudMat,0,0,0,1.1,.23,.4,cloud);
      add(sphere,cloudMat,-.46,.16,0,.42,.37,.38,cloud);
      add(sphere,cloudMat,.05,.24,0,.52,.46,.42,cloud);
      add(sphere,cloudMat,.57,.11,0,.38,.29,.33,cloud);
      landscape.add(cloud);clouds.push({cloud,x:cloud.position.x});
    }
    sunGroup=new THREE.Group();landscape.add(sunGroup);
    sunGroup.position.set(-half*.73,2.15,-8);
    const sunMat=mat(night?0xdce8ff:0xffc54a,.45,night?0x18243a:0x392000);
    add(sphere,sunMat,0,0,0,.47,.47,.47,sunGroup);
    if(!night) {
      const ray=new THREE.ConeGeometry(.105,.37,12);
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        const m=add(ray,sunMat,Math.sin(a)*.61,Math.cos(a)*.61,-.05,1,1,1,sunGroup);
        m.rotation.z=-a;
      }
    }
    const ink=mat(0x302819);
    for(const x of [-.15,.15]) add(sphere,ink,x,.07,.433,.05,.082,.035,sunGroup);
    const smile=new THREE.TorusGeometry(.13,.018,8,24,Math.PI);
    const mouth=add(smile,ink,0,-.09,.43,1,1,1,sunGroup);mouth.rotation.z=Math.PI;
    renderer.setSize(w,h,false);
  }
  function draw(time) {
    if(document.body.classList.contains('home-mode')) {canvas.style.visibility='hidden';return;}
    canvas.style.visibility='visible';
    const w=innerWidth,h=innerHeight;
    if(!w||!h)return;
    const state=[...document.body.classList].filter(c=>/night-mode|weather-/.test(c)).sort().join(' ');
    if(w!==lastW||h!==lastH||state!==lastState) {
      rebuild(w,h,state);lastW=w;lastH=h;lastState=state;lastDraw=0;
    }
    if(time-lastDraw<42)return;
    lastDraw=time;
    if(time-lastProps>250 || !propItems.length) {
      updateProps(w,h,state.includes('night-mode'));lastProps=time;
    }
    updateActors(w,h);
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      clouds.forEach(({cloud,x},i)=>{cloud.position.x=x+Math.sin(time*.00012+i)*.16;});
    }
    renderer.render(scene,camera);
  }
  return {draw,dispose(){
    for(const [el,item] of actorMap){el.classList.remove('runner-3d-ready');item.materials.forEach(m=>m.dispose());}
    for(const entry of textureCache.values())entry.texture?.dispose();
    for(const geo of reliefCache.values())if(geo!==spritePlane)geo.dispose();
    renderer.dispose();canvas.remove();
  }};
}
