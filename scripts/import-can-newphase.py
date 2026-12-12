"""Pack source-video reconstructions; never fall back to rejected legacy cells."""
import json,hashlib,io
import numpy as np
from pathlib import Path
from PIL import Image,ImageOps,ImageDraw
R=Path(__file__).resolve().parents[1];O=R/'assets/dance-video/original-can';P=O/'newphase-source'
rows=json.loads((P/'manifest.json').read_text(encoding='utf8'));poses=['idle','left','down','up','right'];names={'oren':'奥伦','lime':'奥瓦克斯','durple':'德普','gray':'格雷','simon':'西蒙','brud':'布鲁德','funbot':'机器人','tunner':'坦纳','computer':'电脑先生'}
metadata={};reviews=[]
for char,name in names.items():
 entries={r['pose']:r for r in rows if r['character']==char};assert set(entries)==set(poses)
 raw={p:Image.open(P/entries[p]['file']).convert('RGBA')for p in poses}
 scale=384/max(im.getbbox()[3]-im.getbbox()[1]for im in raw.values())
 sheet=Image.new('RGBA',(320*5,400));provenance=[]
 for i,pose in enumerate(poses):
  r=entries[pose];im=raw[pose];draw=None
  if not r['preparedCell']:
   im=im.crop(im.getbbox());sourceSize=list(im.size);bottom=im.getchannel('A').crop((0,max(0,im.height-5),im.width,im.height)).getbbox();anchor=(bottom[0]+bottom[2])/2 if bottom else im.width/2
   im=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.LANCZOS)
   dx=max(0,min(320-im.width,round(160-anchor*scale)));dy=396-im.height;draw=dict(scale=scale,sourceSize=sourceSize,outputSize=list(im.size),destination=[dx,dy])
   cell=Image.new('RGBA',(320,400));cell.alpha_composite(im,(dx,dy));im=cell
  elif im.size!=(320,400):im=im.resize((320,400),Image.Resampling.LANCZOS)
  # Normalize to dad-facing storage. Runtime mirrors the entire player canvas.
  if r['outputOrientation']=='player':im=ImageOps.mirror(im)
  alpha=np.array(im.getchannel('A'));ys,xs=np.where(alpha>100);top=int(ys.min());bottom=int(ys.max());head=np.where(alpha[top+20:min(top+170,bottom-40)]>100)[1];feet=np.where(alpha[max(0,bottom-4):bottom+1]>100)[1]
  geometry=dict(headX=float(np.mean(head)),footX=float(np.mean(feet)))
  sheet.alpha_composite(im,(i*320,0));provenance.append(dict(r,frame=i,frameDraw=draw,geometry=geometry))
 packed=io.BytesIO();sheet.save(packed,format='PNG',optimize=True);encoded=packed.getvalue();image='can-newphase-'+char+'-'+hashlib.sha256(encoded).hexdigest()[:10]+'.runtime.png';(O/image).write_bytes(encoded)
 # Health portraits use this actual new idle face instead of the old mod icon.
 first=sheet.crop((0,0,320,400));bb=first.getbbox();head=first.crop((bb[0],bb[1],bb[2],min(bb[3],bb[1]+round((bb[3]-bb[1])*.58))))
 head.thumbnail((145,145));icon=Image.new('RGBA',(300,150));icon.alpha_composite(head,((150-head.width)//2,150-head.height));icon.alpha_composite(head,(150+(150-head.width)//2,150-head.height));packed=io.BytesIO();icon.save(packed,format='PNG');encoded=packed.getvalue();iconname='icon-can-newphase-'+char+'-'+hashlib.sha256(encoded).hexdigest()[:10]+'.png';(O/iconname).write_bytes(encoded)
 animations={('idle' if p=='idle' else 'sing'+p.upper()):{'frames':[i],'fps':30,'loop':False,'sourcePose':p}for i,p in enumerate(poses)}
 art=dict(name=name,image='./assets/dance-video/original-can/'+image,cell=[320,400],columns=5,animations=animations,flip=False,originalSourceFrames=True,sourceAuthoredDirections=True,sourceVideoReconstruction=True,source='https://www.youtube.com/watch?v=Xp0wclT7zaA',observedPoses=provenance,icon=dict(image='./assets/dance-video/original-can/'+iconname,frames=2),sourceMethod='Observed video RGB plus explicitly documented source-reference contour tracing and donor registration around HUD. Reconstructed alpha; not original engine atlas.')
 metadata['can-newphase-'+char]=art;metadata['can-newphase-'+char+'-player']=dict(art)
 reviews.append((char,sheet))
(O/'newphase-metadata.json').write_text(json.dumps(metadata,ensure_ascii=False,indent=2),encoding='utf8')
contact=Image.new('RGB',(1600,420*len(reviews)),'#63717c');d=ImageDraw.Draw(contact)
for i,(c,sheet)in enumerate(reviews):contact.paste(sheet,(0,i*420),sheet);d.text((4,i*420+402),c,fill='white')
contact.save(O/'newphase-pose-review.jpg',quality=94)
