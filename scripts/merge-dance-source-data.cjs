/* Merge verified original source data without rerunning optical extraction/audio exports. */
const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..'),file=path.join(root,'dance-video-data.js'),data=require(file);
const source=require(path.join(root,'assets/dance-video/original-sprunkin/metadata.json'));
const names={'sprunkin-wenda':'温达','sprunkin-wenda-dark':'温达 · 恐怖阶段','sprunkin-bf':'男友 · 节奏盒子版','sprunkin-bf-dark':'男友 · 恐怖阶段','sprunkin-gray':'格雷','sprunkin-dancer':'背景小灰人','sprunkin-computer':'电脑先生'};
for(const [id,art]of Object.entries(source.characters))data.characters[id]={...art,name:names[id],screenDirections:true,originalSourceFrames:true,icon:{image:'./assets/dance-video/original-sprunkin/icon-'+id+'.png',frames:/sprunkin-(wenda|bf)/.test(id)?2:1}};
const track=data.tracks.find(t=>t.sourceVideo==='Rl0rrnO-5uQ');
Object.assign(track,{...source.track,id:track.id,name:'Friday Night Sprunkin',artist:'RiverMusic、Speedz、punkett、itchyluff、Cval · 原始谱面',originalSprunkin:true,reference:true,videoAdapted:true,singlePerformer:false,events:source.track.events.filter(e=>'character'in e),cast:[source.track.initial.dad],lead:source.track.initial.player,source:source.source,modSource:source.modSource,chartMethod:'original-source-chart',horrorBackground:source.backgrounds.normal.image,receptors:{player:[394,450,506,562],dad:[73,129,185,241],y:51,direction:1}});
track.originalSource='sprunkin';
data.originalSprunkin=source;
function runtimeAssets(value){const assets=new Set();function visit(item,key){if(typeof item==='string'&&['image','audioFile','audioStems'].includes(key)&&item.startsWith('./assets/'))assets.add(item);else if(Array.isArray(item))item.forEach(v=>visit(v,key));else if(item&&typeof item==='object')Object.entries(item).forEach(([k,v])=>visit(v,k));}visit(value,'');return [...assets];}track.sourceAssets=runtimeAssets(source);
function chineseName(id,art){if(art.name&&/[\u4e00-\u9fff]/.test(art.name))return art.name;const map=[[/pinki/,'平琪'],[/wenda|shadow|dance-original-red/,'温达'],[/gray|temuexe/i,'格雷'],[/(?:^|-)bf(?:-|$)/i,'男友'],[/computer|funtime/,'电脑先生'],[/vineria/,'薇内莉亚'],[/jevin/,'杰文'],[/raddy/,'瑞迪'],[/oren/,'奥伦'],[/brud/,'布鲁德'],[/clukr/,'克拉克'],[/funbot/,'机器人'],[/simon/,'西蒙'],[/sky/,'小天'],[/tunner/,'坦纳'],[/durple/,'德普'],[/tree/,'树先生'],[/sun/,'太阳先生']];return map.find(([re])=>re.test(id))?.[1]||art.name||id;}
for(const definition of [
 {folder:'original-dance-or-die',video:'MVxfR1G0Evs',key:'originalDanceOrDie',slug:'dance-or-die'},
 {folder:'original-abandoned',video:'MjXmdvo7pTM',key:'originalAbandoned',slug:'abandoned'},
 {folder:'original-temu',video:'a7maCc5wNCs',key:'originalTemu',slug:'temu'}
]){
 const metadataPath=path.join(root,'assets/dance-video',definition.folder,'metadata.json');if(!fs.existsSync(metadataPath))continue;
 const original=JSON.parse(fs.readFileSync(metadataPath,'utf8')),song=data.tracks.find(t=>t.sourceVideo===definition.video),name=song.name,id=song.id;
 for(const [actor,art]of Object.entries(original.characters))data.characters[actor]={...art,name:chineseName(actor,art),screenDirections:true,originalSourceFrames:true};
 const events=original.track.events.filter(e=>'character'in e||e.animation).map(e=>({...e}));
 Object.assign(song,{...original.track,id,name,artist:'原游戏素材与原始谱面',originalSource:definition.slug,[definition.key]:true,reference:true,videoAdapted:true,singlePerformer:false,events,cast:[original.track.initial.dad].filter(Boolean),lead:original.track.initial.player,source:original.source||original.modSource,chartMethod:'original-source-chart',sourceAssets:runtimeAssets(original),receptors:{player:[394,450,506,562],dad:[73,129,185,241],y:51,direction:1}});
 delete song.audioStems; // Use the original mixed soundtrack while retaining stem files as source material.
 data[definition.key]=original;
}
// The renderer consumes registered atlases. Raw source files remain local provenance, not offline runtime dependencies.
for(const art of Object.values(data.characters))if(art.originalSourceFrames){for(const key of ['originalAtlas','originalConfig','originalXml','sourceConfig','originalPackedImage'])delete art[key];}
// Confirmed against the saved original's receptor flashes; do not invent patterns.
const reviewFile=path.join(root,'tmp/timeline-review/hybrid-chart-review.json');
if(fs.existsSync(reviewFile)){
 const review=JSON.parse(fs.readFileSync(reviewFile,'utf8'));
 // Deliberately merged separately after source regression review, below.
 const records=Array.isArray(review)?review:Object.values(review.tracks||review);
 const entry=records.find?.(x=>x?.sourceVideo==='Xp0wclT7zaA'||x?.id==='Xp0wclT7zaA');
 if(entry?.notes){const song=data.tracks.find(t=>t.sourceVideo==='Xp0wclT7zaA');song.notes=entry.notes.map(n=>({...n,time:Number((n.time-song.sourceStart).toFixed(4)),animate:true}));}
}
fs.writeFileSync(file,'/* Source video charts and verified original website assets. */\n(()=>{const data='+JSON.stringify(data)+';if(typeof module!=="undefined")module.exports=data;else{Object.assign(window.DanceReferenceData.characters,data.characters);window.DanceVideoData=data;}})();\n');
console.log('Merged original Sprunkin:',track.notes.length,'notes; source assets',Object.keys(source.characters).length);
