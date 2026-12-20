/* Local semantic floor detection. No image or model is sent to a server. */
import * as ort from './assets/dance-floor/ground/runtime/ort.wasm.bundle.min.mjs';
import './dance-floor-ground-mask.js';

const base=new URL('./assets/dance-floor/ground/',import.meta.url);
ort.env.wasm.wasmPaths=new URL('runtime/',base).href;
ort.env.wasm.numThreads=1;
let initialization,session,labels,canvas,context,busy=false;
async function initialize(){
 if(!initialization)initialization=(async()=>{
  const response=await fetch(new URL('config.json',base));if(!response.ok)throw Error('Ground label configuration unavailable');
  labels=(await response.json()).id2label;
  if(!labels||!Object.values(labels).includes('floor-wood'))throw Error('Ground label configuration invalid');
  session=await ort.InferenceSession.create(new URL('model.onnx',base).href,{executionProviders:['wasm'],logSeverityLevel:3});
 })().catch(error=>{initialization=undefined;throw error;});
 return initialization;
}
function imageTensor(bitmap){
 const size=512,count=size*size;
 if(!canvas){canvas=new OffscreenCanvas(size,size);context=canvas.getContext('2d',{willReadFrequently:true});}
 if(!context)throw Error('Ground image canvas unavailable');
 context.drawImage(bitmap,0,0,size,size);
 const rgba=context.getImageData(0,0,size,size).data,input=new Float32Array(count*3),mean=[.485,.456,.406],std=[.229,.224,.225];
 for(let i=0;i<count;i++)for(let c=0;c<3;c++)input[c*count+i]=(rgba[i*4+c]/255-mean[c])/std[c];
 return new ort.Tensor('float32',input,[1,3,size,size]);
}
self.onmessage=async({data})=>{
 if(data.type!=='frame')return;
 const bitmap=data.bitmap;
 if(busy){bitmap?.close();self.postMessage({type:'error',message:'Ground worker is busy'});return;}
 busy=true;let input,pixelMask,outputs;
 try{
  if(!bitmap||!(bitmap.width>0&&bitmap.height>0))throw Error('Ground frame is invalid');
  await initialize();
  input=imageTensor(bitmap);
  pixelMask=new ort.Tensor('int64',new BigInt64Array(64*64).fill(1n),[1,64,64]);
  outputs=await session.run({pixel_values:input,pixel_mask:pixelMask});
  const result=globalThis.DanceFloorGroundMask.decode(outputs.logits,outputs.pred_masks,labels);
  self.postMessage({type:'ground',...result},[result.mask.buffer]);
 }catch(error){self.postMessage({type:'error',message:String(error?.message||error)});}
 finally{
  bitmap?.close();input?.dispose?.();pixelMask?.dispose?.();
  for(const tensor of Object.values(outputs||{}))tensor.dispose?.();
  busy=false;
 }
};
