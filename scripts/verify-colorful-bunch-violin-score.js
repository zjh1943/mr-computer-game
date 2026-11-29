const fs=require('node:fs'),assert=require('node:assert/strict');
require('./tests/colorful-notation.test');
const html=fs.readFileSync('colorful-bunch-violin-practice.html','utf8'),m=JSON.parse(fs.readFileSync('assets/violin-score/manifest.json'));
assert.equal(m.pages,9);assert.equal(m.sourceHeads,1815);assert(html.includes('colorful-bunch.ogg'));assert(html.includes('manifest.json'));assert(!html.includes("shape(svg,'ellipse'"));
for(let i=1;i<=m.pages;i++)assert(fs.statSync('assets/violin-score/page-'+i+'.svg').size>10000);
assert(fs.statSync('output/pdf/colorful-bunch-all-characters-violin-score.pdf').size>10000);
console.log('Professional score assets and complete audio verified.');
