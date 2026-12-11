"""Assemble newly drawn source-specific poses into registered game atlases.

The six-column source sheets are new imagegen assets made from the actual
performance screenshots: idle, left, down, up, right, and head portrait.
No old DanceReference/DanceCast image is read by this assembler.
"""
import pathlib,json,math
import numpy as np
from PIL import Image

ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=ROOT/'assets/dance-video';(OUT/'characters').mkdir(exist_ok=True);(OUT/'icons').mkdir(exist_ok=True)
ACTORS={
 'new-wenda':('温达 · 新阶段','Xp0wclT7zaA'),
 'antenna-oren':('奥伦 · 天线版','Xp0wclT7zaA'),
 'tv-oren':('奥伦 · 电视版','viyK3zCJzkM'),
 'swap-oren':('奥伦 · 交换版','viyK3zCJzkM'),
 'broken-gray':('格雷 · 折颈版','CWK0QuJANsk'),
 'glitched-tunner':('坦纳 · 故障版','oi3FTvGrsLA'),
 'new-tunner':('坦纳 · 新演出','oi3FTvGrsLA'),
 'temu-gray':('格雷 · Temu版','a7maCc5wNCs'),
 'temu-blue':('蓝色歌手 · Temu版','a7maCc5wNCs'),
 'suit-wenda':('温达 · 西装舞蹈版','MVxfR1G0Evs'),
 'bucket-sky':('小天 · 废弃世界','MjXmdvo7pTM'),
 'sprunkin-sky':('小天 · Sprunkin版','Rl0rrnO-5uQ'),
}
CAST={
 'oi3FTvGrsLA':('new-tunner','glitched-tunner'),
 'CWK0QuJANsk':('broken-gray','new-wenda'),
 'viyK3zCJzkM':('swap-oren','tv-oren'),
 'Xp0wclT7zaA':('new-wenda','antenna-oren'),
 'a7maCc5wNCs':('temu-blue','temu-gray'),
 'MVxfR1G0Evs':('suit-wenda',None),
 'MjXmdvo7pTM':('bucket-sky',None),
 'Rl0rrnO-5uQ':('sprunkin-sky',None),
}
W,H,COLS=256,360,8

def transform(cell,sx=1,sy=1,dx=0,dy=0):
 nw,nh=round(W*sx),round(H*sy);resized=cell.resize((nw,nh),Image.Resampling.LANCZOS);out=Image.new('RGBA',(W,H));out.alpha_composite(resized,(round((W-nw)/2+dx),H-nh+round(dy)));return out

