/* Source-grounded preview composition; unknown scenes intentionally have no guessed layout. */
((root)=>{
 'use strict';
 let manifest=typeof module!=='undefined'?require('./assets/dance-menu/preview-layouts.json'):null,pending;
 function configure(value){if(value?.version!==1)throw Error('Unsupported preview layout manifest');manifest=value;return value;}
 function load(){if(manifest)return Promise.resolve(manifest);if(!pending)pending=fetch('./assets/dance-menu/preview-layouts.json').then(r=>{if(!r.ok)throw Error('Preview layout unavailable');return r.json();}).then(configure).catch(error=>{pending=null;throw error;});return pending;}
 function layout(track,roles,width,height,arts,sourceData=root.DanceVideoData,modules=root){
  if(!manifest||!track||!(width>0&&height>0))return null;
  const normalize=path=>String(path||'').replace(/^\.\//,'');
  const poster=[manifest.poster,...manifest.posterVariants||[]].find(p=>p.trackIds.includes(track.id)&&(!track.menuPreview||normalize(track.menuPreview)===normalize(p.reference)));
  if(poster){
   const content=poster.contentBounds||[0,0,...poster.size],scale=Math.min(width/content[2],height/content[3]),ox=(width-content[2]*scale)/2,oy=(height-content[3]*scale)/2;
   const project=bounds=>({x:ox+(bounds[0]-content[0])*scale,y:oy+(bounds[1]-content[1])*scale,width:bounds[2]*scale,height:bounds[3]*scale});
   return {kind:'poster',reference:poster.reference,sourceSize:poster.size,contentBounds:content,scene:poster.scene,sourceSceneMetadata:manifest.sourceSceneMetadata,provenance:poster.provenance,props:(poster.props||[]).map(p=>({...p,...project(p.bounds)})),unresolved:[...(poster.unresolved||[]),...poster.placements.filter(p=>!arts?.[p.id]?.animations?.idle).map(p=>({id:p.id,sourceBounds:p.bounds,reason:'Matching native idle art unavailable'}))],viewport:{x:ox,y:oy,width:content[2]*scale,height:content[3]*scale},placements:poster.placements.filter(p=>p.verifiedArt!==false&&arts?.[p.id]?.animations?.idle).map(p=>({id:p.id,animation:'idle',facing:p.facing,z:p.z,sourceBounds:p.bounds.slice(),...project(p.bounds),fit:'visible-idle-bounds'}))};
  }
  const spec=manifest.native[track.originalSource];if(!spec)return null;
  const metadata=sourceData?.[spec.metadata],api=modules?.[spec.module];if(!metadata||!api?.sceneAt)return null;
  const stage=metadata.stage||metadata.stages?.[metadata.track.initialStage]?.stage;if(!stage)return null;
  const time=spec.referenceTime,state=api.sceneAt(time,metadata),zoom=state.zoom||stage.defaultZoom,camera=state.camera?[state.camera.x??state.camera[0],state.camera.y??state.camera[1]]:[state.cameraX,state.cameraY];
  if(!camera.every(Number.isFinite))return null;
  const scale=Math.min(width/1280,height/720),ox=(width-1280*scale)/2,oy=(height-720*scale)/2,placements=[];
  for(const [z,side] of spec.order.entries()){
   const id=roles?.[side]??metadata.track.initial[side],art=arts?.[id]||metadata.characters[id],r=art?.registration;if(!id||!r||!art.animations?.idle)continue;
   const base=stage[side==='player'?'boyfriend':side==='gf'?'girlfriend':'opponent'],actor=state.actors?.[side],position=art.sourcePosition||[0,0],unit=r.sourceUnitsPerCellPixel*(art.sourceScale||1);
   if(actor?.visible===false)continue;
   const world={x:(actor?.x??base[0])+position[0]-r.originCell[0]*unit,y:(actor?.y??base[1])+position[1]-r.originCell[1]*unit,width:art.cell[0]*unit,height:art.cell[1]*unit};
   placements.push({id,side,animation:'idle',z,base:base.slice(),world,flip:!!art.flip!==(side==='player'),x:ox+(640+(world.x-camera[0])*zoom)*scale,y:oy+(360+(world.y-camera[1])*zoom)*scale,width:world.width*zoom*scale,height:world.height*zoom*scale,fit:'registered-cell'});
  }
  return {kind:'native-stage',reference:spec.source,renderer:spec.renderer,referenceTime:time,camera,zoom,stage,placements,viewport:{x:ox,y:oy,width:1280*scale,height:720*scale}};
 }
 const api={load,configure,layout};if(typeof module!=='undefined')module.exports=api;else root.DancePreviewLayout=api;
})(typeof window!=='undefined'?window:globalThis);
