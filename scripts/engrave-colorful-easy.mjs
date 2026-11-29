import createVerovioModule from '../tmp/notation/node_modules/verovio/dist/verovio-module.mjs';
import {VerovioToolkit} from '../tmp/notation/node_modules/verovio/dist/verovio.mjs';
import fs from 'node:fs';
const out='assets/violin-score-easy';fs.mkdirSync(out,{recursive:true});
const v=new VerovioToolkit(await createVerovioModule());v.setOptions({inputFrom:'xml',font:'Bravura',pageWidth:2100,pageHeight:2970,pageMarginTop:160,pageMarginBottom:140,pageMarginLeft:130,pageMarginRight:130,scale:40,header:'none',footer:'none',svgViewBox:true,breaks:'auto',spacingStaff:13,spacingSystem:14,adjustPageHeight:false});
if(!v.loadData(fs.readFileSync('output/music/colorful-bunch-violin-easy.musicxml','utf8')))throw Error('XML import');
for(let p=1;p<=v.getPageCount();p++)fs.writeFileSync(`${out}/page-${p}.svg`,v.renderToSVG(p,{}).replace(/<tspan font-size="405px">([^<]+)<\/tspan>/g,(tag,text)=>/[\u4e00-\u9fff]/.test(text)&&!text.includes('声部')?'<tspan font-size="280px">'+text+'</tspan>':tag));
fs.writeFileSync(`${out}/manifest.json`,JSON.stringify({pages:v.getPageCount(),engine:'Verovio '+v.getVersion(),paper:'A4 portrait',sizeMM:[210,297],simplified:true,opponentOriginalRhythm:true,playerMaxAttacksPerBeat:4,playerPitch:"isolated-stem YIN draft",lowConfidenceNotes:13,sourceXml:'/output/music/colorful-bunch-violin-easy.musicxml'},null,2));console.log('Easy A4 pages:',v.getPageCount());
