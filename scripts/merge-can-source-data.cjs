const fs=require('fs'),file='dance-video-data.js',data=require('../dance-video-data'),source=require('../assets/dance-video/original-can/metadata.json'),timelines=require('../assets/dance-video/source-cast-timelines.json');
const names={oren:'奥伦',raddy:'瑞迪',lime:'奥瓦克斯',durple:'德普',gray:'格雷',simon:'西蒙',brud:'布鲁德',funbot:'机器人',tunner:'坦纳',sky:'小天',clukr:'克拉克','funki-wenda':'温达','funky-jevin':'杰文','funky-vineria':'薇内莉亚','funky-funtimecomputer':'电脑先生','funky-jevin-horror':'杰文 · 恐怖形态','funky-vineria-horror':'薇内莉亚 · 恐怖形态'};
for(const [id,art]of Object.entries(source.characters)){const c={...art,name:names[id.slice(4).replace(/-player$/,'')]||id};for(const k of ['originalPackedImage','sourceAnimations','runtimeFrameMap','sourceConfig','sourceXml'])delete c[k];data.characters[id]=c;}
function resolve(e){let id=e.variant==='normal'?({wenda:'can-funki-wenda',jevin:'can-funky-jevin',vineria:'can-funky-vineria',computer:'can-funky-funtimecomputer'}[e.character]||'can-'+e.character):e.variant==='horror'&&['jevin','vineria'].includes(e.character)?'can-funky-'+e.character+'-horror':null;if(e.side==='player'&&source.characters[id+'-player'])id+='-player';return source.characters[id]?id:null;}
for(const video of ['Xp0wclT7zaA','CWK0QuJANsk','viyK3zCJzkM']){
 const t=data.tracks.find(t=>t.sourceVideo===video),timeline=timelines.tracks[video];t.sourceCastFallbackInitial||={...t.initial};const fallback=t.sourceCastFallbackInitial;
 const entries=timeline.events.map(e=>({...e,assetId:resolve(e)}));t.initial={...fallback};for(const e of entries.filter(e=>e.trackTime===0))if(e.assetId)t.initial[e.side]=e.assetId;
 t.events=entries.filter(e=>e.trackTime>0).map(e=>({time:e.trackTime,side:e.side,character:e.assetId||fallback[e.side],sourceVerified:!!e.assetId,sourceCharacter:e.character,sourceVariant:e.variant}));
 t.cast=[t.initial.dad];t.lead=t.initial.player;t.horrorBackground=source.background;
 t.sourceCastCoverage={originalSegments:entries.filter(e=>e.assetId).length,totalSegments:entries.length,missing:entries.filter(e=>!e.assetId).map(e=>({time:e.trackTime,side:e.side,character:e.character,variant:e.variant})),limited:entries.filter(e=>source.characters[e.assetId]?.sourceLimitations).map(e=>({time:e.trackTime,side:e.side,character:e.character}))};
 t.sourceAssets=[...new Set([source.background,...entries.flatMap(e=>{const art=source.characters[e.assetId];return art?[art.image,art.icon?.image].filter(Boolean):[];})])];
 console.log(t.name,JSON.stringify(t.sourceCastCoverage));
}
fs.writeFileSync(file,'/* Source video charts and verified original website assets. */\n(()=>{const data='+JSON.stringify(data)+';if(typeof module!=="undefined")module.exports=data;else{Object.assign(window.DanceReferenceData.characters,data.characters);window.DanceVideoData=data;}})();\n');
