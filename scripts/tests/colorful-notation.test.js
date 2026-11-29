const assert=require('node:assert/strict'),fs=require('node:fs');
const {buildNotation,toMusicXML,BAR}=require('../build-colorful-notation.cjs');
const model=buildNotation(),xml=toMusicXML(model),heads=[];
for(const m of model.measures)for(const p of m.parts)for(const v of p.voices){assert.equal(v.events.reduce((a,e)=>a+e.duration,0),BAR);for(const e of v.events)if(e.attack)heads.push(...e.heads.map(h=>h.index));}
assert.equal(heads.length,1815);assert.equal(new Set(heads).size,1815);
assert(model.measures.some(m=>m.parts.some(p=>p.characters.length===0)));
assert(model.measures.some(m=>m.parts.every(p=>p.characters.length>0)));
for(const tag of ['<beats>4</beats>','<beat-type>4</beat-type>','<type>half</type>','<type>quarter</type>','<type>eighth</type>','<tie type="start"/>','<actual-notes>3</actual-notes>','<tuplet type="start"'])assert(xml.includes(tag),tag);
assert(!xml.includes('<alter>'));assert(!xml.includes('<accidental>'));
const guide=fs.readFileSync('output/music/notation-guide.musicxml','utf8');for(const v of ['sharp','flat','natural'])assert(guide.includes('<accidental>'+v+'</accidental>'));
console.log('Notation: all 1815 attacks preserved, balanced voices, rests, ties, tuplets, standard symbols.');