def assemble(slug,name,source):
 raw=Image.open(OUT/'source-sheets'/f'{slug}.png').convert('RGBA');cw=raw.width/6
 if raw.getchannel('A').getextrema()!=(0,255):raise ValueError('Missing transparency '+slug)
 # Generated columns can differ slightly in spacing. Split in alpha valleys,
 # not at rigid sixths, which can copy a neighbouring head into another pose.
 mass=(np.asarray(raw.getchannel('A'))>128).sum(axis=0);smooth=np.convolve(mass,np.ones(5)/5,mode='same');cuts=[0]
 for i in range(1,6):
  expected=raw.width*i/6;left=max(cuts[-1]+25,round(expected-cw*.34));right=min(raw.width-25,round(expected+cw*.34));xs=np.arange(left,right)
  costs=smooth[left:right]+abs(xs-expected)*.002;cuts.append(int(xs[int(np.argmin(costs))]))
 cuts.append(raw.width);strips=[raw.crop((cuts[i],0,cuts[i+1],raw.height)) for i in range(6)]
 boxes=[s.getchannel('A').point(lambda v:255 if v>128 else 0).getbbox() for s in strips[:5]]
 if any(not b for b in boxes):raise ValueError('Missing body pose '+slug)
 anchors=[]
 for strip,box in zip(strips[:5],boxes):
  mask=np.asarray(strip.getchannel('A'))>128;ys,xs=np.nonzero(mask[max(box[1],box[3]-18):box[3]])
  anchors.append((float(xs.min())+float(xs.max()))/2 if len(xs) else (box[0]+box[2])/2)
 reach=max(max(anchor-box[0],box[2]-anchor) for anchor,box in zip(anchors,boxes))
 scale=min((W-30)/(reach*2),(H-24)/max(b[3]-b[1] for b in boxes))
 poses=[]
 for strip,box,anchor in zip(strips[:5],boxes,anchors):
  part=strip.crop(box);part=part.resize((round(part.width*scale),round(part.height*scale)),Image.Resampling.LANCZOS);cell=Image.new('RGBA',(W,H));cell.alpha_composite(part,(round(W/2+(box[0]-anchor)*scale),H-7-part.height));poses.append(cell)
 # Eight quiet idle frames; all poses use the same source pixel registration.
 frames=[transform(poses[0],1,1+v*.003,dy=0) for v in [0,1,2,1,0,-1,-2,-1]]
 animations={'idle':{'frames':list(range(8)),'fps':4,'loop':True}}
 for lane,key in enumerate(['LEFT','DOWN','UP','RIGHT']):
  idle,peak=poses[0],poses[lane+1];dx=[-5,0,0,5][lane];dy=[0,4,-4,0][lane];start=len(frames)
  frames.extend([idle,transform(idle,1.01,.99,dx=-dx*.15,dy=1),transform(peak,.99,1.01,dx=dx*.5,dy=dy*.5),transform(peak,1.005,.995,dx=dx*.8,dy=dy*.8),transform(peak,1,1,dx=dx,dy=dy),transform(peak,1.003,.997,dx=dx*.6,dy=dy*.6),transform(peak,1,1,dx=dx*.2,dy=dy*.2),transform(idle,1.005,.995,dx=dx*.15,dy=1),idle])
  animations['sing'+key]={'frames':list(range(start,start+9)),'fps':30,'loop':False}
 atlas=Image.new('RGBA',(W*COLS,H*math.ceil(len(frames)/COLS)))
 for i,frame in enumerate(frames):atlas.alpha_composite(frame,(i%COLS*W,i//COLS*H))
 # Flat cartoon art needs a small palette; discard generated subpixel noise
 # while retaining true RGBA transparency and independently authored frames.
 atlas=atlas.quantize(colors=192,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE).convert('RGBA')
 atlas.save(OUT/'characters'/f'{slug}.png',optimize=True)
 head=strips[5].crop(strips[5].getchannel('A').point(lambda v:255 if v>128 else 0).getbbox());head.thumbnail((150,150),Image.Resampling.LANCZOS);icon=Image.new('RGBA',(160,160));icon.alpha_composite(head,((160-head.width)//2,(160-head.height)//2));icon.save(OUT/'icons'/f'{slug}.png',optimize=True)
 return {'name':name,'sourceVideo':source,'authoredFrames':True,'screenDirections':True,'image':'./assets/dance-video/characters/'+slug+'.png','cell':[W,H],'columns':COLS,'animations':animations,'flip':False,'icon':{'image':'./assets/dance-video/icons/'+slug+'.png','frames':1}}

def main():
 characters={}
 for slug,(name,source) in ACTORS.items():
  characters['video-art-'+slug]=assemble(slug,name,source);print(slug,'44 registered frames + new icon',flush=True)
 catalog={'characters':characters,'castByVideo':{video:{'player':'video-art-'+player,'dad':'video-art-'+dad if dad else None,'gf':None} for video,(player,dad) in CAST.items()}}
 (OUT/'characters/catalog.json').write_text(json.dumps(catalog,ensure_ascii=False,separators=(',',':')),encoding='utf8')
 p=ROOT/'dance-video-data.js';text=p.read_text(encoding='utf8');data=json.loads(text.split('const data=',1)[1].split(';if(typeof module',1)[0]);data['characters']=characters
 for t in data['tracks']:
  t['initial']=catalog['castByVideo'][t['sourceVideo']];t['lead']=t['initial']['player'];t['cast']=[t['initial']['dad']] if t['initial']['dad'] else []
 p.write_text('/* New independent source-specific character art and optical charts. */\n(()=>{const data='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';if(typeof module!=="undefined")module.exports=data;else{Object.assign(window.DanceReferenceData.characters,data.characters);window.DanceVideoData=data;}})();\n',encoding='utf8')

if __name__=='__main__':main()
