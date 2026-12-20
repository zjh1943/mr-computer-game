/* Shared decoding for the local DETR panoptic ground worker and its tests. */
(()=>{
 'use strict';
 const groundLabels=new Set(['carpet','dirt','floor-marble','floor-other','floor-stone','floor-tile','floor-wood','grass','ground-other','pavement','rug']);
 function decode(logits,masks,id2label){
  const width=masks.dims.at(-1),height=masks.dims.at(-2),queries=masks.dims.at(-3),classes=logits.dims.at(-1),pixels=width*height;
  if(!Number.isInteger(pixels)||pixels<=0||classes<2||logits.data.length!==queries*classes||masks.data.length!==queries*pixels)throw Error('Invalid semantic output dimensions');
  const mask=new Uint8Array(pixels),scores=new Float32Array(pixels);scores.fill(.3);
  for(let q=0;q<queries;q++){
   let best=0;for(let c=1;c<classes;c++)if(logits.data[q*classes+c]>logits.data[q*classes+best])best=c;
   // DETR's last class is no-object and never supplies a surface.
   if(best===classes-1)continue;
   const peak=logits.data[q*classes+best];let sum=0;
   for(let c=0;c<classes;c++)sum+=Math.exp(logits.data[q*classes+c]-peak);
   const confidence=1/sum;if(confidence<.55)continue;
   const ground=groundLabels.has(id2label[best])?1:0;
   for(let i=0;i<pixels;i++){
    const probability=1/(1+Math.exp(-masks.data[q*pixels+i]));
    if(probability<.5)continue;
    const score=confidence*probability;
    // All semantic classes compete, so a stronger person/wall masks out ground.
    if(score>scores[i]){scores[i]=score;mask[i]=ground;}
   }
  }
  return {width,height,mask};
 }
 const api={decode,groundLabels:[...groundLabels]};
 if(typeof module!=='undefined')module.exports=api;else globalThis.DanceFloorGroundMask=api;
})();
