const mix=(a,b,t)=>Math.round(a+(b-a)*t);
const color=(a,b,t)=>{const ar=(a>>16)&255,ag=(a>>8)&255,ab=a&255,br=(b>>16)&255,bg=(b>>8)&255,bb=b&255;return(mix(ar,br,t)<<16)|(mix(ag,bg,t)<<8)|mix(ab,bb,t)};

export function getSkyLighting(day){
  if(day.isNight)return{sky:0x182448,fog:0x26365c,sunColor:0xb7c9ff,hemiSky:0x516aa8,hemiGround:0x28344a,sunIntensity:.68,hemiIntensity:1.05,exposure:.84,practical:1.35};
  const altitude=Math.max(0,Math.sin(Math.PI*day.travel));
  const edge=Math.min(1,altitude*3.2);
  return{sky:color(0xf08a68,0x82cef2,edge),fog:color(0xd58270,0x91d7f2,edge),sunColor:color(0xff9d68,0xfff3cf,edge),hemiSky:color(0xffb18a,0xbfe9ff,edge),hemiGround:color(0x6f453b,0x4f743d,edge),sunIntensity:.75+altitude*3.5,hemiIntensity:.65+altitude*1.65,exposure:.78+altitude*.28,practical:.28};
}
