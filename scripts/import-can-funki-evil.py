"""Import the exact original Funki actor observed in CWK's opening/horror Gray slots.

The video's visual character is named wendaEVIL in the original engine JSON.
Only original local PNG/XML/JSON/healthicon data are read; no mod code executes.
"""
import pathlib,json,importlib.util,shutil,hashlib
from PIL import Image,ImageDraw
R=pathlib.Path(__file__).resolve().parents[1];O=R/'assets/dance-video/original-can';S=R/'tmp/newphase-exact/funki-source/FNF-Funki/assets/shared'
spec=importlib.util.spec_from_file_location('source_pack',R/'scripts/import-sprunkin-original.py');pack=importlib.util.module_from_spec(spec);spec.loader.exec_module(pack)
pack.OUT=O;pack.URL='./assets/dance-video/original-can/';pack.IMAGES=S/'images'
key='can-funki-wenda-evil';config=S/'characters/wendaEVIL.json';c=json.loads(config.read_text());art=pack.pack(key,c)
source=O/'source'/key;source.mkdir(exist_ok=True)
for path,name in [(config,'character.json'),(S/'images/characters/SprunkiFNF.png','atlas.png'),(S/'images/characters/SprunkiFNF.xml','atlas.xml')]:shutil.copyfile(path,source/name)
raw=(O/(key+'.png')).read_bytes();runtime=key+'-'+hashlib.sha256(raw).hexdigest()[:10]+'.runtime.png';(O/runtime).write_bytes(raw);art['image']='./assets/dance-video/original-can/'+runtime
icon=O/'icon-can-funki-wenda-evil.png';shutil.copyfile(R/'tmp/newphase-exact/funki-icons/icon-wendigo.png',icon);w,h=Image.open(icon).size
art.update(name='温达·恐怖',originalSourceFrames=True,sourceAuthoredDirections=True,source='https://gamebanana.com/mods/556060',sourceConfig='./'+(source/'character.json').relative_to(R).as_posix(),sourceXml='./'+(source/'atlas.xml').relative_to(R).as_posix(),sourceAtlas='./'+(source/'atlas.png').relative_to(R).as_posix(),icon={'image':'./'+icon.relative_to(R).as_posix(),'frames':max(1,w//h)},sourceMatch={'video':'CWK0QuJANsk','segments':[{'side':'player','time':0},{'side':'player','time':57.8}],'engineCharacter':'wendaEVIL','atlas':'characters/SprunkiFNF','note':'The cover visually reuses Funki wendaEVIL in the slots previously labeled gray/horror. Source identity is retained.'})
(O/'funki-evil-metadata.json').write_text(json.dumps({key:art},ensure_ascii=False,indent=2),encoding='utf8')
p=R/'dance-video-data.js';s=p.read_text(encoding='utf8');a=s.index('const data=')+11;b=s.index(';if(typeof module',a);d=json.loads(s[a:b]);d['characters'][key]=art;t=next(t for t in d['tracks'] if t['sourceVideo']=='CWK0QuJANsk');t['initial']['player']=key;t['lead']=key
for e in t['events']:
 if e['side']=='player' and e.get('sourceCharacter')=='gray':e.update(character=key,sourceVerified=True,sourceEngineCharacter='wendaEVIL')
t['sourceCastCoverage']['missing']=[e for e in t['sourceCastCoverage']['missing'] if not(e['side']=='player' and e['character']=='gray')];t['sourceCastCoverage']['originalSegments']=15
t['sourceAssets']=list(dict.fromkeys(t['sourceAssets']+[art['image'],art['icon']['image']]))
p.write_text(s[:a]+json.dumps(d,ensure_ascii=False,separators=(',',':'))+s[b:],encoding='utf8')
sheet=Image.open(O/runtime).convert('RGBA');cw,ch=art['cell'];review=Image.new('RGB',(cw*5,ch+25),'#888888');draw=ImageDraw.Draw(review)
for i,pose in enumerate(['idle','singLEFT','singDOWN','singUP','singRIGHT']):
 n=art['animations'][pose]['frames'][0];cell=sheet.crop((n%art['columns']*cw,n//art['columns']*ch,n%art['columns']*cw+cw,n//art['columns']*ch+ch));review.paste(cell,(cw*i,0),cell);draw.text((cw*i+4,ch+4),pose,fill='white')
review.save(O/'funki-evil-review.jpg',quality=94)
print('Imported exact original Funki actor; remaining CWK missing segments:',len(t['sourceCastCoverage']['missing']))
