/* Interactive CSS 3D enclosure for the Computer home screen. */
(()=>{
 const shell=document.querySelector('.computer-shell');if(!shell)return;
 const bezel=shell.querySelector('.screen-bezel');if(!bezel)return;
 const case3d=document.createElement('div');case3d.className='computer-orbit-case';case3d.setAttribute('aria-hidden','true');
 for(const side of ['front','back','left','right','top','bottom']){let face=document.createElement('div');face.className='computer-orbit-face orbit-'+side;if(side==='back')face.innerHTML='<i class="orbit-vents"></i><i class="orbit-ports"></i>';case3d.append(face);}
 shell.prepend(case3d);
 const controls=document.createElement('div');controls.className='computer-orbit-controls';controls.hidden=true;
 controls.innerHTML='<span>拖动机身旋转查看</span><button type="button">恢复正面</button>';shell.parentElement.append(controls);
 let enabled=false,yaw=0,pitch=0,pointer=null;
 function layout(){if(!enabled)return;let x=bezel.offsetLeft,y=bezel.offsetTop,w=bezel.offsetWidth,h=bezel.offsetHeight,d=Math.round(w*.48);if(!w||!h)return;
  Object.assign(case3d.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});case3d.style.setProperty('--depth',d+'px');
 }
 function draw(){shell.style.setProperty('--orbit-y',yaw+'deg');shell.style.setProperty('--orbit-x',pitch+'deg');}
 function reset(){yaw=0;pitch=0;draw();}
 function sync(){enabled=document.body.dataset.computerVersion==='threeD';shell.classList.toggle('computer-orbit-enabled',enabled);controls.hidden=!enabled;pointer=null;if(enabled){reset();requestAnimationFrame(layout);}else{shell.style.removeProperty('--orbit-y');shell.style.removeProperty('--orbit-x');}}
 controls.querySelector('button').onclick=reset;
 function begin(e){
  if(!enabled||e.button!==0||e.target.closest('.mood-panel,button,input,select,a,.hat-assembly,.back-plug'))return;
  e.preventDefault();e.stopImmediatePropagation();pointer={id:e.pointerId,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId);
 }
 function move(e){if(!pointer||pointer.id!==e.pointerId)return;e.stopImmediatePropagation();yaw+=(e.clientX-pointer.x)*.65;pitch=Math.max(-65,Math.min(65,pitch-(e.clientY-pointer.y)*.5));pointer.x=e.clientX;pointer.y=e.clientY;draw();}
 function end(e){if(pointer?.id===e.pointerId){pointer=null;e.stopImmediatePropagation();}}
 for(const target of [shell,controls]){
  target.addEventListener('pointerdown',begin,true);target.addEventListener('pointermove',move,true);
  for(const event of ['pointerup','pointercancel','lostpointercapture'])target.addEventListener(event,end,true);
 }
 new ResizeObserver(layout).observe(bezel);window.addEventListener('resize',layout);
 window.addEventListener('mr-computer-settings-change',sync);sync();
})();
