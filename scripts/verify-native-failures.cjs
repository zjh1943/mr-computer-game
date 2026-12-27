const fs=require('node:fs'),assert=require('node:assert/strict');
const dir='assets/dance-menu/native-failures';
const manifest=JSON.parse(fs.readFileSync(dir+'/manifest.json','utf8').replace(/^\uFEFF/,''));
const pack=require('../dance-offline-manifest.json');
for(const [id,m] of Object.entries(manifest)){
 const file=m.image.replace(/^\.\//,''),png=fs.readFileSync(file);
 assert.equal(png.toString('ascii',1,4),'PNG');
 const width=png.readUInt32BE(16),height=png.readUInt32BE(20);
 assert.equal(width,m.cell*m.columns);
 assert(pack.assets.includes('/'+file));
 for(const key of ['firstDeath','deathLoop','deathConfirm']){
  const a=m.animations[key];assert(a.fps>0&&a.frames.length>0,id+' '+key);
  for(const f of a.frames)assert(Number.isInteger(f)&&f>=0&&Math.floor(f/m.columns)*m.cell<height,id+' frame '+f);
 }
}
console.log('Original failure atlases verified:',Object.keys(manifest).join(', '));
