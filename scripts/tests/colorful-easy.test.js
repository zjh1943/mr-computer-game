const assert=require('node:assert/strict');const {buildEasy}=require('../build-colorful-easy.cjs'),{buildNotation,BAR}=require('../build-colorful-notation.cjs');const m=buildEasy(),full=buildNotation();let left=0,right=0;
for(let i=0;i<m.measures.length;i++){
 assert.deepEqual(m.measures[i].parts[0],full.measures[i].parts[0]);
 for(const [side,p] of m.measures[i].parts.entries())for(const v of p.voices){assert.equal(v.events.reduce((s,e)=>s+e.duration,0),BAR);for(const e of v.events)if(!e.rest){if(side===0&&e.attack)left+=e.heads.length;if(side===1){assert.equal(e.heads.length,1);assert(!e.triplet);assert(!['16th','32nd','64th'].includes(e.type));if(e.attack)right++;}}}
}
assert.equal(left,1041);assert(right>300&&right<774);assert(m.measures.some(m=>m.parts[1].voices[0].events.some(e=>e.type==='eighth'&&!e.rest)));assert(m.measures.some(m=>m.parts[1].voices[0].events.every(e=>e.rest)));console.log({opponentOriginalAttacks:left,playerSimplifiedAttacks:right,balanced:true});
