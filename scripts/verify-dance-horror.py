import sys,json,subprocess,zipfile
from pathlib import Path
sys.path.insert(0,'tmp/audio-python')
import soundfile as sf
r=Path.cwd();z=zipfile.ZipFile('outputs/sprunki-reference.zip');base='(V2.1.0) Yet Another Sprunki FNF Mod/mods/Sprunki/'
data=json.loads(subprocess.check_output(['node','-e',"process.stdout.write(JSON.stringify(require('./dance-horror-data')))"]))
assert len(data['tracks'])==2
for t in data['tracks']:
 assert t['reference'];assert t['horror']==(t['id']=='horror-foredoomed');slug=t['id'].removeprefix('horror-');j=json.loads(z.read(base+'data/'+slug+'/'+slug+'.json'));j=j['song'] if isinstance(j.get('song'),dict) else j
 expected=[]
 for section in j['notes']:
  for n in section['sectionNotes']:
   if n[1]<0:continue
   hit=n[1]<4 if j.get('format')=='psych_v1_convert' else bool(section['mustHitSection'])!=(n[1]>=4)
   typ=n[3] if len(n)>3 else '';side='gf' if typ=='GF Sing' or (section.get('gfSection') and hit==bool(section['mustHitSection'])) else 'player' if hit else 'dad'
   expected.append((round(n[0]/1000,5),int(n[1])%4,side,round(n[2]/1000,5)))
 expected.sort(key=lambda n:n[0]);actual=[(n['time'],n['lane'],n['side'],n['hold']) for n in t['notes']];assert expected==actual,slug
 info=sf.info(t['audioFile'].removeprefix('./'));assert abs(info.duration-t['duration'])<.01
 assert (r/t['horrorBackground'].removeprefix('./')).exists()
 ids=set(t['initial'].values())|{e['character'] for e in t['events']};ids.discard(None)
 for id in ids:assert id in data['characters'] and (r/data['characters'][id]['image'].removeprefix('./')).exists(),id
 print(slug,len(actual),'original notes and full local audio verified')
for id in ['grayscared','wendakiller','simoned','orened']:assert 'icon' in data['characters'][id]
print('Both horror tracks and source icons verified')
