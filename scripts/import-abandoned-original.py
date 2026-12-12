"""Import Abandoned creator ZIP as inert chart, original pixels, audio and Lua data.
Never executes anything from the downloaded ZIP. Reuses local registered atlas packer.
"""
import pathlib,json,zipfile,hashlib,importlib.util,re,shutil,subprocess,collections
from PIL import Image,ImageDraw
ROOT=pathlib.Path(__file__).resolve().parents[1];ARCHIVE=ROOT/'tmp/timeline-review/abandoned-original.zip';SRC=ROOT/'tmp/timeline-review/abandoned-assets/PsychEngine/mods/Abandoned_Sprunki';OUT=ROOT/'assets/dance-video/original-abandoned';URL='./assets/dance-video/original-abandoned/'
def load(p):return json.loads(p.read_text(encoding='utf-8-sig'))
def main():
 OUT.mkdir(parents=True,exist_ok=True)
 with zipfile.ZipFile(ARCHIVE) as z:
  for item in z.infolist():
   n=item.filename
   if n.startswith('PsychEngine/mods/Abandoned_Sprunki/') and n.lower().endswith(('.png','.xml','.json','.lua','.ogg','.txt','.frag')):
    target=ROOT/'tmp/timeline-review/abandoned-assets'/n;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(z.read(item))
 # Only our reviewed local Python packer is imported; downloaded Lua is inert text.
 spec=importlib.util.spec_from_file_location('sprunkin_packer',ROOT/'scripts/import-sprunkin-original.py');packer=importlib.util.module_from_spec(spec);spec.loader.exec_module(packer);packer.IMAGES=SRC/'images';packer.OUT=OUT;packer.URL=URL
 originals=OUT/'originals';originals.mkdir(exist_ok=True);characters={};idmap={};images=set()
 for confpath in sorted((SRC/'characters').glob('*.json')):
  conf=load(confpath);key='abandoned-'+confpath.stem.lower();idmap[confpath.stem.lower()]=key
  characters[key]=packer.pack(key,conf);xml=packer.ET.parse(SRC/'images'/(conf['image']+'.xml')).getroot();first=xml[0].attrib;characters[key].update(sourceConfig=URL+'source/characters/'+confpath.name,sourceFrameSize=[int(first.get('frameWidth',first['width'])),int(first.get('frameHeight',first['height']))],sourceCameraPosition=conf.get('camera_position',[0,0]),healthIcon=conf.get('healthicon'),sourceAntialiasing=not conf.get('no_antialiasing',False));images.add(conf['image'])
  shutil.copy2(confpath,originals/confpath.name)
 for name in images:
  for ext in ['.png','.xml']:
   src=SRC/'images'/(name+ext);dst=originals/'images'/(name+ext);dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(src,dst)
 icons=OUT/'icons';icons.mkdir(exist_ok=True)
 with zipfile.ZipFile(ARCHIVE) as z:
  for c in characters.values():
   filename='icon-'+c['healthIcon']+'.png';paths=['PsychEngine/mods/Abandoned_Sprunki/images/icons/'+filename,'PsychEngine/assets/shared/images/icons/'+filename];source=next(p for p in paths if p in z.namelist());target=icons/filename;target.write_bytes(z.read(source));size=Image.open(target).size
   # Psych HealthIcon uses exactly two equal-width frames, not square cells.
   c['icon']={'image':URL+'icons/'+filename,'frames':2,'cell':[size[0]//2,size[1]],'sourceArchivePath':source}
 # Complete original phase, event and camera source, retained without execution.
 sourceOut=OUT/'source'
 for folder in ['characters','data','stages','custom_events','shaders']:
  for src in (SRC/folder).rglob('*'):
   if src.is_file():
    dst=sourceOut/src.relative_to(SRC);dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(src,dst)
 layers={};layerdir=OUT/'layers';layerdir.mkdir(exist_ok=True)
 for src in (SRC/'images').glob('*.png'):
  shutil.copy2(src,layerdir/src.name);im=Image.open(src);layers[src.stem.lower()]={'image':URL+'layers/'+src.name,'size':list(im.size),'sourceName':src.stem}
 for folder in ['icons','noteSkins']:
  for src in (SRC/'images'/folder).glob('*'):
   if src.suffix.lower() not in ['.png','.xml']:continue
   dst=layerdir/folder/src.name;dst.parent.mkdir(exist_ok=True);shutil.copy2(src,dst)
 stageDefs={}
 for p in (SRC/'stages').glob('*.lua'):
  code=p.read_text(encoding='utf-8-sig');parts=[]
  pat=r"make(Animated)?LuaSprite\('([^']+)'\s*,\s*'([^']*)'\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\)"
  for m in re.finditer(pat,code):
   animated,tag,image,x,y=m.groups();sf=re.search(r"setScrollFactor\('"+re.escape(tag)+r"'\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\)",code);sc=re.search(r"scaleObject\('"+re.escape(tag)+r"'\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\)",code);an=re.search(r"addAnimationByPrefix\('"+re.escape(tag)+r"'\s*,\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*(\d+)\s*,\s*(true|false)\)",code)
   match=next((key for key,c in characters.items() if c['sourceImage'].lower()==image.lower()),None)
   a={'tag':tag,'sourceImage':image,'position':[float(x),float(y)],'scale':list(map(float,sc.groups())) if sc else [1,1],'scrollFactor':list(map(float,sf.groups())) if sf else [1,1],'animated':bool(animated),'character':match,'image':URL+'layers/'+pathlib.Path(image).name+'.png' if not animated else None}
   if an:
    mapped=next((k for k,v in characters.get(match,{}).get('animations',{}).items() if v['sourcePrefix'].lower()==an[2].lower()),None)
    a['animation']={'name':an[1],'prefix':an[2],'fps':int(an[3]),'loop':an[4]=='true','packedAnimation':mapped}
   parts.append(a)
  order=re.findall(r"addLuaSprite\('([^']+)'",code);parts.sort(key=lambda a:order.index(a['tag']) if a['tag'] in order else -1)
  stageDefs[p.stem]={'layers':parts,'sourceLua':URL+'source/stages/'+p.name,'stage':load(p.with_suffix('.json'))}
 chart=load(SRC/'data/Abandoned/abandoned.json')['song'];notes=[];sections=[];sectionTime=0;bpm=chart['bpm'];step=0;sectionStarts=[];bpmChanges=[]
 for s in chart['notes']:
  if s.get('changeBPM'):
   bpm=s['bpm'];bpmChanges.append({'time':sectionTime,'bpm':bpm,'step':step})
  sectionStarts.append((step,sectionTime,bpm));sections.append({'time':sectionTime,'step':step,'bpm':bpm,'mustHitSection':bool(s['mustHitSection'])})
  for n in s['sectionNotes']:
   lane=int(n[1])
   if lane<0:continue
   player=bool(s['mustHitSection'])^(lane>=4);typ=n[3] if len(n)>3 else '';alt=typ=='Alt Animation' or bool(s.get('altAnim') and not player)
   notes.append({'time':n[0]/1000,'lane':lane%4,'side':'player' if player else 'dad','hit':player,'hold':n[2]/1000,'type':typ,'animation':'sing'+['LEFT','DOWN','UP','RIGHT'][lane%4]+('-alt' if alt else ''),'animate':typ!='No Animation'})
  steps=s.get('sectionBeats',s.get('lengthInSteps',16)/4)*4;sectionTime+=steps*60/bpm/4;step+=steps
 notes.sort(key=lambda n:(n['time'],n['side'],n['lane']))
 def st(v):
  s,t,b=next(a for a in reversed(sectionStarts) if a[0]<=v);return t+(v-s)*60/b/4
 allEvents=chart.get('events',[])+load(SRC/'data/Abandoned/events.json')['song'].get('events',[]);events=[];seen=set()
 for t,es in allEvents:
  for name,v1,v2 in es:
   identity=(round(t,4),name,v1,v2)
   if identity in seen:continue
   seen.add(identity);e={'time':t/1000,'name':name,'value1':v1,'value2':v2}
   if name=='Change Character':e.update(side={'bf':'player','dad':'dad','0':'player','1':'dad','2':'gf'}.get(v1.lower(),v1),character=idmap.get(v2.lower(),v2))
   if name=='Play Animation':e.update(side={'bf':'player','dad':'dad','':'dad','0':'player','1':'dad'}.get(v2.lower(),v2),animation=v1)
   events.append(e)
 events.sort(key=lambda e:e['time']);effects=[]
 for p in (SRC/'data/Abandoned').glob('*.lua'):
  code=p.read_text(encoding='utf-8-sig');matches=list(re.finditer(r'(?:if|elseif)\s+curStep\s*==\s*(\d+)\s+then',code))
  for i,m in enumerate(matches):
   block=code[m.end():matches[i+1].start() if i+1<len(matches) else len(code)];effects.append({'time':st(int(m[1])),'step':int(m[1]),'sourceFile':p.name,'sourceLua':block.strip()})
 phaseEvents=[{'time':0,'phase':'grayBG'},{'time':st(688),'step':688,'phase':'cuteBG'},{'time':st(2176),'step':2176,'phase':'grayBG2'},{'time':st(2960),'step':2960,'phase':'Black'}]
 actorEvents=[]
 for effect in effects:
  for m in re.finditer(r"addAnimationByPrefix\('([^']+)'\s*,\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*(\d+)\s*,\s*(true|false)\)",effect['sourceLua']):
   tag,name,prefix,fps,loop=m.groups();actor=next((a for s in stageDefs.values() for a in s['layers'] if a['tag']==tag),None);key=actor['character'] if actor else None
   mapped=next((k for k,v in characters.get(key,{}).get('animations',{}).items() if v['sourcePrefix'].lower()==prefix.lower()),None)
   actorEvents.append({'time':effect['time'],'step':effect['step'],'actor':tag,'character':key,'name':name,'sourcePrefix':prefix,'animation':mapped,'fps':int(fps),'loop':loop=='true'})
 # Original script.lua checks these independent ranges in this exact order.
 # Shared twoBeat state also preserves the double trigger at overlapping1696.
 periodicZoom=[];twoBeat=False
 for curStep in range(int(step)+1):
  for lo,hi,mod in [(1216,1472,4),(1600,1696,4),(1696,1728,2),(2304,2943,4)]:
   if lo<=curStep<=hi and curStep%mod==0:
    periodicZoom.append({'time':st(curStep),'step':curStep,'game':.015 if twoBeat else .01,'hud':.025 if twoBeat else .02});twoBeat=not twoBeat
 # Keep each canonical audio stem unchanged and create an audible sum for browser playback.
 audioDir=OUT/'audio';audioDir.mkdir(exist_ok=True);stems=sorted((SRC/'songs/Abandoned').glob('*.ogg'))
 for s in stems:shutil.copy2(s,audioDir/s.name)
 ff=ROOT/'tmp/ffmpeg-bin/package/ffmpeg.exe';args=[str(ff),'-y','-v','error']
 for s in stems:args+=['-i',str(s)]
 # Bundled older FFmpeg amix normalizes automatically; restore summed gain.
 args+=['-filter_complex',f'amix=inputs={len(stems)}:duration=longest:dropout_transition=0,volume={len(stems)}','-c:a','libvorbis','-q:a','5',str(audioDir/'mixed.ogg')];subprocess.run(args,check=True)
 probe=subprocess.run([str(ff),'-i',str(stems[0])],capture_output=True,text=True).stderr;m=re.search(r'Duration: (\d+):(\d+):([\d.]+)',probe);h,mi,se=map(float,m.groups());duration=h*3600+mi*60+se
 manifest={'source':'https://gamebanana.com/mods/602652','sourceDownload':'https://gamebanana.com/dl/1465343','archiveMd5':hashlib.md5(ARCHIVE.read_bytes()).hexdigest(),'method':'Read original ZIP data only. No downloaded program or Lua executed. Canonical chart/audio time starts0. Original source frames packed with per-animation offsets and trim registration.','characters':characters,'characterIds':idmap,'layers':layers,'stages':stageDefs,'track':{'id':'original-abandoned','name':'Abandoned','bpm':chart['bpm'],'bpmChanges':bpmChanges,'duration':duration,'sourceStart':0,'audioFile':URL+'audio/mixed.ogg','initial':{'dad':idmap[chart['player2'].lower()],'player':idmap[chart['player1'].lower()],'gf':None},'initialStage':chart['stage'],'notes':notes,'sections':sections,'events':events,'effectEvents':sorted(effects,key=lambda e:e['time']),'backgroundEvents':phaseEvents,'actorAnimationEvents':actorEvents,'periodicCameraZoomEvents':periodicZoom,'rawEvents':chart.get('events',[])},'audioStems':[URL+'audio/'+s.name for s in stems],'sourceStageScripts':[URL+'source/stages/'+p.name for p in (SRC/'stages').glob('*.lua')],'limitations':['Static background section is only one part of original code: Image Fade events mask/reveal loaded stages; preserve overlays and source event timings.','Camera code and all custom event Lua retained as inert source for native implementation.','No optical-video note timings used. Original source menus are excluded.']}
 (OUT/'metadata.json').write_text(json.dumps(manifest,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
 (OUT/'README.md').write_text('Original Abandoned Sprunki assets and chart\n\nSource: https://gamebanana.com/mods/602652\nOfficial ZIP: https://gamebanana.com/dl/1465343\nMod and song: MarbickManuelAngela / Prince Marbick. Original Sprunki: Nyankobflol. BF Sprunki skin credited by creator to https://gamebanana.com/mods/548826.\n\nAll artwork is original downloaded game artwork. Raw PNG/XML/character JSON retained in originals; game Lua retained as inert source text. Registered atlases apply original animation offsets before computing shared bounds. No downloaded executable or Lua was run.\n\nCanonical audio and chart start at 0. Original source video recording offsets and menus are excluded. Source stage Lua loads four layersets, while original Image Fade events mask/reveal them on the exact chart timeline. The metadata retains all original camera, character, overlay and animation events for native implementation.\n',encoding='utf-8')
 # Review contact sheet: original intro/normal/worried/sad/night/silhouette cast.
 keys=[k for k in characters if any(v in k for v in ['bf-intro','gray-intro','bf-sprunki','gray-sad','gray-verysad','gray-silhouette'])];sheet=Image.new('RGB',(5*320,len(keys)*500),'#777777');draw=ImageDraw.Draw(sheet)
 for row,key in enumerate(keys):
  c=characters[key];atlas=Image.open(OUT/(key+'.png'));cw,ch=c['cell']
  for col,anim in enumerate(['idle','singLEFT','singDOWN','singUP','singRIGHT']):
   if anim not in c['animations']:continue
   idx=c['animations'][anim]['frames'][0];im=atlas.crop((idx%c['columns']*cw,idx//c['columns']*ch,idx%c['columns']*cw+cw,idx//c['columns']*ch+ch));sheet.paste(im,(col*320,row*500),im);draw.text((col*320+5,row*500+480),key+' '+anim,fill='white')
 sheet.save(OUT/'contact-sheet.jpg');print('Imported',len(characters),'characters',len(notes),'notes',len(events),'events',len(effects),'script step blocks',duration,'sec',flush=True)
if __name__=='__main__':main()
