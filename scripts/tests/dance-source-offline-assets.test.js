const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
test('offline pack contains source-script effects, including filenames assembled at runtime',()=>{
 const manifest=require('../../dance-offline-manifest.json'),assets=new Set(manifest.assets);
 for(const entry of ['/computer.html','/games/computer.html','/games/sprunki.html'])assert.ok(assets.has(entry),entry);
 function inspect(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())inspect(file);else if(/\.(png|jpe?g|webp)$/.test(file))assert.ok(assets.has('/'+file.split(path.sep).join('/')),file);}}
 for(const slug of ['sprunkin','dance-or-die','abandoned','temu']){const dir='assets/dance-video/original-'+slug+'/layers';if(fs.existsSync(dir))inspect(dir);}
});
