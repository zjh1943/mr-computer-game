"""Import exact original too-cheap-old song from official Vs Temu Gray pack.

GameBanana616717/file1608735. Reads inert original images/XML/JSON/Lua/audio;
never executes downloaded code. Source video a7maCc5wNCs shows this OLD chart,
not the shorter newer too-cheap chart included in the same official archive.
"""
import pathlib,json,shutil,re,subprocess,importlib.util,hashlib
import xml.etree.ElementTree as ET
from PIL import Image,ImageDraw
ROOT=pathlib.Path(__file__).resolve().parents[1]
SRC=ROOT/'tmp/source-packs-independent/temu-gray/vsTemuGray - copia/mods/VS Temu Gray'
OUT=ROOT/'assets/dance-video/original-temu';URL='./assets/dance-video/original-temu/'
def load(p):return json.loads(p.read_text(encoding='utf8'))
def main():
 OUT.mkdir(parents=True,exist_ok=True);sourceOut=OUT/'source';sourceOut.mkdir(exist_ok=True)
 spec=importlib.util.spec_from_file_location('original_registration',ROOT/'scripts/import-sprunkin-original.py');helper=importlib.util.module_from_spec(spec);spec.loader.exec_module(helper);helper.IMAGES=SRC/'images';helper.OUT=OUT;helper.URL=URL
 names=['temuEXE-old','bf','gf','temuexe_one','temuEXE'];mapping={n:'temu-original-'+n.lower() for n in names};characters={}
 for name in names:
  config=load(SRC/'characters'/f'{name}.json');key=mapping[name];art=helper.pack(key,config);atlas=list(ET.parse(SRC/'images'/(config['image']+'.xml')).getroot());first=atlas[0].attrib
  art.update(name={'bf':'Boyfriend · Sprunki source','gf':'Girlfriend · Sprunki source','temuEXE-old':'Temu Gray · original old version','temuEXE':'Temu Gray · transformed','temuexe_one':'Temu Gray · dialogue'}[name],originalSource=True,sourceCharacter=name,sourceCameraPosition=config.get('camera_position',[0,0]),sourceInitialFrameSize=[int(first.get('frameWidth',first['width'])),int(first.get('frameHeight',first['height']))],sourceAnimationConfig=config['animations'])
  icon=SRC/'images/icons'/(config.get('healthicon',name)+'.png')
  if not icon.exists():icon=SRC/'images/icons'/('icon-'+config.get('healthicon',name)+'.png')
  if not icon.exists():
   choices=[p for p in (SRC/'images/icons').glob('*.png') if p.name.lower()==icon.name.lower()];icon=choices[0] if choices else icon
  if icon.exists():shutil.copy2(icon,OUT/icon.name);art['icon']={'image':URL+icon.name,'frames':max(1,Image.open(icon).width//150)}
  if 'idle' not in art['animations']:
   if 'danceLeft' in art['animations']:art['animations']['idle']=art['animations']['danceLeft'].copy();art['idleDanceAlternates']=['danceLeft','danceRight']
   elif 'dialogue' in art['animations']:art['animations']['idle']=art['animations']['dialogue'].copy()
  characters[key]=art;shutil.copy2(SRC/'characters'/f'{name}.json',sourceOut/f'{name}.json');shutil.copy2(SRC/'images'/(config['image']+'.xml'),sourceOut/(name+'.xml'))
 chart=load(SRC/'data/too-cheap-old/too-cheap-old.json');notes=[];sections=[];changes=[];bpm=chart['bpm'];step=0;time=0
 for section in chart['notes']:
  if section.get('changeBPM'):bpm=section['bpm'];changes.append(dict(time=time,bpm=bpm,step=step))
  sections.append(dict(time=time,step=step,bpm=bpm,mustHitSection=bool(section['mustHitSection'])))
  for raw in section['sectionNotes']:
   lane=int(raw[1]);player=bool(section['mustHitSection'])^(lane>=4);typ=raw[3] if len(raw)>3 else '';alt=typ=='Alt Animation' or bool(section.get('altAnim') and not player)
   notes.append(dict(time=raw[0]/1000,lane=lane%4,side='player' if player else 'dad',hit=player,hold=raw[2]/1000,type=typ,animation='sing'+['LEFT','DOWN','UP','RIGHT'][lane%4]+('-alt' if alt else ''),animate=typ!='No Animation'))
  steps=section.get('sectionBeats',section.get('lengthInSteps',16)/4)*4;time+=steps*60/bpm/4;step+=steps
 notes.sort(key=lambda n:(n['time'],n['side'],n['lane']));events=[];effects=[];captions=[]
 for t,items in chart['events']:
  for name,v1,v2 in items:
   e=dict(time=t/1000,name=name,value1=v1,value2=v2)
   if name=='Change Character':e.update(side={'bf':'player','0':'player','dad':'dad','1':'dad','gf':'gf','2':'gf'}.get(str(v1),v1),character=mapping.get(v2,v2))
   if name=='Play Animation':e.update(side={'bf':'player','0':'player','dad':'dad','1':'dad','gf':'gf','2':'gf'}.get(str(v2),v2),animation=v1)
   if name=='lyrics but evil':captions.append(dict(time=t/1000,text=v1,color=v2 or None))
   if name=='red flash':effects.append(dict(time=t/1000,kind='flash',color='FF0000',duration=float(v1 or 1),easing='expoOut'))
   if name=='bopangle':effects.append(dict(time=t/1000,kind='hudBeatAngle',intensity=float(v1 or 10),enabled=float(v1 or 10)!=0))
   events.append(e)
 def step_time(wanted):
  section=next(s for s in reversed(sections) if s['step']<=wanted);return section['time']+(wanted-section['step'])*60/section['bpm']/4
 effects += [dict(time=0,kind='tint',targets=['player','dad','gf'],color='A38888'),dict(time=0,kind='cameraFollow',position=[750,-700]),dict(time=0,kind='cameraTween',axis='y',to=500,duration=10,easing='sineOut'),dict(time=0,kind='cameraZoom',to=.5,duration=17,easing='sineOut'),dict(time=step_time(160*4),beat=160,kind='cameraZoom',to=.9,duration=17,easing='quadIn')]
 effects.sort(key=lambda e:e['time'])
 layerOut=OUT/'layers';layerOut.mkdir(exist_ok=True);layers={};defs=[('sky','pyramixedHorrorBGsky',[-1850,-900],[2.2,2.2],[.3,.3]),('hills','pyramixedHorrorBGhills',[-1850,-800],[2.2,2.2],[.7,.7]),('land','pyramixedHorrorBGland',[-2000,-1000],[2.7,2.7],[.9,.9]),('bodies','pyramixedHORRORbodies',[-400,-60],[1.1,1.1],[.9,.9])]
 for key,image,pos,scale,scroll in defs:
  file=SRC/'images'/(image+'.png');shutil.copy2(file,layerOut/file.name);layers[key]=dict(image=URL+'layers/'+file.name,position=pos,scale=scale,scrollFactor=scroll,alpha=1)
 # Source background snapshot at the scripted introductory camera end position.
 camera=[750,500];zoom=.7;scroll=[camera[0]-640/zoom,camera[1]-360/zoom];background=Image.new('RGBA',(1280,720),'black')
 for key,image,pos,scale,sf in defs:
  im=Image.open(SRC/'images'/(image+'.png')).convert('RGBA');im=im.resize((round(im.width*scale[0]*zoom),round(im.height*scale[1]*zoom)),Image.Resampling.LANCZOS);background.alpha_composite(im,(round((pos[0]-scroll[0]*sf[0])*zoom),round((pos[1]-scroll[1]*sf[1])*zoom)))
 background.convert('RGB').save(OUT/'background-source.png',optimize=True)
 for folder in ['data/too-cheap-old','custom_events','stages']:
  dest=sourceOut/folder;dest.mkdir(parents=True,exist_ok=True)
  for f in (SRC/folder).glob('*'):
   if f.suffix in ['.json','.lua','.txt']:shutil.copy2(f,dest/f.name)
 audioSrc=SRC/'songs/too-cheap-old';[shutil.copy2(audioSrc/n,OUT/n) for n in ['Inst.ogg','Voices.ogg']]
 ff=ROOT/'tmp/ffmpeg-bin/package/ffmpeg.exe'
 subprocess.run([str(ff),'-loglevel','error','-i',str(OUT/'Inst.ogg'),'-i',str(OUT/'Voices.ogg'),'-filter_complex','[0:a][1:a]amix=inputs=2:duration=longest:dropout_transition=0,volume=2,alimiter=limit=0.98[a]','-map','[a]','-c:a','libvorbis','-q:a','5','-y',str(OUT/'Mixed.ogg')],check=True)
 probe=subprocess.run([str(ff),'-i',str(OUT/'Mixed.ogg')],capture_output=True,text=True).stderr;m=re.search(r'Duration: (\d+):(\d+):([\d.]+)',probe);h,mins,s=map(float,m.groups());duration=h*3600+mins*60+s
 metadata=dict(modSource='https://gamebanana.com/mods/616717',downloadSource='https://gamebanana.com/dl/1608735',matchingVideo='https://www.youtube.com/watch?v=a7maCc5wNCs',characters=characters,layers=layers,stage=load(SRC/'stages/pyramixedBGhorror.json'),backgrounds={'source-stage':dict(image=URL+'background-source.png',staticSnapshot=True,camera=camera,zoom=zoom)},backgroundActors=[dict(id='gf',character=mapping['gf'],position=[400,130],animation='danceLeft')],
 track=dict(id='original-temu',name='TEMU GRAY · Too Cheap (Original)',bpm=chart['bpm'],bpmChanges=changes,duration=duration,sourceStart=0,audioFile=URL+'Mixed.ogg',initial={'dad':mapping['temuEXE-old'],'player':mapping['bf'],'gf':mapping['gf']},notes=notes,sections=sections,events=events,effectEvents=effects,captions=captions,rawEvents=chart['events']),
 audioSource=dict(inst=URL+'Inst.ogg',voices=URL+'Voices.ogg',mixed=URL+'Mixed.ogg',note='Original Inst and Voices preserved. Mixed sums both original stems at unity gain with peak limiter0.98, no invented vocals.'),provenance=dict(archive='vstemugray_b31c9.zip',archiveMD5=hashlib.md5((ROOT/'tmp/source-packs-independent/vstemugray.zip').read_bytes()).hexdigest(),chart='data/too-cheap-old/too-cheap-old.json',credits=['pyramix — creator,composer,artist,spriter','Bluestar1570 — spriter,voiceactor,TemuGray creator','GingerTheCalico — background artist','ThatPizzaTowerFan — spriter'],method='Original PNG/XML/JSON/Lua/audio only. Never executed downloaded programs or scripts. Original source frames and registration retained. No generated art.'))
 (OUT/'metadata.json').write_text(json.dumps(metadata,ensure_ascii=False,separators=(',',':')),encoding='utf8')
 contact=Image.new('RGB',(1600,len(characters)*480),'#25303a');draw=ImageDraw.Draw(contact)
 for row,(key,art) in enumerate(characters.items()):
  sheet=Image.open(OUT/(key+'.png'));cw,ch=art['cell']
  for col,anim in enumerate(['idle','singLEFT','singDOWN','singUP','singRIGHT']):
   if anim not in art['animations']:continue
   frame=art['animations'][anim]['frames'][0];im=sheet.crop((frame%8*cw,frame//8*ch,frame%8*cw+cw,frame//8*ch+ch));contact.paste(im,(col*320,row*480),im);draw.text((col*320+4,row*480+4),key+' '+anim,fill='white')
 contact.save(OUT/'contact-sheet.jpg',quality=94)
 (OUT/'README.md').write_text('Official Vs. TEMU GRAY GameBanana616717 file1608735, exact too-cheap-old chart shown in a7maCc5wNCs. Newer too-cheap is a different shorter song and is excluded. Original1090heads,5BPMchanges,313source chart events,original complete audio/songtimezero. Intro firstnote34.9091s is retained. Character XML trim and animation offsets baked into shared registration, never apply offsets twice. Source actors and GF, original stage layers, captions, events and Lua retained as inert data; no source code executed. Inst.ogg and Voices.ogg originals preserved; Mixed.ogg combines them without new audio content. Contact sheet poses are unmirrored source orientation; runtime uses flip_x XOR isPlayer.',encoding='utf8')
 print('TEMU ORIGINAL',len(characters),'actors',len(notes),'notes',len(events),'events',len(changes),'BPMchanges',duration,'seconds')
if __name__=='__main__':main()
