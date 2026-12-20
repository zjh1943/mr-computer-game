/* Local camera foot controls. No recorded game footage is used. */
(()=>{
 const colors=['#d57ef4','#52e3ef','#9bec60','#ff798e'],arrows=['←','↓','↑','→'];
 const isFlat=(beta,gamma)=>Number.isFinite(beta)&&Number.isFinite(gamma)&&Math.abs(beta)<25&&Math.abs(gamma)<25;
 const canConfigure=(layout,flat)=>layout==='desktop'||!!flat;
 function floorMap(corners,targets=[[0,0],[1,0],[1,1],[0,1]]){
  if(corners?.length!==4||corners.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))return null;
  let sign=0;for(let i=0;i<4;i++){const a=corners[i],b=corners[(i+1)%4],c=corners[(i+2)%4],cross=(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x);if(Math.abs(cross)<.0001||sign&&Math.sign(cross)!==sign)return null;sign=Math.sign(cross);}
  const matrix=[];
  corners.forEach(({x,y},i)=>{const [u,v]=targets[i];matrix.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]);});
  for(let col=0;col<8;col++){let pivot=col;for(let row=col+1;row<8;row++)if(Math.abs(matrix[row][col])>Math.abs(matrix[pivot][col]))pivot=row;if(Math.abs(matrix[pivot][col])<1e-9)return null;[matrix[col],matrix[pivot]]=[matrix[pivot],matrix[col]];const divisor=matrix[col][col];for(let j=col;j<=8;j++)matrix[col][j]/=divisor;for(let row=0;row<8;row++){if(row===col)continue;const factor=matrix[row][col];for(let j=col;j<=8;j++)matrix[row][j]-=factor*matrix[col][j];}}
  const h=matrix.map(row=>row[8]);return ({x,y})=>{const d=h[6]*x+h[7]*y+1;return {x:(h[0]*x+h[1]*y+h[2])/d,y:(h[3]*x+h[4]*y+h[5])/d};};
 }
 function floorPoint(corners,p){if(!floorMap(corners))return null;const inverse=floorMap([{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:1}],corners.map(p=>[p.x,p.y]));return inverse?.(p)||null;}
 function cameraRect(w,h,videoWidth,videoHeight){
  const boxWidth=w*.52,scale=Math.min(boxWidth/(videoWidth||640),h/(videoHeight||480));
  const width=(videoWidth||640)*scale,height=(videoHeight||480)*scale;
  return {x:(w-width)/2,y:(h-height)/2,width,height};
 }
 function cameraFloorPoint(corners,p,rect){
  const q=floorPoint(corners,p);return q?{x:rect.x+q.x*rect.width,y:rect.y+q.y*rect.height}:null;
 }
 const floorPlaying=state=>!!state.running&&Number.isFinite(state.time)&&state.time>=0;
 const floorNotes=state=>state.right||[];
 const noteVisible=(note,time,hitWindow=.25)=>!(note.done&&!note.headHit)&&note.time-time<=1.65&&(note.headHit?time<=note.time+(note.hold||0):note.time-time>=-hitWindow);
 function laneAt(p){if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>1||p.y<0||p.y>1)return null;return Math.min(3,Math.floor(p.x*4));}
 function groundCoverage(frame,corners){if(!frame?.mask||!frame.width||!frame.height)return 0;const map=floorMap(corners?.length===4?corners:[{x:0,y:.45},{x:1,y:.45},{x:1,y:1},{x:0,y:1}]);if(!map)return 0;let total=0,ground=0;const stride=Math.max(1,Math.floor(Math.min(frame.width,frame.height)/96));for(let y=0;y<frame.height;y+=stride)for(let x=0;x<frame.width;x+=stride){const p=map({x:(x+.5)/frame.width,y:(y+.5)/frame.height});if(laneAt(p)===null)continue;total++;if(frame.mask[y*frame.width+x])ground++;}return total?ground/total:0;}
 const inferredFootFloor=feet=>feet?.length===2&&feet.every(p=>p.estimated&&Number.isFinite(p.x)&&p.y>=.88&&p.y<1);
 function floorGroundReady(frame,corners,feet){return groundCoverage(frame,corners)>=.25||inferredFootFloor(feet);}
 function autoFloorCorners(frame,feet){
  if(feet?.length!==2||feet.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.y<.52||p.y>.99))return null;
  const top=Math.max(.42,Math.min(...feet.map(p=>p.y))-.18);
  const corners=[{x:.12,y:top},{x:.88,y:top},{x:.99,y:1},{x:.01,y:1}],map=floorMap(corners);
  if(!map||feet.some(p=>laneAt(map(p))===null)||!floorGroundReady(frame,corners,feet))return null;
  return corners;
 }
 function footPoints(landmarks,world=null){
  const valid=p=>p&&[p.x,p.y,p.z].every(Number.isFinite),mid=(a,b)=>valid(a)&&valid(b)?[(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2]:null,hip=mid(world?.[23],world?.[24]),shoulder=mid(world?.[11],world?.[12]);let down=null;
  if(hip&&shoulder){const axis=hip.map((v,i)=>v-shoulder[i]),length=Math.hypot(...axis);if(length>.05)down=axis.map(v=>v/length);}
  const visible=(i,threshold)=>landmarks?.[i]&&Number.isFinite(landmarks[i].x)&&Number.isFinite(landmarks[i].y)&&(landmarks[i].visibility??0)>=threshold;
  return [[27,29,31],[28,30,32]].flatMap((indices,id)=>{
   const ids=indices.filter(i=>visible(i,.6));
   let p,worldFoot;
   if(ids.length>=2){
    p={id,x:ids.reduce((s,i)=>s+landmarks[i].x,0)/ids.length,y:ids.reduce((s,i)=>s+landmarks[i].y,0)/ids.length};
    if(ids.every(i=>valid(world?.[i])))worldFoot=['x','y','z'].map(key=>ids.reduce((s,i)=>s+world[i][key],0)/ids.length);
   }else{
    const ankle=27+id,knee=25+id,hipIndex=23+id;
    let from,to,scale;
    if(visible(ankle,.4)){
     from=visible(knee,.4)?knee:null;to=ankle;scale=.1;
    }else if(visible(knee,.55)&&visible(hipIndex,.55)){
     from=hipIndex;to=knee;scale=1;
    }else if(visible(knee,.55)&&landmarks[knee].y>=.62){
     from=null;to=knee;scale=0;
    }else return [];
    const a=from===null?landmarks[to]:landmarks[from],b=landmarks[to];
    const x=b.x+(b.x-a.x)*scale,y=b.y+(b.y-a.y)*scale+(to===knee&&from===null ? .22 : 0);
    if(x<0||x>1||y<0||y>1.35||(y>1&&b.y<.62))return [];
    p={id,x,y:Math.min(.99,y),estimated:true,motionY:y};
    if(y<=1&&from!==null&&valid(world?.[from])&&valid(world?.[to]))worldFoot=['x','y','z'].map(key=>world[to][key]+(world[to][key]-world[from][key])*scale);
   }
   if(hip&&down&&worldFoot){p.leg=worldFoot.map((v,i)=>v-hip[i]);p.down=down;}
   return [p];
  });
 }
 function legExtension(point,down){if(point.leg?.length!==3||down?.length!==3||![...point.leg,...down].every(Number.isFinite))return null;const value=point.leg.reduce((sum,v,i)=>sum+v*down[i],0);return value>.05?value:null;}
 function createFootContacts(){
  const states=new Map();
  return {
   calibrate(points,map){
    if(points.length!==2)return false;
    const measured=points.map((p,i)=>({id:p.id??i,p:map(p),source:p}));
    if(measured.some(({p})=>laneAt(p)===null))return false;
    states.clear();
    for(const {id,p,source}of measured)states.set(id,{baseline:p.y,motionBaseline:source.estimated&&source.motionY>=.95?source.motionY:null,lane:laneAt(p),grounded:true,armed:false,down:source.down,extension:legExtension(source,source.down)});
    return true;
   },
   reset(){states.clear();},
   invalidate(){for(const state of states.values()){state.grounded=false;state.armed=false;delete state.missingAt;}},
   update(points,map,now=0){
    const lanes=[],lifted=[],seen=new Set();
    for(const [i,p]of points.entries()){
     const id=p.id??i,state=states.get(id);if(!state)continue;seen.add(id);
     if(state.missingAt!==undefined){if(now-state.missingAt>=120){state.armed=false;state.grounded=false;}delete state.missingAt;}
     const uv=map(p),lane=laneAt(uv);
     const extension=legExtension(p,state.down),worldValid=extension!==null&&state.extension!==null;
     const legRaised=worldValid&&extension<state.extension-Math.max(.025,Math.min(.05,state.extension*.065));
     // Only a lift arms another press; standing and boundary jitter never do.
     const motionValid=state.motionBaseline!==null&&state.motionBaseline!==undefined&&p.estimated&&Number.isFinite(p.motionY);
     const raised=(motionValid?p.motionY<state.motionBaseline-.045:uv.y<state.baseline-.08)&&(!worldValid||legRaised);
     if(raised){if(state.grounded)lifted.push(state.lane);state.grounded=false;state.armed=true;continue;}
     if(lane===null){if(state.grounded)lifted.push(state.lane);state.grounded=false;state.armed=false;continue;}
     if(!state.grounded&&(motionValid?p.motionY<state.motionBaseline-.025:uv.y<state.baseline-.04)&&(!worldValid||legRaised))continue;
     if(state.grounded&&lane!==state.lane){lifted.push(state.lane);state.armed=false;}
     state.grounded=true;state.lane=lane;
     if(motionValid&&Math.abs(p.motionY-state.motionBaseline)<.025)state.motionBaseline=state.motionBaseline*.995+p.motionY*.005;
     if(worldValid){state.baseline=uv.y;if(extension>state.extension)state.extension=state.extension*.9+extension*.1;}
     if(Math.abs(uv.y-state.baseline)<.035)state.baseline=state.baseline*.995+uv.y*.005;
     if(state.armed)lanes.push(lane);
    }
    for(const [id,state]of states)if(!seen.has(id)){
     if(state.missingAt===undefined)state.missingAt=now;
     if(now-state.missingAt<120&&state.grounded&&state.armed)lanes.push(state.lane);
     else{state.armed=false;state.grounded=false;}
    }
    const grounded=[...new Set(lanes)];
    return {lanes:grounded.sort(),lifted:[...new Set(lifted)].filter(l=>!grounded.includes(l)).sort()};
   }
  };
 }
 function createMotionContacts(){
  let baseline=null,previous=null,width=0,height=0;
  const states=Array.from({length:4},()=>({since:null,settled:null,active:false}));
  function reset(){baseline=null;previous=null;states.forEach(s=>{s.since=s.settled=null;s.active=false;});}
  function update(frame,now){
   const empty={lanes:[],lifted:[]};
   if(!frame?.data||frame.data.length!==frame.width*frame.height)return empty;
   const {data}=frame;
   if(!baseline||width!==frame.width||height!==frame.height){reset();width=frame.width;height=frame.height;baseline=data.slice();previous=data.slice();return empty;}
   const indices=Array.from({length:4},()=>[]);
   for(let y=Math.floor(height*.65);y<height;y+=2)for(let x=0;x<width;x+=2)indices[Math.min(3,Math.floor(x*4/width))].push(y*width+x);
   const differences=indices.map(ids=>{let base=0,delta=0;for(const i of ids){base+=Math.abs(data[i]-baseline[i]);delta+=Math.abs(data[i]-previous[i]);}return {base:base/(ids.length||1),delta:delta/(ids.length||1)};});
   if(differences.filter(d=>d.base>=8).length>=3){const lifted=states.flatMap((s,i)=>s.active?[i]:[]);reset();baseline=data.slice();previous=data.slice();return {lanes:[],lifted};}
   const lanes=[],lifted=[];
   states.forEach((s,lane)=>{
    const d=differences[lane];
    if(s.active){
     if(d.delta<3){if(s.settled===null)s.settled=now;else if(now-s.settled>=250){s.active=false;s.since=s.settled=null;lifted.push(lane);for(const i of indices[lane])baseline[i]=data[i];}}
     else s.settled=null;
    }else if(d.base>=8){if(s.since===null)s.since=now;else if(now-s.since>=60){s.active=true;s.settled=d.delta<3?now:null;}}
    else{s.since=null;if(d.base<4)for(const i of indices[lane])baseline[i]=data[i];}
    if(s.active)lanes.push(lane);
   });
   previous=data.slice();return {lanes,lifted};
  }
  return {update,reset};
 }
 function createSteps(down,up){const held=new Set(),candidates=new Map(),missing=new Map();return {update(lanes,now,immediate=[]){const releases=new Set(immediate),current=new Set(lanes.filter(x=>Number.isInteger(x)&&x>=0&&x<4));for(const lane of current){missing.delete(lane);if(held.has(lane))continue;if(!candidates.has(lane))candidates.set(lane,now);else if(now-candidates.get(lane)>=45){held.add(lane);candidates.delete(lane);down(lane);}}for(const lane of candidates.keys())if(!current.has(lane))candidates.delete(lane);for(const lane of held)if(!current.has(lane)){if(releases.has(lane)){held.delete(lane);missing.delete(lane);up(lane);continue;}if(!missing.has(lane))missing.set(lane,now);else if(now-missing.get(lane)>=120){held.delete(lane);missing.delete(lane);up(lane);}}},clear(){for(const lane of held)up(lane);held.clear();candidates.clear();missing.clear();},held};}
 async function loadFootTracker(){
  const vision=await import('./assets/dance-floor/vision/vision_bundle.mjs'),files=await vision.FilesetResolver.forVisionTasks(new URL('./assets/dance-floor/vision/wasm',document.baseURI).href);
  return vision.PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:new URL('./assets/dance-floor/pose_landmarker_lite.task',document.baseURI).href,delegate:'CPU'},runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.5,minPosePresenceConfidence:.5,minTrackingConfidence:.5});
 }
 function mount({host,stage,getLayout,getState,hit,release,onMode,onGroundLost=()=>{},onCancel=()=>{},drawArrow,primeAudio=()=>{},loadTracker=loadFootTracker,createGroundWorker=()=>new Worker(new URL('./dance-floor-ground-worker.js',document.baseURI),{type:'module'}),start=()=>{}}){
  let disposed=false,enabled=false,sessionActive=false,pendingStart=null,flat=false,flatSince=null,flatTimer=0,stream=null,tracker=null,generation=0,raf=0,lastFrame=-1,lastDetect=0,corners=[],mapping=null,calibrating=false,manualCalibration=false,inferredGround=false,readySince=null,feet=[],permissionBusy=false,wasRunning=false,suspended=false,groundWorker=null,groundFrame=null,groundValid=false,groundBusy=false,lastGround=0,lastGroundResult=0,groundOverlay=null,deviceListGeneration=0,cameraReady=false,fallbackSince=null,motionMode=false,motionCanvas=null,lastMotionFrame=-1;
  const toolbar=host.querySelector('.dance-toolbar'),entry=document.createElement('button');entry.type='button';entry.className='dance-floor-entry';entry.textContent='体感设置';host.append(entry);
  const panel=document.createElement('section');panel.className='dance-floor-config';panel.hidden=true;panel.innerHTML='<header><strong>体感踩格</strong><button type="button" aria-label="关闭体感设置">×</button></header><p>固定摄像头，尽量拍到两条小腿和地板。看不清脚时会用小腿末端估算。</p><label>摄像头 <select aria-label="体感摄像头"><option value="">默认摄像头</option></select></label><button type="button" data-action="camera">打开摄像头</button><button type="button" data-action="calibrate" disabled>校准四个角</button><button type="button" data-action="enable" disabled>使用四格开始演奏</button><button type="button" data-action="stop">关闭摄像头 / 退出体感</button><p class="dance-floor-message" role="status">先打开摄像头，再依次点地面左上、右上、右下、左下。</p><p class="dance-floor-placeholder">摄像头尚未打开。点击“打开摄像头”并允许相机权限；游戏场景保留在后面。</p><canvas class="dance-floor-preview" width="640" height="360" aria-label="地面四角校准画面"></canvas><small>摄像头画面仅在本机处理，不上传。从左到右 ← ↓ ↑ →，四格平铺地面。先抬脚再踩中到达的箭头；站着不动不计分。长箭头踩中后保持。</small>';host.append(panel);
  const select=panel.querySelector('select'),message=panel.querySelector('[role=status]'),preview=panel.querySelector('canvas'),pg=preview.getContext('2d'),cameraButton=panel.querySelector('[data-action=camera]'),calibrate=panel.querySelector('[data-action=calibrate]'),enable=panel.querySelector('[data-action=enable]');
  const cameraPlaceholder=panel.querySelector('.dance-floor-placeholder');preview.hidden=true;
  const camera=document.createElement('video');camera.muted=true;camera.playsInline=true;camera.setAttribute('aria-hidden','true');camera.className='dance-floor-camera-source';camera.hidden=true;stage.append(camera);
  const board=document.createElement('canvas');board.className='dance-floor-board';board.setAttribute('aria-label','合作四格落箭头');board.hidden=true;stage.append(board);const g=board.getContext('2d');
  const contacts=createFootContacts(),motion=createMotionContacts();const steps=createSteps(lane=>{if(floorPlaying(getState()))hit(lane);},release);
  const sensorButton=document.createElement('button');sensorButton.type='button';sensorButton.className='dance-floor-sensor';sensorButton.textContent='检测平放（体感）';host.append(sensorButton);sensorButton.onclick=async()=>{try{const permission=await window.DeviceOrientationEvent.requestPermission();sensorButton.textContent=permission==='granted'?'请将手机平放在地面':'允许姿态检测后可用体感';}catch{sensorButton.textContent='姿态检测不可用';}};
  const restartButton=document.createElement('button');restartButton.type='button';restartButton.className='dance-floor-start';restartButton.textContent='重新开始';restartButton.hidden=true;host.append(restartButton);restartButton.onclick=()=>{const state=getState();if(enabled&&groundValid&&!state.running&&!state.busy)start();};
  function syncScene(){host.classList.toggle('dance-floor-mode',sessionActive);board.hidden=!sessionActive;}
  function setEnabled(value){enabled=value;steps.clear();restartButton.hidden=!value;syncScene();entry.setAttribute('aria-pressed',String(value));onMode(value);}
  function closeCamera(){generation++;contacts.reset();groundWorker?.terminate();groundWorker=null;groundFrame=null;groundValid=false;groundBusy=false;groundOverlay=null;lastGround=lastGroundResult=0;steps.clear();setEnabled(false);stream?.getTracks().forEach(t=>t.stop());stream=null;camera.pause();camera.srcObject=null;camera.dataset.active='false';camera.hidden=true;host.classList.toggle('dance-floor-live',false);preview.hidden=true;cameraPlaceholder.hidden=false;tracker?.close();tracker=null;feet=[];mapping=null;corners=[];calibrating=false;manualCalibration=false;inferredGround=false;readySince=null;cameraReady=false;fallbackSince=null;motionMode=false;lastMotionFrame=-1;motion.reset();calibrate.disabled=enable.disabled=true;cameraButton.disabled=false;permissionBusy=false;}
  async function listCameras(){if(!navigator.mediaDevices?.enumerateDevices)return;const listTicket=++deviceListGeneration,chosen=select.value;if(!navigator.mediaDevices?.enumerateDevices)return;const devices=await navigator.mediaDevices.enumerateDevices();if(disposed||listTicket!==deviceListGeneration)return;select.replaceChildren();for(const [i,device]of devices.filter(d=>d.kind==='videoinput').entries()){const option=document.createElement('option');option.value=device.deviceId;option.textContent=device.label||'摄像头 '+(i+1);select.append(option);}if([...select.options].some(o=>o.value===chosen))select.value=chosen;}
  async function startCamera(){if(permissionBusy)return;primeAudio();closeCamera();permissionBusy=true;cameraButton.disabled=true;const ticket=++generation;message.textContent='正在打开摄像头，浏览器会请求相机权限…';try{
   if(!navigator.mediaDevices?.getUserMedia)throw Error('请用 HTTPS 或本机地址打开，并允许摄像头');
   const next=await navigator.mediaDevices.getUserMedia({audio:false,video:{deviceId:select.value?{exact:select.value}:undefined,width:{ideal:640},height:{ideal:480},frameRate:{ideal:24,max:30}}});if(disposed||ticket!==generation){next.getTracks().forEach(t=>t.stop());return;}stream=next;camera.srcObject=next;camera.dataset.active='true';await camera.play();if(disposed||ticket!==generation)return;preview.width=camera.videoWidth||640;preview.height=camera.videoHeight||480;preview.hidden=false;cameraPlaceholder.hidden=true;camera.hidden=false;host.classList.toggle('dance-floor-live',true);cameraReady=true;listCameras().catch(()=>{});if(disposed||ticket!==generation)return;const actualDevice=stream?.getVideoTracks?.()[0]?.getSettings?.().deviceId;if(actualDevice&&[...select.options].some(option=>option.value===actualDevice))select.value=actualDevice;message.textContent='摄像头已打开，即将自动开始。请面向摄像头踩格。';
   loadTracker().then(model=>{
    if(disposed||ticket!==generation||motionMode){model.close();return;}
    tracker=model;lastFrame=-1;lastDetect=0;calibrate.disabled=false;
    try{startGroundWorker();}catch{groundWorker=null;}
   }).catch(()=>{if(ticket===generation)message.textContent='使用画面变化识别，即将开始。';});
  }catch(error){if(ticket!==generation||disposed)return;closeCamera();message.textContent=error.name==='NotAllowedError'?'未获摄像头权限。允许后点“打开摄像头”重试。':error.name==='NotFoundError'?'没有找到摄像头，请连接摄像头后重试。':'摄像头或脚步识别未就绪：'+error.message;}finally{if(ticket===generation){permissionBusy=false;cameraButton.disabled=false;}}}
  function leave(){pendingStart=null;sessionActive=false;closeCamera();panel.hidden=true;availability();}
  function cancelSession(){leave();onCancel();}
  entry.onclick=()=>{if(!sessionActive)return;panel.hidden=!panel.hidden;if(!panel.hidden)listCameras().catch(()=>{});};panel.querySelector('header button').onclick=()=>{if(!enabled&&!stream)cancelSession();else panel.hidden=true;};cameraButton.onclick=startCamera;select.onchange=()=>{if(stream||permissionBusy){closeCamera();startCamera();}};
  calibrate.onclick=()=>{manualCalibration=true;inferredGround=false;readySince=null;if(enabled)setEnabled(false);corners=[];mapping=null;calibrating=true;enable.disabled=true;message.textContent='第 1 / 4 点：地面左上角';};
  preview.onpointerdown=event=>{if(!calibrating||!stream)return;const r=preview.getBoundingClientRect();corners.push({x:(event.clientX-r.left)/r.width,y:(event.clientY-r.top)/r.height});if(corners.length===4){mapping=floorMap(corners);calibrating=false;if(!mapping){message.textContent='这四个角交叉或太窄，请重新校准。';return;}refreshGround();lastGround=0;}else message.textContent='第 '+(corners.length+1)+' / 4 点：地面'+['左上','右上','右下','左下'][corners.length]+'角';};
  enable.onclick=()=>{if(!tracker||!mapping||!groundValid||!contacts.calibrate(feet,mapping)){message.textContent='请让摄像头看清两条小腿，并站在格子中间。';return;}setEnabled(true);panel.hidden=true;const ready=pendingStart;pendingStart=null;ready?.();};panel.querySelector('[data-action=stop]').onclick=cancelSession;
  function refreshGround(){if(motionMode)return;groundValid=inferredGround||!!groundFrame&&groundCoverage(groundFrame,corners)>=.25;enable.disabled=!mapping||!groundValid||feet.length!==2||feet.some(p=>laneAt(mapping(p))===null);board.dataset.ground=groundValid?'ready':groundFrame?'none':'checking';if(!calibrating){message.textContent=inferredGround?'已按小腿末端估算踩格位置，站稳后自动开始。':!groundFrame?'正在识别地面，请稍等…':!groundValid?'没有检测到地面。请让摄像头看清地板，并重新圈出四格。':mapping?'地面已确认。双脚站在格子中间，站稳后自动开始。':'正在识别双脚和地面，也可以手动校准四角。';}if(enabled&&!groundValid){steps.clear();if(getState().running)onGroundLost();}}
  function startGroundWorker(){const ticket=generation;groundWorker=createGroundWorker();groundWorker.onmessage=event=>{if(disposed||ticket!==generation)return;groundBusy=false;if(event.data.type==='ground'){groundFrame=event.data;lastGroundResult=performance.now();groundOverlay=document.createElement('canvas');groundOverlay.width=groundFrame.width;groundOverlay.height=groundFrame.height;const ctx=groundOverlay.getContext('2d'),pixels=ctx.createImageData(groundFrame.width,groundFrame.height);for(let i=0;i<groundFrame.mask.length;i++)if(groundFrame.mask[i]){pixels.data[i*4]=55;pixels.data[i*4+1]=240;pixels.data[i*4+2]=170;pixels.data[i*4+3]=60;}ctx.putImageData(pixels,0,0);refreshGround();}else{groundWorker?.terminate();groundWorker=null;message.textContent='地面识别暂不可用，正在尝试按小腿末端估算。';}};groundWorker.onerror=()=>{if(ticket!==generation)return;groundWorker?.terminate();groundWorker=null;message.textContent='地面识别加载失败，正在尝试按小腿末端估算。';};}
  function checkGround(now){if(!groundWorker||groundBusy||camera.readyState<2||now-lastGround<3000||document.hidden||suspended)return;groundBusy=true;lastGround=now;const ticket=generation,worker=groundWorker;createImageBitmap(camera).then(bitmap=>{if(disposed||ticket!==generation){bitmap.close();return;}worker.postMessage({type:'frame',bitmap},[bitmap]);}).catch(()=>{if(ticket===generation)groundBusy=false;});}
  function availability(){const allowed=canConfigure(getLayout(),flat);entry.hidden=!allowed||!sessionActive;sensorButton.hidden=allowed||getLayout()==='desktop'||typeof window.DeviceOrientationEvent?.requestPermission!=='function';if(!allowed){panel.hidden=true;if(sessionActive)cancelSession();else if(stream||enabled||permissionBusy)closeCamera();}}
  function orientation(event){if(isFlat(event.beta,event.gamma)){if(!flatTimer&&!flat)flatTimer=setTimeout(()=>{flatTimer=0;if(disposed)return;flat=true;availability();},1200);}else{clearTimeout(flatTimer);flatTimer=0;flat=false;availability();}}
  const visibility=()=>{steps.clear();if(document.hidden){contacts.invalidate();wasRunning=false;feet=[];}},blur=()=>{suspended=true;steps.clear();contacts.invalidate();},focus=()=>{suspended=false;};document.addEventListener('visibilitychange',visibility);window.addEventListener('blur',blur);window.addEventListener('focus',focus);window.addEventListener('deviceorientation',orientation);window.addEventListener('resize',availability);availability();
  function polygon(ctx,points){ctx.beginPath();points.forEach((p,i)=>ctx[i?'lineTo':'moveTo'](p.x,p.y));ctx.closePath();}
  function previewFrame(){if(panel.hidden||camera.readyState<2)return;const w=preview.width,h=preview.height;pg.drawImage(camera,0,0,w,h);if(groundOverlay)pg.drawImage(groundOverlay,0,0,w,h);if(corners.length){pg.strokeStyle='#92fbd2';pg.fillStyle='#8af0bd33';pg.lineWidth=3;polygon(pg,corners.map(p=>({x:p.x*w,y:p.y*h})));pg.fill();pg.stroke();if(corners.length===4&&mapping){for(let i=1;i<4;i++){const t=i/4,a=floorPoint(corners,{x:t,y:0}),b=floorPoint(corners,{x:t,y:1});pg.beginPath();pg.moveTo(a.x*w,a.y*h);pg.lineTo(b.x*w,b.y*h);pg.stroke();}}corners.forEach((p,i)=>{pg.fillStyle='#10212b';pg.beginPath();pg.arc(p.x*w,p.y*h,13,0,7);pg.fill();pg.fillStyle='white';pg.font='bold 16px sans-serif';pg.fillText(i+1,p.x*w-4,p.y*h+5);});}for(const p of feet){pg.fillStyle='#ffdd55';pg.beginPath();pg.arc(p.x*w,p.y*h,9,0,7);pg.fill();}}
  const tileCenters=[0,1,2,3].map(lane=>({x:(lane+.5)/4,y:.55}));
  function drawBoard(state){
   if(!sessionActive)return;
   const w=Math.max(320,stage.clientWidth),h=Math.max(300,stage.clientHeight);
   if(board.width!==w||board.height!==h){board.width=w;board.height=h;}
   g.clearRect(0,0,w,h);
   const live=!!stream&&!camera.hidden,rect=cameraRect(w,h,camera.videoWidth,camera.videoHeight);
   const inverse=live&&corners.length===4&&mapping?floorMap([{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:1}],corners.map(p=>[p.x,p.y])):null;
   const point=(u,v)=>{if(inverse){const q=inverse({x:u,y:v});return {x:rect.x+q.x*rect.width,y:rect.y+q.y*rect.height};}return {x:w/2+(u-.5)*w*(.30+.36*v),y:h*(.53+.39*v)};};
   for(let lane=0;lane<4;lane++){
    const x=lane/4,lit=steps.held.has(lane);
    polygon(g,[point(x+.008,.02),point(x+.242,.02),point(x+.242,.98),point(x+.008,.98)]);
    g.fillStyle=colors[lane]+(lit?'a8':'30');g.strokeStyle=colors[lane];g.lineWidth=lit?4:2;g.shadowColor=colors[lane];g.shadowBlur=lit?20:5;g.fill();g.stroke();
    const p=point(tileCenters[lane].x,tileCenters[lane].y),size=h*.055;
    g.fillStyle=colors[lane];g.textAlign='center';g.font='bold '+Math.round(size)+'px sans-serif';
    if(drawArrow)drawArrow(g,lane,p.x,p.y,size);else g.fillText(arrows[lane],p.x,p.y+size*.35);
   }
   g.shadowBlur=0;
   const origin=live?{x:rect.x+rect.width/2,y:rect.y+rect.height*.12}:{x:w/2,y:h*.17};
   const visibleNotes=state.running?floorNotes(state).filter(n=>noteVisible(n,state.time,state.hitWindow)):[];
   for(const n of visibleNotes){
    const remaining=n.headHit?0:n.time-state.time,target=point(tileCenters[n.lane].x,tileCenters[n.lane].y);
    const progress=Math.max(0,Math.min(1,1-remaining/1.65)),x=origin.x+(target.x-origin.x)*progress,y=origin.y+(target.y-origin.y)*progress,size=h*(.025+.030*progress);
    g.globalAlpha=.35+.6*progress;g.fillStyle=colors[n.lane];g.shadowColor=colors[n.lane];g.shadowBlur=12;g.font='bold '+Math.round(size)+'px sans-serif';
    if(drawArrow)drawArrow(g,n.lane,x,y,size);else g.fillText(arrows[n.lane],x,y);
    if(n.hold>.08){const tail=Math.max(0,Math.min(1,1-(n.time+n.hold-state.time)/1.65));g.lineWidth=Math.max(3,size*.12);g.strokeStyle=colors[n.lane];g.beginPath();g.moveTo(x,y-size*.7);g.lineTo(origin.x+(target.x-origin.x)*tail,origin.y+(target.y-origin.y)*tail);g.stroke();}
    g.globalAlpha=1;
   }
   g.shadowBlur=0;g.font='bold '+Math.max(16,Math.round(h*.025))+'px sans-serif';g.fillStyle='#fff';g.fillText('得分 · '+(state.score||0)+' 分',w/2,h*.07);
   if(enabled&&live&&state.running&&state.time>=0&&!visibleNotes.length){
    g.font='bold 16px system-ui,sans-serif';g.fillStyle='#fff';g.fillText('歌曲播放中 · 等待下一组箭头',w/2,h*.12);
   }
   if(!live&&board.dataset.ground!=='ready'){g.font='16px system-ui,sans-serif';g.fillStyle='#ffe8b0';g.fillText('请先打开摄像头并校准地面',w/2,h*.45);}
   else if(board.dataset.tracking==='lost'){g.font='16px system-ui,sans-serif';g.fillStyle='#ffe8b0';g.fillText('请让摄像头看清两条小腿',w/2,h*.48);}
  }
  function tick(now){if(disposed)return;raf=requestAnimationFrame(tick);const state=getState();restartButton.hidden=!enabled||state.running;restartButton.disabled=!groundValid||!!state.busy;if(state.running!==wasRunning){steps.clear();contacts.invalidate();motion.reset();lastMotionFrame=-1;}wasRunning=state.running;if(!document.hidden&&!suspended&&!motionMode&&tracker&&camera.readyState>=2&&camera.currentTime!==lastFrame&&now-lastDetect>=50){lastFrame=camera.currentTime;lastDetect=now;try{const poseResult=tracker.detectForVideo(camera,now);feet=footPoints(poseResult.landmarks?.[0],poseResult.worldLandmarks?.[0]);if(!enabled&&!manualCalibration&&!mapping){const auto=autoFloorCorners(groundFrame,feet);if(auto){corners=auto;mapping=floorMap(corners);inferredGround=groundCoverage(groundFrame,auto)<.25;refreshGround();}}
   if(mapping&&groundValid)enable.disabled=feet.length!==2||feet.some(p=>laneAt(mapping(p))===null);
   if(!enabled&&pendingStart&&!calibrating&&tracker&&mapping&&groundValid&&!enable.disabled){if(readySince===null)readySince=now;if(now-readySince>=1200){readySince=null;enable.onclick();}}else readySince=null;const contact=mapping&&enabled?contacts.update(feet,mapping,now):{lanes:[],lifted:[]};if(enabled&&groundValid&&floorPlaying(state))steps.update(contact.lanes,now,contact.lifted);else steps.clear();if(enabled)board.dataset.tracking=feet.length?'feet':'lost';}catch{tracker?.close();tracker=null;groundWorker?.terminate();groundWorker=null;message.textContent='切换到画面变化识别。';}}
   if(cameraReady&&!document.hidden&&!suspended&&camera.readyState>=2){
    if(!enabled&&pendingStart&&!calibrating){
     if(fallbackSince===null)fallbackSince=now;
     if(now-fallbackSince>=1800){
      motionMode=true;inferredGround=true;groundValid=true;
      corners=[{x:.12,y:.62},{x:.88,y:.62},{x:.99,y:.99},{x:.01,y:.99}];mapping=floorMap(corners);
      board.dataset.ground='ready';board.dataset.tracking='motion';setEnabled(true);panel.hidden=true;
      const ready=pendingStart;pendingStart=null;ready?.();
     }
    }else fallbackSince=null;
    if(enabled&&motionMode&&camera.currentTime!==lastMotionFrame&&now-lastDetect>=50){
     lastMotionFrame=camera.currentTime;lastDetect=now;
     try{
      if(!motionCanvas){motionCanvas=document.createElement('canvas');motionCanvas.width=96;motionCanvas.height=72;}
      const ctx=motionCanvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(camera,0,0,96,72);
      const rgba=ctx.getImageData(0,0,96,72).data,data=new Uint8Array(96*72);
      for(let i=0;i<data.length;i++)data[i]=(rgba[i*4]*3+rgba[i*4+1]*6+rgba[i*4+2])/10;
      const contact=motion.update({width:96,height:72,data},now);
      if(floorPlaying(getState()))steps.update(contact.lanes,now,contact.lifted);else steps.clear();
     }catch{steps.clear();}
    }
   }
   if(enabled&&!motionMode&&now-lastDetect>300){steps.clear();contacts.invalidate();board.dataset.tracking='lost';}checkGround(now);if(enabled&&!inferredGround&&lastGroundResult&&now-lastGroundResult>15000){groundValid=false;steps.clear();board.dataset.ground='none';if(state.running)onGroundLost();}previewFrame();drawBoard(state);}
  raf=requestAnimationFrame(tick);return {get enabled(){return enabled;},get active(){return sessionActive;},get available(){return canConfigure(getLayout(),flat);},enter(onReady){if(!canConfigure(getLayout(),flat))return false;leave();sessionActive=true;syncScene();board.dataset.ground='waiting';drawBoard(getState());pendingStart=onReady;panel.hidden=false;message.textContent='打开摄像头后会自动倒计时。请固定摄像头，让腿部和地面入镜。';availability();listCameras().catch(()=>{});return true;},disable(){leave();},clear(){steps.clear();contacts.invalidate();},dispose(){disposed=true;clearTimeout(flatTimer);closeCamera();cancelAnimationFrame(raf);document.removeEventListener('visibilitychange',visibility);window.removeEventListener('blur',blur);window.removeEventListener('focus',focus);window.removeEventListener('deviceorientation',orientation);window.removeEventListener('resize',availability);entry.remove();restartButton.remove();sensorButton.remove();panel.remove();board.remove();}};
 }
 const api={floorGroundReady,autoFloorCorners,floorPlaying,cameraRect,cameraFloorPoint,isFlat,canConfigure,floorMap,floorPoint,floorNotes,noteVisible,laneAt,groundCoverage,footPoints,createFootContacts,createMotionContacts,createSteps,mount};if(typeof module!=='undefined')module.exports=api;else window.DanceFloor=api;
})();
