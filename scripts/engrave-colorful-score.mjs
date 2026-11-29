import createVerovioModule from '../tmp/notation/node_modules/verovio/dist/verovio-module.mjs';
import {VerovioToolkit} from '../tmp/notation/node_modules/verovio/dist/verovio.mjs';
import fs from 'node:fs';import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..'),out=path.join(root,'assets/violin-score');fs.mkdirSync(out,{recursive:true});
const vrv=new VerovioToolkit(await createVerovioModule());vrv.setOptions({inputFrom:'xml',font:'Bravura',pageWidth:2970,pageHeight:2100,pageMarginTop:180,pageMarginBottom:130,pageMarginLeft:110,pageMarginRight:100,scale:40,header:'none',footer:'none',condense:'auto',condenseFirstPage:true,condenseNotLastSystem:false,svgViewBox:true,adjustPageHeight:false,breaks:'auto',spacingStaff:14,spacingSystem:12});
if(!vrv.loadData(fs.readFileSync(path.join(root,'output/music/colorful-bunch-violin.musicxml'),'utf8')))throw Error('MusicXML import failed');
const pages=vrv.getPageCount();for(let page=1;page<=pages;page++){const svg=vrv.renderToSVG(page,{});fs.writeFileSync(path.join(out,'page-'+page+'.svg'),svg);}

fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify({engine:'Verovio '+vrv.getVersion(),font:'Bravura',pages,bpm:133,meter:'4/4',key:'No confirmed original key; practice positions are unaltered E4 G4 B4 D5',sourceHeads:1815,sourceXml:'/output/music/colorful-bunch-violin.musicxml'},null,2));
fs.writeFileSync(path.join(root,'tmp/pdfs/engraved/score.mei'),vrv.getMEI());console.log({pages,version:vrv.getVersion()});

const guide=new VerovioToolkit(await createVerovioModule());guide.setOptions({inputFrom:"xml",font:"Bravura",pageWidth:2970,pageHeight:800,scale:40,pageMarginTop:80,pageMarginBottom:80,header:"none",footer:"none",svgViewBox:true,breaks:"none",adjustPageHeight:true});if(!guide.loadData(fs.readFileSync(path.join(root,"output/music/notation-guide.musicxml"),"utf8")))throw Error("Guide import failed");fs.writeFileSync(path.join(out,"notation-guide.svg"),guide.renderToSVG(1,{}));
