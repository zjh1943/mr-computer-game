import assert from 'node:assert/strict';
import fs from 'node:fs';

const town=fs.readFileSync(new URL('../rhythm-world/town-3d.js',import.meta.url),'utf8');
const character=fs.readFileSync(new URL('../rhythm-world/character-3d.js',import.meta.url),'utf8');
assert.doesNotMatch(town,/for \(const home of TOWN_HOUSEHOLDS\)/,'village houses must not be added to the world');
assert.doesNotMatch(town,/function serviceBuilding\([^\n]+house\(/,'city services must not reuse cottage buildings');
assert.doesNotMatch(town,/group\.add\(createHills|villageMarker\(/,'rural hills and village markers must not stream around the city');
assert.match(town,/realistic-(taxi|red-car|blue-suv|silver-van)\.png/,'traffic must use realistic vehicle images');
assert.match(character,/moving \? 0\.12 : 0/,'idle characters must not bounce');
for(const name of ['realistic-taxi.png','realistic-red-car.png','realistic-blue-suv.png','realistic-silver-van.png']){
  assert.ok(fs.existsSync(new URL(`../assets/city-vehicles/${name}`,import.meta.url)),`${name} must exist`);
}
console.log('Verified city-only world, realistic traffic, and still idle characters.');
