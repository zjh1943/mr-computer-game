"""Import authoritative Dance or Die recreation as inert original assets/data.

Download: GameBanana655799/file1633773. This script executes no pack code.
Per-frame XML trim and Character JSON animation offsets are baked with the
same source registration convention as import-sprunkin-original.py.
"""
import pathlib,json,shutil,subprocess,re,hashlib,importlib.util
import xml.etree.ElementTree as ET
from PIL import Image,ImageDraw
ROOT=pathlib.Path(__file__).resolve().parents[1]
SRC=ROOT/'tmp/source-packs-independent/dance-or-die/DANCE OR DIE [Playable]'
OUT=ROOT/'assets/dance-video/original-dance-or-die'
URL='./assets/dance-video/original-dance-or-die/'

def load(p):return json.loads(p.read_text(encoding='utf8'))
def main():
 OUT.mkdir(parents=True,exist_ok=True)
 spec=importlib.util.spec_from_file_location('original_registration',ROOT/'scripts/import-sprunkin-original.py');helper=importlib.util.module_from_spec(spec);spec.loader.exec_module(helper)
 helper.IMAGES=SRC/'images';helper.OUT=OUT;helper.URL=URL
 names=['wenda','wendaSC','shadow','red','wendaBN','pinki'];mapping={n:'dance-original-'+n.lower() for n in names};characters={}
 sourceOut=OUT/'source';sourceOut.mkdir(exist_ok=True)
 for name in names:
  config=load(SRC/'characters'/f'{name}.json');key=mapping[name]
  originalConfig=json.loads(json.dumps(config));warnings=[]
  atlas=list(ET.parse((SRC/'images'/(config['image']+'.xml'))).getroot())
  for anim in config['animations']:
   available=sum(f.attrib['name'].startswith(anim['name']) for f in atlas)
   invalid=[i for i in anim.get('indices',[]) if i>=available]
   if invalid:
    warnings.append(dict(animation=anim['anim'],missingSourceIndices=invalid,availableSourceFrames=available,handling='Missing references skipped; no replacement or invented frames.'))
    anim['indices']=[i for i in anim['indices'] if i<available]
  art=helper.pack(key,config)
  art['sourceIndexWarnings']=warnings;art['sourceAnimationConfig']=originalConfig['animations'];art['sourceCameraPosition']=config.get('camera_position',[0,0]);first=atlas[0].attrib;art['sourceInitialFrameSize']=[int(first.get('frameWidth',first['width'])),int(first.get('frameHeight',first['height']))]
  art.update(name=name,originalSource=True,sourceCharacter=name)
  icon=SRC/'images/icons'/('icon-'+config.get('healthicon','wenda')+'.png')
  if icon.exists():
   target=OUT/icon.name;shutil.copy2(icon,target);art['icon']={'image':URL+icon.name,'frames':max(1,Image.open(icon).width//150)}
  if 'idle' not in art['animations'] and 'danceLeft' in art['animations']:art['animations']['idle']=art['animations']['danceLeft'].copy();art['idleDanceAlternates']=['danceLeft','danceRight']
  characters[key]=art
  shutil.copy2(SRC/'characters'/f'{name}.json',sourceOut/f'{name}.json')
  image=SRC/'images'/(config['image']+'.png');shutil.copy2(image.with_suffix('.xml'),sourceOut/(name+'.xml'))
 chart=load(SRC/'data/dance-or-die/dance-or-die.json');notes=[];sections=[];bpm=chart['bpm'];sectionTime=0;step=0;changes=[]
 for section in chart['notes']:
  if section.get('changeBPM'):
   bpm=section['bpm'];changes.append(dict(time=sectionTime,bpm=bpm,step=step))
  sections.append(dict(time=sectionTime,step=step,bpm=bpm,mustHitSection=bool(section['mustHitSection'])))
  for raw in section['sectionNotes']:
   lane=int(raw[1]);player=bool(section['mustHitSection'])^(lane>=4);typ=raw[3] if len(raw)>3 else '';alt=typ=='Alt Animation' or bool(section.get('altAnim') and not player)
   notes.append(dict(time=raw[0]/1000,lane=lane%4,side='player' if player else 'dad',hit=player,hold=raw[2]/1000,type=typ,animation='sing'+['LEFT','DOWN','UP','RIGHT'][lane%4]+('-alt' if alt else ''),animate=typ!='No Animation'))
  steps=section.get('sectionBeats',section.get('lengthInSteps',16)/4)*4;sectionTime+=steps*60/bpm/4;step+=steps
 notes.sort(key=lambda n:(n['time'],n['side'],n['lane']))
 events=[];backgroundEvents=[]
 for time,items in chart['events']:
  for name,v1,v2 in items:
   e=dict(time=time/1000,name=name,value1=v1,value2=v2)
   if name=='Change Character':e.update(side={'bf':'player','0':'player','dad':'dad','1':'dad','gf':'gf','2':'gf'}.get(str(v1),v1),character=mapping.get(v2,v2))
   if name=='Play Animation':e.update(side={'bf':'player','0':'player','dad':'dad','1':'dad','gf':'gf','2':'gf'}.get(str(v2),v2),animation=v1)
   if name=='WBG':backgroundEvents.append(dict(time=time/1000,phase={'Won':'white-black-silhouettes','Bon':'black-white-silhouettes','off':'source-stage'}.get(v1,v1)))
   events.append(e)
 layerOut=OUT/'layers';layerOut.mkdir(exist_ok=True);layers={}
 for obj in load(SRC/'stages/dancebg.json')['objects']:
  if not obj.get('image'):continue
  name=obj['image'];im=SRC/'images'/f'{name}.png';shutil.copy2(im,layerOut/im.name)
  atlas=im.with_suffix('.xml');frames=None
  if atlas.exists():frames=[dict(f.attrib) for f in ET.parse(atlas).getroot()];shutil.copy2(atlas,layerOut/atlas.name)
  layers[obj['name']]={**obj,'image':URL+'layers/'+im.name,'position':[obj['x'],obj['y']],'scrollFactor':obj.get('scroll',[1,1]),'frames':frames}
 for im in (SRC/'images').glob('*.png'):
  shutil.copy2(im,layerOut/im.name)
 # All inert Lua retained verbatim; normalize source timed effects separately.
 for folder in ['scripts','custom_events','stages']:
  dest=sourceOut/folder;dest.mkdir(exist_ok=True)
  for f in (SRC/folder).glob('*'):
   if f.suffix in ['.lua','.json','.txt']:shutil.copy2(f,dest/f.name)
 effects=[dict(time=0,kind='actorVisibility',side='dad',visible=False),dict(time=0,kind='entrance',side='player',axis='x',fromOffset=1000,toOffset=0,duration=1.5,easing='quadOut'),
 dict(time=53.420,kind='actorVisibility',side='dad',visible=True),dict(time=53.420,kind='entrance',side='dad',axis='y',fromOffset=800,toOffset=0,duration=.5,easing='quadOut'),
 dict(time=53.420,kind='entrance',side='player',axis='y',fromOffset=800,toOffset=0,duration=.82,easing='linear'),
 dict(time=66.670,kind='actorVisibility',side='player',visible=False),dict(time=73.010,kind='actorVisibility',side='player',visible=True),
 dict(time=73.010,kind='entrance',side='player',axis='y',fromOffset=300,toOffset=0,duration=1.5,easing='quadOut'),
 dict(time=79.930,kind='actorVisibility',side='dad',visible=False),dict(time=106.430,kind='endingBlack',flashColor='FFFFFF',flashDuration=.5)]
 for time,x in [(79.930,900),(81.570,350),(83.320,-100),(84.960,545),(86.600,900),(88.340,400),(88.760,545)]:effects.append(dict(time=time,kind='actorPosition',side='player',x=x,source='scripts/prueba.lua'))
 for time,kind,values in [(66.670,'greyExtras',{'visible':['greyBackL','greyBackR','greyFrontL','greyFrontR'],'riseDuration':.4}),(73.040,'greyExtras',{'visible':['greyFrontL','greyFrontR']}),(79.930,'greyExtras',{'visible':[]}),(81.960,'shape',{'shape':'square','riseDuration':.7}),(85.890,'shape',{'shape':'square','rotate':360,'duration':.5}),(86.190,'shape',{'shape':'circle'}),(86.710,'shape',{'shape':'circle','fadeDuration':.3}),(87.120,'shape',{'shape':'square','rotate':720,'duration':1}),(88.350,'shape',{'shape':'hexagon'}),(90,'shape',{'shape':None})]:effects.append(dict(time=time,kind=kind,**values))
 for time,duration in [(90,2),(93.28,1.5)]:effects.append(dict(time=time,kind='entrance',side='player',axis='y',fromY=1000,toY=102,duration=duration,easing='quadOut'))
 effects.sort(key=lambda e:e['time'])
 audio=SRC/'songs/dance-or-die/Inst.ogg';shutil.copy2(audio,OUT/'Inst.ogg')
 probe=subprocess.run([str(ROOT/'tmp/ffmpeg-bin/package/ffmpeg.exe'),'-i',str(audio)],capture_output=True,text=True).stderr
 match=re.search(r'Duration: (\d+):(\d+):([\d.]+)',probe);h,m,s=map(float,match.groups());duration=h*3600+m*60+s
 stage=load(SRC/'stages/dancebg.json');shutil.copy2(SRC/'data/dance-or-die/dance-or-die.json',sourceOut/'chart.json')
 staticImage=Image.open(SRC/'images/static.png').convert('RGBA');sf=dict(ET.parse(SRC/'images/static.xml').getroot()[0].attrib);sx,sy,sw,sh=[int(sf[k]) for k in ['x','y','width','height']]
 staticImage.crop((sx,sy,sx+sw,sy+sh)).resize((1280,720),Image.Resampling.LANCZOS).save(OUT/'background-source-static.png',optimize=True)
 metadata=dict(backgrounds={'source-stage':{'image':URL+'background-source-static.png','sourceImage':'static','sourceFrame':sf['name'],'staticSnapshot':True,'note':'Original static noise frame zero, scaled for preview; use layers red-static for24FPS scene animation.'}},modSource='https://gamebanana.com/mods/655799',downloadSource='https://gamebanana.com/dl/1633773',matchingVideo='https://www.youtube.com/watch?v=MVxfR1G0Evs',sourceSegment='New version starting00:00; exclude comparison beginning01:53',characters=characters,layers=layers,stage=stage,
 backgroundActors=[dict(id=n,image=URL+'layers/grey.png',position=[x,y],scale=[.8,.8],color=color,visible=False) for n,x,y,color in [('greyBackL',380,800,'FFFFFF'),('greyBackR',780,800,'FFFFFF'),('greyFrontL',280,850,'000000'),('greyFrontR',880,850,'000000')]],
 track=dict(id='original-dance-or-die',name='Dance or Die',bpm=chart['bpm'],bpmChanges=changes,duration=duration,sourceStart=0,audioFile=URL+'Inst.ogg',initial={'player':mapping['wenda'],'dad':mapping['pinki'],'gf':None},notes=notes,sections=sections,events=events,effectEvents=effects,backgroundEvents=backgroundEvents,rawEvents=chart['events']),
 audioSource=dict(listedStems=['Inst.ogg'],voicesPresent=False,note='Pack Inst.ogg is complete source audio; no separate Voices file exists.'),
 provenance=dict(archive='dance_or_die_playable_.rar',archiveMD5=hashlib.md5((ROOT/'tmp/source-packs-independent/dance_or_die_playable.rar').read_bytes()).hexdigest(),credits=['Kenny L — composer and author','Laurastar142 — original artist','Frictoy — sprite recreation and playable recreation'],method='Original decoded PNG/XML frame pixels and JSON/Lua text only; no downloaded code executed; no generated art',effectsCoverage='All chart events preserved. Significant timed Lua effects normalized; original Lua retained for precise renderer implementation. Random shape drift is source-defined but intentionally not precomputed.'))
 (OUT/'metadata.json').write_text(json.dumps(metadata,ensure_ascii=False,separators=(',',':')),encoding='utf8')
 contact=Image.new('RGB',(1600,len(characters)*480),'#25303a');draw=ImageDraw.Draw(contact)
 for row,(key,art) in enumerate(characters.items()):
  sheet=Image.open(OUT/(key+'.png'));cw,ch=art['cell']
  for col,anim in enumerate(['idle','singLEFT','singDOWN','singUP','singRIGHT']):
   a=art['animations'].get(anim,art['animations']['idle']);i=a['frames'][0];frame=sheet.crop((i%8*cw,i//8*ch,i%8*cw+cw,i//8*ch+ch));contact.paste(frame,(col*320,row*480),frame);draw.text((col*320+4,row*480+4),key+' '+anim,fill='white')
 contact.save(OUT/'contact-sheet.jpg',quality=94)
 (OUT/'README.md').write_text('Original source art/audio/chart from GameBanana655799, file1633773. Video MVxfR1G0Evs explicitly credits this pack. No generated art or video pixels used. XML frame trim and per-animation offsets baked into shared registration; do not apply offsets again. Original flip_x XOR isPlayer follows source engine. Wenda alternates danceLeft/danceRight. Pinki is source performer visible53.42–79.93s, not fabricated. No Animation notes are preserved with animate:false. Retained source scripts are inert evidence; port behavior rather than executing them. All chart events retained, significant timed Lua effects normalized; original full source in source/. Static noise layer retains original atlas and24FPS. Canonical song begins at audio/chart zero and is not the OLDvsNEW video montage.',encoding='utf8')
 print('DANCE ORIGINAL',len(characters),'actors',len(notes),'notes',len(events),'chart events',len(effects),'timed effects',duration,'seconds')
if __name__=='__main__':main()
