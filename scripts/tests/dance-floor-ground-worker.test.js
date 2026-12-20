const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..'),helper=require('../../dance-floor-ground-mask'),config=require('../../assets/dance-floor/ground/config.json');
const classes=184;
function output(queries){
 const logits=new Float32Array(queries.length*classes).fill(-12),data=new Float32Array(queries.length*2);
 queries.forEach((q,i)=>{logits[i*classes+q.label]=q.logit??12;data.set(q.mask||[12,12],i*2);});
 return {logits:{dims:[1,queries.length,classes],data:logits},pred_masks:{dims:[1,queries.length,1,2],data}};
}
test('all and only actual config ground labels produce binary ground pixels',()=>{
 for(const [id,label] of Object.entries(config.id2label)){
  const outputs=output([{label:Number(id)}]);
  const {mask,width,height}=helper.decode(outputs.logits,outputs.pred_masks,config.id2label);
  assert.equal(width,2);assert.equal(height,1);
  assert.deepEqual([...mask],[0,1].map(()=>helper.groundLabels.includes(label)?1:0),label);
 }
});
test('query uncertainty, no-object and mask uncertainty yield no floor',()=>{
 const low=output([{label:118}]);low.logits.data.fill(0);
 assert.deepEqual([...helper.decode(low.logits,low.pred_masks,config.id2label).mask],[0,0]);
 const absent=output([{label:183}]);assert.deepEqual([...helper.decode(absent.logits,absent.pred_masks,config.id2label).mask],[0,0]);
 const weak=output([{label:118,mask:[-1,-12]}]);assert.deepEqual([...helper.decode(weak.logits,weak.pred_masks,config.id2label).mask],[0,0]);
});
test('stronger person or wall suppresses an overlapping ground query',()=>{
 const outputs=output([{label:118,mask:[2,2]},{label:1,mask:[12,-12]}]);
 assert.deepEqual([...helper.decode(outputs.logits,outputs.pred_masks,config.id2label).mask],[0,1]);
});
test('malformed semantic outputs fail closed',()=>{
 const outputs=output([{label:118}]);outputs.pred_masks.dims=[1,1,2,2];
 assert.throws(()=>helper.decode(outputs.logits,outputs.pred_masks,config.id2label),/dimensions/);
});
function workerHarness({fail=false}={}){
 const messages=[],tensors=[],outputs=output([{label:118}]);let createCount=0,runs=0;
 for(const t of Object.values(outputs))t.dispose=()=>{t.disposed=true;};
 const ort={env:{wasm:{}},Tensor:class{constructor(type,data,dims){Object.assign(this,{type,data,dims});tensors.push(this);}dispose(){this.disposed=true;}},InferenceSession:{create:async()=>{createCount++;return{run:async feeds=>{runs++;assert.deepEqual([...feeds.pixel_values.dims],[1,3,512,512]);assert.equal(feeds.pixel_mask.data.length,4096);if(fail)throw Error('inference failed');return outputs;}};}}};
 const scope={ort,URL,Float32Array,Uint8Array,BigInt64Array,DanceFloorGroundMask:helper,fetch:async()=>({ok:true,json:async()=>config}),OffscreenCanvas:class{getContext(){return{drawImage(){},getImageData(){return{data:new Uint8Array(512*512*4).fill(128)};}};}},self:{postMessage:(message,transfer)=>messages.push({message,transfer})}};
 const source=fs.readFileSync(path.join(root,'dance-floor-ground-worker.js'),'utf8').replace(/^import .*;\r?\n/gm,'').replaceAll('import.meta.url',JSON.stringify('http://localhost/dance-floor-ground-worker.js'));
 vm.runInNewContext(source,scope);
 return{scope,messages,tensors,outputs,counts:()=>({createCount,runs})};
}
test('worker initializes once, returns a transferable mask and releases frame and tensors',async()=>{
 const h=workerHarness();let closes=0;
 const frame=()=>({width:640,height:480,close(){closes++;}});
 await h.scope.self.onmessage({data:{type:'frame',bitmap:frame()}});
 await h.scope.self.onmessage({data:{type:'frame',bitmap:frame()}});
 assert.deepEqual(h.counts(),{createCount:1,runs:2});assert.equal(closes,2);
 assert.equal(h.messages.length,2);for(const {message,transfer} of h.messages){assert.equal(message.type,'ground');assert.deepEqual([...message.mask],[1,1]);assert.equal(transfer[0],message.mask.buffer);}
 assert(h.tensors.every(t=>t.disposed));assert(Object.values(h.outputs).every(t=>t.disposed));
});
test('inference and invalid input failures close bitmaps and report error',async()=>{
 const h=workerHarness({fail:true});let closes=0;
 await h.scope.self.onmessage({data:{type:'frame',bitmap:{width:640,height:480,close(){closes++;}}}});
 assert.equal(closes,1);assert.equal(h.messages[0].message.type,'error');assert.match(h.messages[0].message.message,/inference failed/);assert(h.tensors.every(t=>t.disposed));
 await h.scope.self.onmessage({data:{type:'frame',bitmap:{width:0,height:0,close(){closes++;}}}});
 assert.equal(closes,2);assert.match(h.messages[1].message.message,/invalid/);
});
test('local model/runtime are exact copies with bundled licenses',()=>{
 const records=JSON.parse(fs.readFileSync(path.join(root,'assets/dance-floor/ground/integrity.json'),'utf8'));
 const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex');
 for(const record of records){assert.equal(hash(record.path),record.sha256,record.path);if(fs.existsSync(path.join(root,record.source)))assert.equal(hash(record.source),record.sha256,record.source);}
 for(const file of ['LICENSE-model.txt','runtime/LICENSE.txt'])assert(fs.statSync(path.join(root,'assets/dance-floor/ground',file)).size>1000);
});
