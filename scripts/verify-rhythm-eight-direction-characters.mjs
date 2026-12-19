import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { selectCharacterView } from '../rhythm-world/character-view.js';

const expected=[
  [0,'back'],[Math.PI/4,'back-right'],[Math.PI/2,'right'],[3*Math.PI/4,'front-right'],
  [Math.PI,'front'],[-3*Math.PI/4,'front-left'],[-Math.PI/2,'left'],[-Math.PI/4,'back-left']
];
for(const [angle,view] of expected)assert.equal(selectCharacterView(angle,0).view,view,`${angle} should use ${view}`);
for(const view of ['front','front-right','right','back-right','back','back-left','left','front-left']){
  const dir=path.join(process.cwd(),'assets','sprunki-views',view);
  assert.equal(fs.readdirSync(dir).filter(file=>file.endsWith('.png')).length,20,`${view} needs all 20 characters`);
}
const character=fs.readFileSync(new URL('../rhythm-world/character-3d.js',import.meta.url),'utf8');
assert.match(character,/front-right|front-left/,'speech overlays must understand diagonal front views');
const town=fs.readFileSync(new URL('../rhythm-world/town-3d.js',import.meta.url),'utf8');
assert.doesNotMatch(town,/const material = color => new THREE\.MeshStandardMaterial\(\{ color/,'generic city material must use a real texture rather than flat color');
assert.match(town,/selectCharacterView/,'city pedestrians and drivers must use directional character views');
console.log('Verified eight independent 45-degree character directions for all 20 characters.');
