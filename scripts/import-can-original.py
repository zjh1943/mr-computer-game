"""Import source PNG/XML/JSON only; no downloaded game code is executed."""
import pathlib,json,zipfile,importlib.util,shutil,xml.etree.ElementTree as ET
from PIL import Image,ImageDraw
ROOT=pathlib.Path(__file__).resolve().parents[1];OUT=ROOT/'assets/dance-video/original-can';OUT.mkdir(exist_ok=True)
spec=importlib.util.spec_from_file_location('source_pack',ROOT/'scripts/import-sprunkin-original.py');pack=importlib.util.module_from_spec(spec);spec.loader.exec_module(pack);pack.OUT=OUT;pack.URL='./assets/dance-video/original-can/'
z=zipfile.ZipFile(ROOT/'outputs/sprunki-reference.zip');base='(V2.1.0) Yet Another Sprunki FNF Mod/mods/Sprunki/'
raw=ROOT/'tmp/timeline-review/can-source-configs';raw.mkdir(exist_ok=True)
sources=[]
for who in ['oren','raddy','lime','durple','gray','simon','brud','funbot','tunner','sky','clukr']:
 for variant in ['', '-playable']:
  key=who+variant;name=base+'characters/'+key+'.json'
  if name not in z.namelist():continue
  c=json.loads(z.read(name));folder=raw/key;folder.mkdir(exist_ok=True)
  for ext in ['png','xml']:(folder/('atlas.'+ext)).write_bytes(z.read(base+'images/'+c['image']+'.'+ext))
  config=folder/'character.json';config.write_text(json.dumps(c),encoding='utf8');sources.append(('can-'+who+('-player' if variant else ''),config,folder/'atlas','https://gamebanana.com/mods/585004'))
sources.append(('can-funki-wenda',ROOT/'tmp/timeline-review/funki-wenda.json',ROOT/'tmp/timeline-review/NormalWenda','https://gamebanana.com/mods/556060'))
for who in ['Jevin','Vineria','FuntimeComputer','Jevin-Horror','Vineria-Horror']:
 folder=ROOT/'tmp/timeline-review/funky-assets/Sprunki Funky';config=folder/'characters'/f'{who}.json';c=json.loads(config.read_text());sources.append(('can-funky-'+who.lower(),config,folder/'images'/c['image'],'https://gamebanana.com/mods/556586'))
characters={}
for key,config,atlas,url in sources:
 c=json.loads(config.read_text());original=OUT/'source'/key;original.mkdir(parents=True,exist_ok=True)
 shutil.copyfile(config,original/'character.json');shutil.copyfile(atlas.with_suffix('.xml'),original/'atlas.xml')
 names=[f.attrib['name'] for f in ET.parse(atlas.with_suffix('.xml')).getroot()];available=[a for a in c['animations'] if any(n.startswith(a['name']) for n in names)]
 pack.IMAGES=atlas.parent;native=c['image'];conf={**c,'image':atlas.name,'animations':available};art=pack.pack(key,conf);art['sourceImage']=native
 art['unavailableSourceAnimations']=[a['anim'] for a in c['animations'] if a not in available]
 art.update(originalSourceFrames=True,sourceAuthoredDirections=True,source=url,sourceConfig='./assets/dance-video/original-can/source/'+key+'/character.json',sourceXml='./assets/dance-video/original-can/source/'+key+'/atlas.xml')
 if key.endswith('funtimecomputer'):art['sourceLimitations']='Original character JSON defines syllables, not four directional singing animations. Keep its real idle until the cover mapping is verified.'
 iconName=c.get('healthicon','face');icon=OUT/('icon-'+key+'.png');member=base+'images/icons/icon-'+iconName+'.png'
 local=atlas.parent.parent/'icons'/('icon-'+iconName+'.png')
 if member in z.namelist():icon.write_bytes(z.read(member))
 elif local.exists():shutil.copyfile(local,icon)
 elif (OUT/('icon-'+iconName+'.png')).exists():shutil.copyfile(OUT/('icon-'+iconName+'.png'),icon)
 if icon.exists():
  im=Image.open(icon);art['icon']={'image':'./assets/dance-video/original-can/'+icon.name,'frames':max(1,im.width//im.height)}
 characters[key]=art
stageRoot=ROOT/'tmp/timeline-review/bluey-can-assets/Bluey Can Can';shutil.copyfile(stageRoot/'images/background.png',OUT/'background.png');shutil.copyfile(stageRoot/'stages/blueycancan.lua',OUT/'stage.lua');shutil.copyfile(stageRoot/'stages/blueycancan.json',OUT/'stage.json')
metadata={'characters':characters,'background':'./assets/dance-video/original-can/background.png','stage':json.loads((OUT/'stage.json').read_text()),'backgroundPosition':[-200,-140],'source':'https://gamebanana.com/mods/434694','sourceArchiveMd5':'8e66f5a9f680a8a006abb44462f85a2f'}
(OUT/'metadata.json').write_text(json.dumps(metadata,ensure_ascii=False),encoding='utf8')
# Review source horror poses before any runtime assignment.
sheet=Image.new('RGB',(1100,720),'#777');d=ImageDraw.Draw(sheet)
for row,key in enumerate(['can-funky-jevin-horror','can-funky-vineria-horror']):
 art=characters[key];im=Image.open(ROOT/art['image']);cw,ch=art['cell']
 for col,name in enumerate(['idle','singLEFT','singDOWN','singUP','singRIGHT']):
  a=art['animations'][name];i=a['frames'][0];crop=im.crop((i%art['columns']*cw,i//art['columns']*ch,i%art['columns']*cw+cw,i//art['columns']*ch+ch));crop.thumbnail((215,335));sheet.paste(crop,(col*220,row*360),crop);d.text((col*220,row*360+340),key+' '+name,fill='white')
sheet.save(ROOT/'tmp/timeline-review/can-horror-original-review.jpg')
