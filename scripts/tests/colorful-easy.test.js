const assert=require('node:assert/strict');const {buildEasy}=require('../build-colorful-easy.cjs'),{buildNotation,BAR}=require('../build-colorful-notation.cjs');const m=buildEasy(),full=buildNotation();let left=0,right=0;const events=[];
for(let i=0;i<m.measures.length;i++){
 assert.deepEqual(m.measures[i].parts[0],full.measures[i].parts[0]);
 for(const [side,p] of m.measures[i].parts.entries())for(const v of p.voices){assert.equal(v.events.reduce((s,e)=>s+e.duration,0),BAR);for(const e of v.events)if(!e.rest){if(side===0&&e.attack)left+=e.heads.length;if(side===1){events.push(e);assert.equal(e.heads.length,1);assert(!['32nd','64th'].includes(e.type));if(e.attack)right++;}}}
}
assert.equal(left,1041);assert(right>594&&right<=774);for(const type of ['half','eighth','16th'])assert(events.some(e=>e.type===type),type+' must be present');assert(events.some(e=>e.tieIn)&&events.some(e=>e.tieOut));assert(m.measures.some(m=>m.parts[1].voices[0].events.every(e=>e.rest)));console.log({opponentOriginalAttacks:left,playerAttacks:right,hollowHeads:true,heldNoteTies:true,balanced:true});

assert(events.filter(e=>e.slurStart).length>0);assert.equal(events.filter(e=>e.slurStart).length,events.filter(e=>e.slurStop).length);assert(new Set(events.map(e=>e.heads[0].pitch)).size>4);

const {toMusicXML}=require('../build-colorful-notation.cjs');const xml=toMusicXML(m);
assert(xml.includes('<slur type="start"'));assert(xml.includes('<accidental>sharp</accidental>'));assert(xml.includes('<alter>1</alter>'));
const pitches=require('../../output/music/colorful-player-pitches.json');assert.equal(pitches.notes.length,774);assert.equal(pitches.notes.filter(n=>n.review).length,13);assert.equal(events.find(e=>e.attack).heads[0].pitch,'C#4');
for(let i=1;i<events.length;i++)if(events[i].tieIn){assert.equal(events[i-1].heads[0].index,events[i].heads[0].index);assert(events[i-1].tieOut);}
