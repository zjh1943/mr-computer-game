/* Each standalone HTML declares just one game; engines load after entering that page. */
(async()=>{
const revision=document.body.dataset.game==='minecraft3d'?'voxel-world-entry-2':'20261227-touch2';
const host=document.querySelector('#standalone-game'),id=document.body.dataset.game;
const load=src=>new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='/'+src+'?v='+revision;s.onload=resolve;s.onerror=()=>{s.remove();reject(Error('文件加载失败：'+src));};document.head.append(s);});
window.ComputerExperience={fullscreen:()=>host.requestFullscreen?.(),isDamaged:()=>false};
try{
if(['snake','merge2048','tictactoe'].includes(id)){await load('arcade-games.js');window.ArcadeGames.mount(id,host);}
else if(id==='minecraft3d'){
for(const file of ['game-runtime.js','voxel-rules.js','voxel-terrain.js','voxel-workstations.js','voxel-audio.js','voxel-survival.js','voxel-shell.js','voxel-world.js'])await load(file);
window.VoxelWorld.mount(host);

}else{
await load('game-runtime.js');await load('arcade-games.js');
if(id==='dance'){for(const file of ['dance-or-die-stage.css','dance-abandoned-stage.css','dance-temu-stage.css','dance-source-video-stage.css','dance-floor.css']){const style=document.createElement('link');style.rel='stylesheet';style.href='/'+file+'?v='+revision;document.head.append(style);}const sourceStyle=document.createElement('link');sourceStyle.rel='stylesheet';sourceStyle.href='/dance-sprunkin-stage.css?v='+revision;document.head.append(sourceStyle);const menuStyle=document.createElement('link');menuStyle.rel='stylesheet';menuStyle.href='/dance-menu.css?v='+revision;document.head.append(menuStyle);await new Promise((resolve,reject)=>{const style=document.createElement('link');style.rel='stylesheet';style.href='/dance-mobile.css?v='+revision;style.onload=resolve;style.onerror=()=>reject(Error('手机样式加载失败'));document.head.append(style);});await new Promise((resolve,reject)=>{const style=document.createElement('link');style.rel='stylesheet';style.href='/dance-touch-layout.css?v='+revision;style.onload=resolve;style.onerror=()=>reject(Error('触屏样式加载失败'));document.head.append(style);});for(const file of ['dance-touch-layout.js','dance-cast.js','source-performance-data.js','dance-reference-data.js','dance-horror-data.js','dance-video-data.js','dance-reference.js','dance-source-video-stage.js','dance-music.js','dance-sprunkin-stage.js','dance-or-die-stage.js','dance-abandoned-stage.js','dance-temu-stage.js','dance-mobile.js','dance-floor.js','dance-source-swap.js','dance-preview-layout.js','dance-character-choice.js','dance-offline.js','dance-menu.js'])await load(file);}
await load('computer-apps.js');window.ComputerApps.mount(id,host);
}
document.querySelector('#entry-loading').remove();
}catch(error){const status=document.querySelector('#entry-loading');status.textContent=error.message+'，请刷新重试。';status.setAttribute('role','alert');}
})();
