"""Literal cover cutouts: RGB pixels are copied unchanged; only binary alpha is added."""
from PIL import Image
import pathlib, hashlib, json, collections
ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=ROOT/'assets/dance-menu/source-scenes/props';OUT.mkdir(parents=True,exist_ok=True)
def connected(seeds,allowed,w,h):
 seen=set();queue=collections.deque(seeds)
 while queue:
  x,y=queue.popleft()
  if x<0 or y<0 or x>=w or y>=h or (x,y) in seen or not allowed(x,y):continue
  seen.add((x,y));queue.extend([(x-1,y),(x+1,y),(x,y-1),(x,y+1)])
 return seen
def background(rgb):
 r,g,b=rgb
 return (g>80 and g>r*1.2 and g>b*1.25) or (b>160 and g>120 and r<160 and b>r*1.2) or (min(rgb)>190 and max(rgb)-min(rgb)<45)
specs=[
 ('computer-on-stand','sprunki-cover.jpg',[246,101,61,99],[275,125],40),
 ('clipped-white-eye-cameo','erect-cover.jpg',[416,45,64,138],[450,95],10),
 ('angled-monitor','erect-cover.jpg',[43,222,222,93],[120,280],30),
 ('unidentified-pink-fragment','erect-cover.jpg',[0,224,44,49],[10,250],20)
]
result=[]
for name,source,bounds,seed,z in specs:
 sourcepath=ROOT/'assets/dance-menu'/source;sourcebytes=sourcepath.read_bytes();original=Image.open(sourcepath).convert('RGB')
 x,y,w,h=bounds;crop=original.crop((x,y,x+w,y+h));pixels=crop.load()
 border=[(i,0) for i in range(w)]+[(i,h-1) for i in range(w)]+[(0,i) for i in range(h)]+[(w-1,i) for i in range(h)]
 # Black's white eye is enclosed by its outline. Only background components
 # reaching the crop border are erased; closed white details stay intact.
 erased=connected(border,lambda a,b:background(pixels[a,b]),w,h)
 if name=='angled-monitor':
  # A neighboring yellow actor touches the crop's lower-right edge; its
  # bright yellow pixels are not part of the grayscale monitor artwork.
  erased|={(a,b) for a in range(w) for b in range(h) if pixels[a,b][0]>60 and pixels[a,b][1]>60 and pixels[a,b][2]<min(pixels[a,b][0],pixels[a,b][1])*.7}
 if name=='computer-on-stand':
  # Original open stand windows contain sky/grass separated by thin rails.
  erased|=connected([(a,b) for a in range(w) for b in range(max(0,153-y),h) if background(pixels[a,b])],lambda a,b:background(pixels[a,b]),w,h)
 kept=connected([(seed[0]-x,seed[1]-y)],lambda a,b:(a,b) not in erased,w,h)
 if name=='computer-on-stand':
  # The source logo overlaps the bottom of the stand. Keep only visible
  # original stand/tower strips there; the separately sourced logo is drawn
  # above this prop, never reconstructed behind the source lettering.
  kept={(a,b) for a,b in kept if y+b<181 or 250<=x+a<=255 or 271<=x+a<=299}
 output=crop.convert('RGBA');output.putalpha(Image.new('L',(w,h),0));outpixels=output.load()
 for a,b in kept:outpixels[a,b]=(*pixels[a,b],255)
 # Strong guarantee: no RGB fabrication or source-pixel replacement occurred.
 assert all(outpixels[a,b][:3]==pixels[a,b] for a,b in kept)
 assert kept and len(kept)<w*h*.98,(name,len(kept),w*h)
 digest=hashlib.sha256(sourcebytes+json.dumps(bounds).encode()+output.getchannel('A').tobytes()).hexdigest()[:12]
 target=OUT/(name+'-'+digest+'.png');output.save(target,optimize=True)
 saved=Image.open(target).convert('RGBA')
 assert all(saved.getpixel((a,b))==(*pixels[a,b],255) for a,b in kept)
 for stale in OUT.glob(name+'-*.png'):
  if stale!=target and stale.resolve().parent==OUT.resolve():stale.unlink()
 result.append({'id':name,'image':'./'+target.relative_to(ROOT).as_posix(),'bounds':bounds,'z':z,'render':'literal-cover-cutout','source':'./'+sourcepath.relative_to(ROOT).as_posix(),'sourceSHA256':hashlib.sha256(sourcebytes).hexdigest(),'imageSHA256':hashlib.sha256(target.read_bytes()).hexdigest(),'maskMethod':'Binary alpha only: edge-connected green/sky/white background removal; retain connected original object; closed outline interiors preserved. Computer stand open sky/grass windows explicitly seeded below source y153, strips below y181 avoid overlapping source title. Monitor neighboring edge-connected yellow actor excluded. No inpaint, recolor, new pixels or invented body.','opaquePixelCount':len(kept),'pixelCount':w*h,'originalClipping':True})
(OUT/'metadata.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf8')
print(json.dumps([{'id':p['id'],'bounds':p['bounds'],'opaque':p['opaquePixelCount']} for p in result]))
