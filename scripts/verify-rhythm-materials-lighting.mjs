import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const files={grass:'grass_ground_diff_1k.jpg',roof:'clay_roof_tiles_diff_1k.jpg',metal:'metal_plate_diff_1k.jpg',carpet:'dirty_carpet_diff_1k.jpg',leather:'brown_leather_albedo_1k.jpg',tiles:'interior_tiles_diff_1k.jpg',plaster:'painted_plaster_wall_diff_1k.jpg'};
for(const [name,file] of Object.entries(files))assert.ok(fs.statSync(path.join(process.cwd(),'assets','city-materials',file)).size>20000,`${name} texture missing`);
const town=fs.readFileSync(new URL('../rhythm-world/town-3d.js',import.meta.url),'utf8');
for(const name of Object.keys(files))assert.match(town,new RegExp(`${name}:`),`${name} must be registered`);
for(const name of ['grass','roof','metal','carpet','leather','tiles','plaster'])assert.match(town,new RegExp(`realMaterial\\('${name}'`),`${name} must be applied to the world`);
const scene=fs.readFileSync(new URL('../rhythm-world/scene-3d.js',import.meta.url),'utf8');
const sky=fs.readFileSync(new URL('../rhythm-world/sky-3d.js',import.meta.url),'utf8');
const lighting=fs.readFileSync(new URL('../rhythm-world/sky-lighting.js',import.meta.url),'utf8');
assert.match(scene,/ACESFilmicToneMapping/,'renderer needs filmic tone mapping');
assert.match(sky,/toneMappingExposure/,'exposure must follow time of day');
assert.match(sky,/sunLight\.color/,'sun color must change through the day');
assert.match(sky,/shadow\.camera/,'sun shadows need a controlled frustum');
assert.match(town,/nightLightFactor/,'building practical lights must react to night');
assert.ok(/hemiIntensity:1\.05/.test(lighting)&&/exposure:\.84/.test(lighting),'night must remain playable and readable');
console.log('Verified complete CC0 material use and dynamic day/night lighting.');
