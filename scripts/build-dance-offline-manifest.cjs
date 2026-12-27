const fs=require('fs'),path=require('path');
function build(root=path.resolve(__dirname,'..'),out=path.join(root,'public')){
 const assets=new Set(["/assets/dance-reference/grass-extended.svg","/games/sprunki.html","/game-player.js","/game-player.css","/computer-apps.css","/computer-apps.js","/game-runtime.js","/arcade-games.js","/dance-cast.js","/source-performance-data.js","/dance-reference-data.js","/dance-horror-data.js","/dance-reference.js","/dance-source-video-stage.js","/dance-source-video-stage.css","/dance-music.js","/dance-video-data.js","/dance-character-choice.js","/dance-sprunkin-stage.js","/dance-sprunkin-stage.css","/dance-or-die-stage.js","/dance-or-die-stage.css","/dance-abandoned-stage.js","/dance-abandoned-stage.css","/dance-temu-stage.js","/dance-temu-stage.css","/dance-menu.js","/dance-menu.css","/dance-mobile.js","/dance-mobile.css","/dance-floor.js","/dance-floor.css","/dance-source-swap.js","/dance-preview-layout.js","/dance-floor-ground-worker.js","/dance-floor-ground-mask.js","/dance-offline.js","/dance-offline-worker.js"]);
 // Computer shell entry files use the same dedicated pack; exact scopes keep other apps outside this worker.
 assets.add('/computer.html');assets.add('/games/computer.html');
 assets.add('/dance-touch-layout.js');assets.add('/dance-touch-layout.css');
 const computerHtml=fs.readFileSync(path.join(root,'computer.html'),'utf8');
 for(const match of computerHtml.matchAll(/(?:src|href)=["']([^"']+\.(?:js|css)(?:\?[^"']*)?)["']/g)){const url=new URL(match[1],'https://offline.invalid/');if(url.origin==='https://offline.invalid')assets.add(url.pathname);}
 const add=value=>{if(typeof value==='string'&&value.startsWith('./assets/'))assets.add(value.slice(1));else if(Array.isArray(value))value.forEach(add);else if(value&&typeof value==='object')Object.values(value).forEach(add);};
 const music=require(path.join(root,'dance-music.js')),cast=require(path.join(root,'dance-cast.js')),reference=require(path.join(root,'dance-reference-data.js'));add(music.tracks.filter(t=>!t.originalMix).map(({sourcePlayback,...track})=>track));add(reference.characters);add(JSON.parse(fs.readFileSync(path.join(root,'assets/dance-reference/direction-voices.json'),'utf8')));assets.add('/assets/dance-reference/direction-voices.json');
 for(const art of Object.values(cast)){add(art);for(const f of [art.idle,...art.frames||[]])if(f)assets.add('/assets/sprunki-kiss-local/assets/'+f);}
 function walk(rel){const base=path.join(root,rel);if(!fs.existsSync(base))return;for(const f of fs.readdirSync(base,{withFileTypes:true})){const file=rel+'/'+f.name;if(f.isDirectory())walk(file);else if(/\.(png|jpe?g|svg|json|ogg|wav|m4a|webp|woff2)$/.test(file))assets.add('/'+file);}}
 for(const folder of ['assets/dance-menu','assets/dance-horror','assets/dance-reference/arrows','assets/dance-reference/rainbrawl','assets/friend-like-you'])walk(folder);
 // Source scripts construct effect filenames dynamically (particles, text and
 // flashes); these cannot be discovered from character image fields alone.
 for(const folder of ['original-sprunkin','original-dance-or-die','original-abandoned','original-temu'])walk('assets/dance-video/'+folder+'/layers');
 for(let i=1;i<=4;i++)assets.add('/assets/dance-reference/background-'+i+'.png');
 for(const slug of ['colorful-bunch','colorful-bunch-(bf-mix)'])for(const stem of ['Inst','Voices-Player','Voices-Opponent'])assets.add('/assets/dance-reference/stems/'+slug+'/'+stem+'.ogg');
 function walkVision(rel){for(const entry of fs.readdirSync(path.join(root,rel),{withFileTypes:true})){const file=rel+'/'+entry.name;if(entry.isDirectory())walkVision(file);else if(/\.(json|task|onnx|mjs|js|wasm|tflite)$/.test(file))assets.add('/'+file);}}walkVision('assets/dance-floor');
 let bytes=0;for(const url of assets){const file=url.startsWith('/games/')?path.join(out,url.slice(1)):path.join(root,url.slice(1));if(!fs.existsSync(file))throw Error('Offline asset missing: '+url);bytes+=fs.statSync(file).size;}
 const manifest={version:'20261227-touch1',songs:music.tracks.filter(t=>!t.originalMix&&!t.tutorial).length,bytes,assets:[...assets].sort()};fs.writeFileSync(path.join(root,'dance-offline-manifest.json'),JSON.stringify(manifest,null,2));if(out!==root)fs.copyFileSync(path.join(root,'dance-offline-manifest.json'),path.join(out,'dance-offline-manifest.json'));console.log('Offline pack:',manifest.songs,'songs,',assets.size,'files,',Math.round(bytes/1024/1024),'MB');return manifest;
}
module.exports={build};if(require.main===module)build();
