"""Import two explicitly selected horror songs; read data only, never execute archive code."""
import sys,pathlib,zipfile,json,io,re,math,xml.etree.ElementTree as ET
from PIL import Image
ROOT=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tmp/audio-python'))
import soundfile as sf
import numpy as np
z=zipfile.ZipFile(ROOT/'outputs/sprunki-reference.zip')
base='(V2.1.0) Yet Another Sprunki FNF Mod/mods/Sprunki/'
out=ROOT/'assets/dance-horror';out.mkdir(exist_ok=True)
manifest={'characters':{},'tracks':[]};charts={};ids=set()
for slug in ['foredoomed','colored-bunched']:
 j=json.loads(z.read(base+'data/'+slug+'/'+slug+'.json'));j=j['song'] if isinstance(j.get('song'),dict) else j;charts[slug]=j
 ids.update(id for id in [j['player1'],j['player2'],j.get('gfVersion')] if id and id!='null')
 ids.update(event[2] for _,events in j.get('events',[]) for event in events if event[0]=='Change Character' and event[2] and event[2]!='null')
ids=sorted(ids)
for id in ids:
 conf=json.loads(z.read(base+'characters/'+id+'.json'))
 raw=Image.open(io.BytesIO(z.read(base+'images/'+conf['image']+'.png'))).convert('RGBA')
 allframes=[dict(e.attrib) for e in ET.fromstring(z.read(base+'images/'+conf['image']+'.xml'))]
 animations={}; used=[]
 for anim in conf['animations']:
  key='idle' if anim['anim']=='danceLeft' else anim['anim']
  if key!='idle' and not key.startswith('sing') and key not in ['hello','would','some','us','fun']:continue
  frames=sorted([f for f in allframes if f['name'].startswith(anim['name'])],key=lambda f:f['name'])
  if anim.get('indices'):frames=[frames[i] for i in anim['indices'] if i<len(frames)]
  if not frames:continue
  for f in frames:
   if f not in used:used.append(f)
  animations[key]={'frames':[used.index(f) for f in frames],'fps':anim['fps'],'loop':anim.get('loop',False)}
 if not used:raise ValueError('Empty character '+id)
 bounds=[]
 for f in used:
  x,y,w,h=[int(f[k]) for k in ['x','y','width','height']];bb=raw.crop((x,y,x+w,y+h)).getbbox() or (0,0,w,h);f['alpha']=bb;ox=-int(f.get('frameX',0));oy=-int(f.get('frameY',0));bounds.append((bb[0]+ox,bb[1]+oy,bb[2]+ox,bb[3]+oy))
 left=min(b[0] for b in bounds);top=min(b[1] for b in bounds);right=max(b[2] for b in bounds);bottom=max(b[3] for b in bounds);maxw=right-left;maxh=bottom-top
 cw,ch,cols=256,360,8;scale=min((cw-8)/maxw,(ch-8)/maxh)
 sheet=Image.new('RGBA',(cw*cols,ch*math.ceil(len(used)/cols)))
 for i,f in enumerate(used):
  x,y,w,h=[int(f[k]) for k in ['x','y','width','height']]
  bb=f['alpha'];crop=raw.crop((x+bb[0],y+bb[1],x+bb[2],y+bb[3]));crop=crop.resize((max(1,round((bb[2]-bb[0])*scale)),max(1,round((bb[3]-bb[1])*scale))),Image.Resampling.LANCZOS)
  fw,fh=int(f.get('frameWidth',w)),int(f.get('frameHeight',h));fx,fy=-int(f.get('frameX',0)),-int(f.get('frameY',0))
  dx=round((cw-maxw*scale)/2+(fx+bb[0]-left)*scale);dy=round(ch-4-maxh*scale+(fy+bb[1]-top)*scale)
  sheet.alpha_composite(crop,(i%cols*cw+dx,i//cols*ch+dy))
 path=out/(id+'.png');sheet.save(path,optimize=True)
 manifest['characters'][id]={'image':'./assets/dance-horror/'+id+'.png','cell':[cw,ch],'columns':cols,'animations':animations,'flip':bool(conf.get('flip_x',False))}
 print(id,len(used),path.stat().st_size,flush=True)

iconout=out/'icons';iconout.mkdir(exist_ok=True)
for id in ids:
 conf=json.loads(z.read(base+'characters/'+id+'.json'));icon=conf.get('healthicon');path=base+'images/icons/icon-'+str(icon)+'.png'
 if path in z.namelist():
  raw=z.read(path);image=Image.open(io.BytesIO(raw));(iconout/(icon+'.png')).write_bytes(raw);manifest['characters'][id]['icon']={'image':'./assets/dance-horror/icons/'+icon+'.png','frames':max(1,round(image.width/image.height))}
for slug,j in charts.items():
 notes=[];events=[]
 for section in j['notes']:
  for n in section['sectionNotes']:
   if n[1]<0:continue
   hit=(int(n[1])<4) if j.get('format')=='psych_v1_convert' else bool(section['mustHitSection'])^(int(n[1])>=4)
   typ=n[3] if len(n)>3 else ''
   side='gf' if typ=='GF Sing' or (section.get('gfSection') and hit==bool(section['mustHitSection'])) else 'player' if hit else 'dad'
   notes.append({'time':round(n[0]/1000,5),'lane':int(n[1])%4,'side':side,'hit':hit,'hold':round(n[2]/1000,5),'animate':typ!='No Animation'})
 notes.sort(key=lambda n:n['time'])
 def char(value):return value if value in ids else None
 for t,items in j.get('events',[]):
  for event in items:
   if event[0]=='Change Character':events.append({'time':t/1000,'side':{'bf':'player','0':'player','1':'dad','2':'gf'}.get(event[1],event[1]),'character':char(event[2])})
 initial={'player':char(j['player1']),'dad':char(j['player2']),'gf':char(j.get('gfVersion'))}
 sounds=[]
 for stem in ['Inst','Voices-Opponent','Voices-Player']:
  raw=z.read(base+'songs/'+slug+'/'+stem+'.ogg');a,sr=sf.read(io.BytesIO(raw),always_2d=True);sounds.append(a)
 mix=np.zeros((max(len(a) for a in sounds),2),dtype=np.float32)
 for a in sounds:mix[:len(a)]+=a
 peak=np.max(np.abs(mix));mix*=min(1,.94/peak)
 with sf.SoundFile(out/(slug+'.ogg'),mode='w',samplerate=sr,channels=2,format='OGG',subtype='VORBIS') as target:
  for at in range(0,len(mix),8192):target.write(mix[at:at+8192])
 manifest['tracks'].append({'id':'horror-'+slug,'name':'Foredoomed' if slug=='foredoomed' else 'Colored Bunched · 手绘版','artist':'Just_Camilo · '+('恐怖主题' if slug=='foredoomed' else '手绘版'),'bpm':j['bpm'],'duration':len(mix)/sr,'reference':True,'horror':slug=='foredoomed','menuPreview':'./assets/dance-horror/'+slug+'-cover.jpg','chartFormat':j.get('format'),'audioFile':'./assets/dance-horror/'+slug+'.ogg','cast':[id for id in [initial['dad'],initial['gf']] if id],'lead':initial['player'],'initial':initial,'notes':notes,'events':sorted(events,key=lambda e:e['time']),'horrorBackground':'./assets/dance-horror/'+slug+'-stage.jpg','source':'https://gamebanana.com/mods/585004'})
 print(slug,len(notes),'notes',len(mix)/sr,'seconds',flush=True)
# Preserve source stage layers as a static background: no added flashes.
scene=Image.new('RGBA',(2400,1600),'#0c090b')
for name,x,y in [('1',100,120),('2',200,650),('3',150,900),('4',250,1250),('6',-50,75),('5',70,0)]:
 im=Image.open(io.BytesIO(z.read(base+'images/backdrop but evil/'+name+'.png'))).convert('RGBA');scene.alpha_composite(im,(x,y))
scene.convert('RGB').resize((1500,1000),Image.Resampling.LANCZOS).save(out/'foredoomed-stage.jpg',quality=90)
Image.open(io.BytesIO(z.read(base+'images/bg sprunked/backdropcute.png'))).convert('RGB').save(out/'colored-bunched-stage.jpg',quality=90)
(ROOT/'dance-horror-data.js').write_text('/* Just_Camilo source horror charts. Entry is gated by DanceMenu. */\n(()=>{const data='+json.dumps(manifest,separators=(',',':'))+';if(typeof module!=="undefined")module.exports=data;else{Object.assign(window.DanceReferenceData.characters,data.characters);window.DanceReferenceData.tracks.push(...data.tracks);}})();\n',encoding='utf-8')
