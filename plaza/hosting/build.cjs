const fs=require('node:fs');
fs.mkdirSync('public',{recursive:true});
for(const path of ['index.html','plaza.html'])fs.copyFileSync('../../plaza.html','public/'+path);
fs.copyFileSync('../../plaza-bundle.js','public/plaza-bundle.js');
fs.copyFileSync('../../plaza-server.js','plaza-server.cjs');
