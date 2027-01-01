/* Lit, interactive 3D computer. The live screen remains accessible HTML. */
(() => {
  const shell = document.querySelector('.computer-shell');
  const bezel = shell?.querySelector('.screen-bezel');
  const panel = shell?.querySelector('.mood-panel');
  if (!shell || !bezel || !panel) return;

  const caption = document.createElement('div');
  caption.className = 'computer-idle-caption';
  caption.textContent = '♪ FUN time ♪';
  panel.append(caption); 
  let captionIndex=0; 
  const captions=['♪ FUN time ♪','你好，我是电脑先生。','♫ ♪ ♫','电脑先生 · 在线']; 
  setInterval(()=>{if(document.hidden)return;captionIndex=(captionIndex+1)%captions.length;caption.textContent=captions[captionIndex];},7000);

  const canvas = document.createElement('canvas');
  canvas.className = 'computer-lit-canvas';
  canvas.setAttribute('aria-label', '可拖动旋转的电脑先生三维模型');
  shell.prepend(canvas);
  const controls = document.createElement('div');
  controls.className = 'computer-orbit-controls';
  controls.hidden = true;
  controls.innerHTML = '<span>拖动机身旋转查看</span><button type="button">恢复正面</button>';
  shell.parentElement.append(controls);
  let enabled = false, scene3d = null, landscape = null, loading = false, yaw = 0, pitch = 0, pointer = null, frame = 0;

  function solveProjection(points, w, h) {
    const source = [[0,0],[w,0],[w,h],[0,h]], rows = [];
    source.forEach(([x,y],i) => {
      const [u,v] = points[i];
      rows.push([x,y,1,0,0,0,-u*x,-u*y,u], [0,0,0,x,y,1,-v*x,-v*y,v]);
    });
    for (let c=0;c<8;c++) {
      let p=c;
      for (let r=c+1;r<8;r++) if (Math.abs(rows[r][c])>Math.abs(rows[p][c])) p=r;
      if (Math.abs(rows[p][c])<1e-8) return null;
      [rows[c],rows[p]]=[rows[p],rows[c]];
      const n=rows[c][c];
      for (let k=c;k<9;k++) rows[c][k]/=n;
      for (let r=0;r<8;r++) if(r!==c) {
        const f=rows[r][c];
        for(let k=c;k<9;k++) rows[r][k]-=f*rows[c][k];
      }
    }
    const [a,b,c,d,e,f,g,j]=rows.map(row=>row[8]);
    return 'matrix3d('+[a,d,0,g,b,e,0,j,0,0,1,0,c,f,0,1].join(',')+')';
  }

  function build(THREE) {
    const renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.25;
    const scene=new THREE.Scene();
    const camera=new THREE.PerspectiveCamera(38,1,.1,50);
    camera.position.set(0,1.05,7.8);
    camera.lookAt(0,0,0);
    scene.add(new THREE.HemisphereLight(0xe0f2ff,0x937c75,2.0));
    const key=new THREE.DirectionalLight(0xffe9cf,3.2);
    key.position.set(3,6,5); key.castShadow=true;
    key.shadow.mapSize.set(1024,1024);
    Object.assign(key.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.5,far:25});
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias=-.0004; key.shadow.normalBias=.025;
    scene.add(key);
    const rim=new THREE.DirectionalLight(0x75baff,2.5);
    rim.position.set(-4,2,-3);scene.add(rim);
    const group=new THREE.Group();scene.add(group);
    const material=(color,metalness=0,roughness=.45)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
    const silver=material(0xbccbd4,.42,.3), edge=material(0x778c9d,.48,.32);
    const dark=material(0x192735,.25,.38), black=material(0x101820,.12,.46);
    const blue=material(0x319dc9,.35,.28), gold=material(0xf3bb44,.32,.32);
    function mesh(geo,mat,x,y,z,parent=group) {
      const m=new THREE.Mesh(geo,mat);
      m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
    }
    function rounded(w,h,d,r,mat,x,y,z,parent=group) {
      const b=Math.min(r*.45,d*.2), X=w/2-b,Y=h/2-b,R=Math.max(.01,r-b);
      const s=new THREE.Shape();
      s.moveTo(-X+R,-Y);s.lineTo(X-R,-Y);s.quadraticCurveTo(X,-Y,X,-Y+R);
      s.lineTo(X,Y-R);s.quadraticCurveTo(X,Y,X-R,Y);
      s.lineTo(-X+R,Y);s.quadraticCurveTo(-X,Y,-X,Y-R);
      s.lineTo(-X,-Y+R);s.quadraticCurveTo(-X,-Y,-X+R,-Y);
      const geo=new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:4,steps:1,curveSegments:12});
      geo.translate(0,0,-d/2+b);
      return mesh(geo,mat,x,y,z,parent);
    }
    function cylinder(r1,r2,h,mat,x,y,z,parent=group) {
      return mesh(new THREE.CylinderGeometry(r1,r2,h,48),mat,x,y,z,parent);
    }
    rounded(3.48,2.94,1.32,.27,silver,0,.12,0);
    rounded(3.32,2.78,.13,.22,edge,0,.12,.65);
    rounded(2.76,2.60,.12,.20,dark,0,.12,.73);
    rounded(2.56,2.40,.055,.15,black,0,.12,.805);
    for(const x of [-1.53,1.53]) {
      for(const y of [-.43,.12,.67]) {
        const ring=cylinder(.105,.105,.07,edge,x,y,.73);
        ring.rotation.x=Math.PI/2;
        const cone=cylinder(.076,.076,.075,black,x,y,.77);
        cone.rotation.x=Math.PI/2;
      }
    }
    for(let i=0;i<9;i++) {
      rounded(1.9,.055,.035,.02,dark,0,.94-i*.18,-.68);
    }
    for(const x of [-1.05,1.05]) {
      rounded(.26,.18,.045,.045,black,x,-.82,-.69);
    }
    for(const x of [-1.72,1.72]) for(let i=0;i<5;i++) {
      rounded(.035,.065,.64,.02,edge,x,.65-i*.23,0);
    }
    cylinder(.22,.27,.68,edge,0,-1.58,0);
    cylinder(.91,1.04,.15,edge,0,-1.99,0);
    cylinder(.87,.92,.08,silver,0,-1.89,0);
    const hat=new THREE.Group();group.add(hat);hat.position.set(0,1.61,0);
    cylinder(.72,.76,.095,gold,0,0,0,hat);
    const cap=mesh(new THREE.SphereGeometry(.57,40,22,0,Math.PI*2,0,Math.PI/2),blue,0,.03,0,hat);
    cap.scale.y=.72;
    cylinder(.055,.055,.36,edge,0,.49,0,hat);
    const rotor=new THREE.Group();hat.add(rotor);rotor.position.y=.68;
    cylinder(.105,.105,.09,gold,0,0,0,rotor);
    const blade=rounded(1.43,.055,.16,.06,gold,0,0,0,rotor);
    blade.rotation.y=.18;
    const floor=mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({opacity:.32}),0,-2.08,0,scene);
    floor.rotation.x=-Math.PI/2;floor.castShadow=false;
    const screenCorners=[[-1.265,1.305,.84],[1.265,1.305,.84],[1.265,-1.065,.84],[-1.265,-1.065,.84]].map(v=>new THREE.Vector3(...v));
    return {THREE,renderer,scene,camera,group,rotor,screenCorners};
  }

  function render() {
    if(!enabled || !scene3d) return;
    landscape?.draw(performance.now());
    const {THREE,renderer,scene,camera,group,rotor,screenCorners}=scene3d;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(w && h) {
      if(canvas.width!==Math.round(w*renderer.getPixelRatio()) || canvas.height!==Math.round(h*renderer.getPixelRatio())) {
        renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
      }
      group.rotation.order='YXZ';
      group.rotation.y=yaw*Math.PI/180;
      group.rotation.x=pitch*Math.PI/180;
      rotor.rotation.y=performance.now()*.0015;
      group.updateMatrixWorld(true);camera.updateMatrixWorld();
      const normal=new THREE.Vector3(0,0,1).transformDirection(group.matrixWorld);
      const toCamera=camera.position.clone().sub(new THREE.Vector3(0,.12,.84).applyMatrix4(group.matrixWorld)).normalize();
      const visible=normal.dot(toCamera)>.08;
      const points=screenCorners.map(v=>{
        const p=v.clone().applyMatrix4(group.matrixWorld).project(camera);
        return [(p.x+1)*w/2,(1-p.y)*h/2];
      });
      const transform=solveProjection(points,202,190);
      bezel.style.visibility=visible && transform ? 'visible' : 'hidden';
      if(transform) bezel.style.transform=transform;
      renderer.render(scene,camera);
    }
    frame=requestAnimationFrame(render);
  }
  async function start() {
    if(!scene3d && !loading) {
      loading=true;
      try {
        const THREE=await import('./rhythm-world/vendor/three.module.min.js');
        scene3d=build(THREE); 
        const {createComputerLandscape}=await import('./computer-world-3d.js?v=20261226-lit'); 
        landscape=createComputerLandscape(THREE);
      } catch(error) {
        shell.classList.add('computer-3d-unavailable');
        console.warn('3D computer could not start',error);
      } finally {loading=false;}
    }
    if(enabled && scene3d && !landscape && !loading) { import('./computer-world-3d.js?v=20261226-lit').then(({createComputerLandscape})=>{if(enabled&&!landscape) landscape=createComputerLandscape(scene3d.THREE);}).catch(()=>{}); } 
    if(enabled && scene3d && !frame) frame=requestAnimationFrame(render);
    else if(enabled && !scene3d && !loading) controls.hidden=true;
  }
  function reset(){yaw=0;pitch=0;}
  function sync(){
    const next=document.body.dataset.computerVersion==='threeD';
    if(next===enabled) return;
    enabled=next;pointer=null;controls.hidden=!enabled;
    shell.classList.toggle('computer-orbit-enabled',enabled);
    if(enabled){reset();start();}
    else {
      cancelAnimationFrame(frame);frame=0; if(landscape) landscape.dispose();landscape=null;
      bezel.style.removeProperty('transform');bezel.style.removeProperty('visibility');
    }
  }
  controls.querySelector('button').onclick=reset;
  function down(e) {
    if(!enabled || e.button!==0 || e.target.closest('button,input,select,a,.mood-panel')) return;
    if(!e.target.closest('.computer-lit-canvas,.computer-orbit-controls')) return;
    e.preventDefault();e.stopImmediatePropagation();
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e) {
    if(!pointer || pointer.id!==e.pointerId) return;
    e.stopImmediatePropagation();
    yaw+=(e.clientX-pointer.x)*.65;pitch=Math.max(-65,Math.min(65,pitch-(e.clientY-pointer.y)*.5));
    pointer.x=e.clientX;pointer.y=e.clientY;
  }
  function end(e){if(pointer?.id===e.pointerId){pointer=null;e.stopImmediatePropagation();}}
  for(const target of [shell,controls]) {
    target.addEventListener('pointerdown',down,true);
    target.addEventListener('pointermove',move,true);
    for(const event of ['pointerup','pointercancel','lostpointercapture']) target.addEventListener(event,end,true);
  }
  window.addEventListener('mr-computer-settings-change',sync);
  sync();
})();




