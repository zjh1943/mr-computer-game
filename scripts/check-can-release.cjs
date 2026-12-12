const fs=require('node:fs'),path=require('node:path');
function check(tracks,characters=require('../dance-video-data').characters){
 const t=tracks.find(t=>t.sourceVideo==='Xp0wclT7zaA'),pending=[];
 if(!t)return [{song:'Can Can · 新阶段',pending:['missing-requested-track']}];
 const c=t.sourceCastCoverage;
 if(!c||c.missing?.length!==0||c.limited?.length!==0||c.verifiedSegments!==22)pending.push('incomplete-source-coverage');
 if(!t.releaseReview?.ready||!t.releaseReview.castCutsFrameReviewed)pending.push('missing-frame-review');
 if(t.bpm!==195||t.notes?.length!==569||!t.sourceChart||!t.sourceTempoMap?.some(e=>e.bpm===390))pending.push('missing-original-chart-and-tempo');
 const ids=[t.initial?.dad,t.initial?.player,...(t.events||[]).map(e=>e.character)];
 if((t.events||[]).length!==20)pending.push('incomplete-cast-timeline');
 for(const name of ['oren','lime','durple','gray','simon','brud','funbot','tunner','computer']){
  const matches=ids.filter(id=>id==='can-newphase-'+name||id==='can-newphase-'+name+'-player');
  if(!matches.length){pending.push('missing-new-skin:'+name);continue;}
  for(const id of new Set(matches)){
   const a=characters[id],frames=['idle','singLEFT','singDOWN','singUP','singRIGHT'].map(p=>a?.animations?.[p]?.frames?.[0]);
   if(!a?.sourceVideoReconstruction||a.partialSourceRecovery||a.observedPoses?.length!==5||frames.some(f=>!Number.isInteger(f))||new Set(frames).size!==5||!fs.existsSync(path.resolve(__dirname,'..',a?.image||'__missing__')))pending.push('incomplete-poses:'+id);
  }
 }
 return pending.length?[{song:t.name,pending:[...new Set(pending)],missing:c?.missing?.length,limited:c?.limited?.length}]:[];
}
module.exports={check};
if(require.main===module){const blocked=check(require('../dance-video-data').tracks);if(blocked.length){console.error('Release held: requested New Phase skins and cast-cut review are incomplete.');for(const t of blocked)console.error(JSON.stringify(t));process.exitCode=1;}else console.log('Requested New Phase skins, motions and cast cuts are reviewed.');}
