"""Deduplicate byte-identical registered cells; preserve original animation timing/pixels."""
import copy,hashlib,json,math,pathlib
from PIL import Image
ROOT=pathlib.Path(__file__).resolve().parents[1]
def deduplicate_atlas(image,animations,cell,columns):
 w,h=cell;unique=[];lookup={};mapping={}
 for frame in sorted({f for a in animations.values() for f in a['frames']}):
  crop=image.crop((frame%columns*w,frame//columns*h,frame%columns*w+w,frame//columns*h+h));key=hashlib.sha256(crop.tobytes()).digest()
  if key not in lookup:lookup[key]=len(unique);unique.append(crop)
  mapping[frame]=lookup[key]
 out=Image.new('RGBA',(w*columns,h*math.ceil(len(unique)/columns)))
 for i,crop in enumerate(unique):out.paste(crop,(i%columns*w,i//columns*h))
 mapped=copy.deepcopy(animations)
 for anim in mapped.values():anim['frames']=[mapping[f] for f in anim['frames']]
 return out,mapped,mapping
def pack(folder):
 path=ROOT/'assets/dance-video'/folder/'metadata.json';data=json.loads(path.read_text(encoding='utf8'));before=after=0
 for id,art in data['characters'].items():
  original=art.get('originalPackedImage',art['image']);animations=art.get('sourceAnimations',art['animations']);image=Image.open(ROOT/original.removeprefix('./')).convert('RGBA')
  output,mapped,mapping=deduplicate_atlas(image,animations,art['cell'],art['columns']);runtime=original.removesuffix('.png')+'.runtime.png';output.save(ROOT/runtime.removeprefix('./'),optimize=True)
  before+=image.width*image.height*4;after+=output.width*output.height*4
  art.update(originalPackedImage=original,sourceAnimations=animations,animations=mapped,image=runtime,sourceFrameCount=max(mapping)+1,uniqueFrameCount=len(set(mapping.values())),runtimeFrameMap=mapping)
 path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf8');print(folder,'decoded atlas bytes',round(before/1048576,1),'->',round(after/1048576,1),'MiB',flush=True)
if __name__=='__main__':
 for folder in ['original-sprunkin','original-dance-or-die','original-abandoned','original-temu','original-can']:pack(folder)
