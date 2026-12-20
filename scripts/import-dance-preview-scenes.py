"""Import exact preview art and inert scene text from the retained original pack."""
import pathlib, zipfile, json, io, math, hashlib, re, xml.etree.ElementTree as ET
from PIL import Image

ROOT=pathlib.Path(__file__).resolve().parents[1]
ARCHIVE=ROOT/'outputs/sprunki-reference.zip'
BASE='(V2.1.0) Yet Another Sprunki FNF Mod/mods/Sprunki/'
OUT=ROOT/'assets/dance-menu/source-scenes'
z=zipfile.ZipFile(ARCHIVE)
def retain(source,destination):
 data=z.read(BASE+source);target=OUT/destination;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(data)
 result='./'+target.relative_to(ROOT).as_posix();manifest['originals'].append({'archiveEntry':BASE+source,'path':result,'sha256':hashlib.sha256(data).hexdigest()});return result
manifest={'archive':'outputs/sprunki-reference.zip','archiveSHA256':hashlib.sha256(ARCHIVE.read_bytes()).hexdigest(),'method':'Original PNG/XML/JSON and inert Lua only; no downloaded code executed; packed source idle frames, no authored poses.','characters':{},'scenes':{},'originals':[]}
def pack(character,image,prefix,fps,loop,flip,config=None):
 png=retain('images/'+image+'.png','characters/'+character+'/source.png')
 xml=retain('images/'+image+'.xml','characters/'+character+'/source.xml')
 raw=Image.open(ROOT/png[2:]).convert('RGBA')
 frames=[dict(e.attrib) for e in ET.fromstring((ROOT/xml[2:]).read_bytes()) if e.attrib.get('name','').startswith(prefix)]
 frames.sort(key=lambda f:f['name'])
 if not frames:raise ValueError('No original idle frames for '+character)
 bounds=[]
 for f in frames:
  x,y,w,h=[int(f[k]) for k in ['x','y','width','height']]
  bb=raw.crop((x,y,x+w,y+h)).getbbox() or (0,0,w,h);f['alpha']=bb
  ox=-int(f.get('frameX',0));oy=-int(f.get('frameY',0));bounds.append((bb[0]+ox,bb[1]+oy,bb[2]+ox,bb[3]+oy))
 left=min(b[0] for b in bounds);top=min(b[1] for b in bounds);right=max(b[2] for b in bounds);bottom=max(b[3] for b in bounds)
 cw,ch,columns=256,360,8;scale=min((cw-8)/(right-left),(ch-8)/(bottom-top))
 sheet=Image.new('RGBA',(cw*columns,ch*math.ceil(len(frames)/columns)))
 for i,f in enumerate(frames):
  x,y,w,h=[int(f[k]) for k in ['x','y','width','height']];bb=f['alpha']
  crop=raw.crop((x+bb[0],y+bb[1],x+bb[2],y+bb[3])).resize((max(1,round((bb[2]-bb[0])*scale)),max(1,round((bb[3]-bb[1])*scale))),Image.Resampling.LANCZOS)
  dx=round((cw-(right-left)*scale)/2+(-int(f.get('frameX',0))+bb[0]-left)*scale)
  dy=round(ch-4-(bottom-top)*scale+(-int(f.get('frameY',0))+bb[1]-top)*scale)
  sheet.alpha_composite(crop,(i%columns*cw+dx,i//columns*ch+dy))
 target=OUT/'characters'/character/'idle.runtime.png';sheet.save(target,optimize=True)
 art={'image':'./'+target.relative_to(ROOT).as_posix(),'cell':[cw,ch],'columns':columns,'flip':flip,'originalSourceFrames':True,'animations':{'idle':{'frames':list(range(len(frames))),'fps':fps,'loop':loop,'sourcePrefix':prefix,'sourceFrameCount':len(frames)}},'sourceFiles':[png,xml],'sourceFrameNames':[f['name'] for f in frames],'sourceImage':image,'registration':{'sourceBounds':[left,top,right,bottom],'packedScale':scale,'sourceUnitsPerCellPixel':1/scale,'offsetsBaked':True}}
 if config:art['sourceFiles'].append(retain(config,'characters/'+character+'/source.json'))
 manifest['characters'][character]=art

# Exact onCreate literal: addAnimationByPrefix(...,'anim',24.4,true).
pack('girlfriend','backdrop/girlfriend','anim',24.4,True,False)
black=json.loads(z.read(BASE+'characters/black.json'));idle=next(a for a in black['animations'] if a['anim']=='idle')
pack('black',black['image'],idle['name'],idle['fps'],idle.get('loop',False),black.get('flip_x',False),'characters/black.json')
manifest['characters']['girlfriend']['posterCompatible']=True
manifest['characters']['black']['posterCompatible']=False
manifest['characters']['black']['note']='Original black.json idle is a gray skull-faced character, visually different from the cover white-eye silhouette; retained as source evidence, not substituted into the poster.'
for variant,stage,folder,suffix in [('standard','sprunki','backdrop',''),('bf','sprunki-bf','backdrop','-bf'),('erect','sprunki-erect','erect backdrop','')]:
 lua=retain('stages/'+stage+'.lua',variant+'/stage.lua');stagejson='stages/'+stage+'.json';stagepath=None
 if BASE+stagejson in z.namelist():stagepath=retain(stagejson,variant+'/stage.json')
 layers=[]
 for number,tag,position,scale,scroll,front in [(1,'sky',[-250,-80],.8,.2,False),(2,'layer1',[-150,450],.8,.35,False),(3,'layer2',[-200,700],.9,.6,False),(4,'layer3',[-100,1050],.95,1,False),(6,'gradient',[-400,-125],.85,0,True),(5,'overlay',[-100,-125],.9,0,True)]:
  source=folder+'/'+str(number)+(suffix if number!=5 else '')
  image=retain('images/'+source+'.png',variant+'/'+str(number)+'.png')
  layers.append({'tag':tag,'sourceImage':source,'image':image,'position':position,'scale':[scale,scale],'scrollFactor':[scroll,scroll],'front':front})
 scene={'sourceLua':lua,'sourceStage':stagepath,'layers':layers,'note':'Literal original layer transforms; no archive Lua is executed. Erect Lua repeats overlay creation with the same tag; it is retained once as final same-tag sprite.'}
 scene['backgroundPaths']=[layer['image'] for layer in layers if not layer['front']]
 scene['overlayPaths']=[layer['image'] for layer in layers if layer['front']]
 if variant=='bf':scene['actors']=[{'id':'girlfriend','tag':'girlfriend','position':[1510,830],'scale':[.95,.95],'scrollFactor':[1,1],'front':True,'animation':'idle','sourceAnimation':'dance','sourcePrefix':'anim','fps':24.4,'loop':True}]
 manifest['scenes'][variant]=scene
(OUT/'metadata.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf8')
print(json.dumps({'characters':{k:len(v['sourceFrameNames']) for k,v in manifest['characters'].items()},'scenes':list(manifest['scenes'])}))
