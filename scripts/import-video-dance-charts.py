"""Read saved source footage; derive arrow times from scanlines and receptors.

No executable mod code or random/generated musical patterns are used. Coordinates
are calibrated against 640x360 frames. A head must cross both scanlines with the
same lane/color; its travel time extrapolates the receptor crossing. Timing is an
optical transcription (30 fps), not an exported original mod chart. Strong
receptor-center activations supplement heads obscured at the scanlines.
"""
import argparse, json, pathlib, subprocess
import numpy as np

ROOT=pathlib.Path(__file__).resolve().parents[1]
FF=ROOT/'tmp/ffmpeg-bin/package/ffmpeg.exe'
FPS=30
# Source-specific banks. Single-bank performances have no fabricated opponent.
SOURCES=[
 ('oi3FTvGrsLA','Blueballed · 故障对战',[394,450,506,562],[73,129,185,241],51,1,None),
 ('CWK0QuJANsk','Can Can · 正常与恐怖',[394,450,506,562],[73,129,185,241],51,1,None),
 ('viyK3zCJzkM','Can Can · 交换角色',[394,450,506,562],[73,129,185,241],51,1,None),
 ('Xp0wclT7zaA','Can Can · 新阶段',[394,450,506,562],[73,129,185,241],51,1,None),
 ('a7maCc5wNCs','Temu Gray · 格雷对战',[394,450,506,562],[73,129,185,241],51,1,None),
 ('MVxfR1G0Evs','Dance or Die · 温达',[394,450,506,562],[],51,1,107.3),
 ('MjXmdvo7pTM','Abandoned · 废弃世界',[404,454,505,556],[],49,1,None),
 ('Rl0rrnO-5uQ','Friday Night Sprunkin',[394,450,506,562],[],314,-1,None),
]
CAST={
 'oi3FTvGrsLA':('gray','grayed'),
 'CWK0QuJANsk':('grayed','gray'),
 'viyK3zCJzkM':('gray','raddyed'),
 'Xp0wclT7zaA':('funbot','gray'),
 'a7maCc5wNCs':('boyfriend','grayed'),
 'MVxfR1G0Evs':('wendakiller',None),
 'MjXmdvo7pTM':('simon',None),
 'Rl0rrnO-5uQ':('gray',None),
}
BACKGROUNDS={'oi3FTvGrsLA':'glitch','a7maCc5wNCs':'temu','MVxfR1G0Evs':'wenda','CWK0QuJANsk':'garden','viyK3zCJzkM':'garden','Xp0wclT7zaA':'garden'}

def segments(values,threshold):
 active=values>=threshold
 starts=np.flatnonzero(active & ~np.r_[False,active[:-1]])
 ends=np.flatnonzero(active & ~np.r_[active[1:],False])+1
 return [(int(a),int(b)) for a,b in zip(starts,ends)]

def transcribe(signals,side,duration):
 notes=[]
 # Prefer the travel speed observed across this entire bank. Matching just the
 # closest head width can incorrectly join successive eighth notes in one lane.
 far_heads=signals[:,0,:]>=.38;near_heads=signals[:,1,:]>=.38
 scores=[]
 for lag in range(2,19):
  a=far_heads[:-lag];b=near_heads[lag:]
  scores.append((float((a&b).sum())/max(1,int((a|b).sum())),lag))
 travel=max(scores)[1]/FPS
 for lane in range(4):
  far,near=signals[:,0,lane],signals[:,1,lane]
  # Arrow heads occupy most of the lane width; narrow sustain tails do not.
  fs=segments(far,.38);ns=segments(near,.38);used=set()
  for a,b in fs:
   if not 1<=b-a<=12:continue
   ft=(a+b-1)/2/FPS
   options=[]
   for i,(c,d) in enumerate(ns):
    nt=(c+d-1)/2/FPS;delta=nt-ft
    if i in used or not 1<=d-c<=12 or not .035<=delta<=.6:continue
    if not .35<=(d-c)/(b-a)<=2.8:continue
    if abs(delta-travel)>.075:continue
    options.append((abs(delta-travel)+abs((d-c)-(b-a))/FPS*.1,delta,i,c,d,nt))
   if not options:continue
   _,delta,i,c,d,nt=min(options);used.add(i)
   at=nt+delta
   if not 1<at<duration-.15:continue
   # A thin tail must remain in this same lane after the head crosses.
   tail=d
   while tail<len(near) and near[tail]>.11:tail+=1
   hold=max(0,(tail-d)/FPS)
   if hold<.18:hold=0
   if notes and notes[-1]['lane']==lane and at-notes[-1]['time']<.085:continue
   notes.append(dict(time=round(at,4),lane=lane,side=side,hit=side=='player',hold=round(min(hold,4,duration-at),4)))
 return notes

def supplement_receptors(notes, signals, side, duration):
 """Add independently visible receptor activations, never split a sustained glow.

 The 15x14 center is dark in the idle arrow and nearly filled during a hit.
 Two frames and a high peak reject compression flicker/background leakage.
 Existing scanline heads retain their more precise crossing time and hold;
 receptor glow duration includes the hit animation and is NOT a hold length.
 """
 result=list(notes)
 onsets=np.zeros_like(signals,dtype=bool)
 onsets[1:]=(signals[1:]>=.3)&(signals[:-1]<.3)
 for lane in range(4):
  for a,b in segments(signals[:,lane], .3):
   at=a/FPS
   if b-a<2 or signals[a:b,lane].max()<.8 or not 1<at<duration-.15:continue
   # Video transitions can whiten every idle receptor simultaneously. Preserve
   # any scanline-backed chord, but do not add an unbacked four-lane flash.
   if onsets[max(0,a-1):a+2].any(axis=0).all():continue
   # A single observed flash can overlap a scanline hit anywhere in its first
   # four frames; do not duplicate it or erase rapid same-lane scanline heads.
   if any(n['lane']==lane and n['side']==side and abs(n['time']-at)<=4/FPS for n in result):continue
   result.append(dict(time=round(at,4),lane=lane,side=side,hit=side=='player',hold=0))
 return sorted(result,key=lambda n:(n['time'],n['side'],n['lane']))

def lane_mask(patch,lane,receptor=False):
 r,g,b=patch[:,:,0],patch[:,:,1],patch[:,:,2]
 masks=[(r>120)&(b>110)&(r>g*1.18)&(b>g*1.15),(g>130)&(b>130)&(g>r*1.25)&(b>r*1.25),(g>130)&(g>r*1.3)&(g>b*1.18),(r>145)&(r>g*1.4)&(r>b*1.12)]
 if not receptor:return masks[lane]
 # More conservative color floor for filled receptor centers.
 floors=[(r>140)&(b>130),(g>150)&(b>150),g>150,r>160]
 return (masks[lane]&floors[lane])|((r>215)&(g>215)&(b>215))

def read_source_signals(source,right,left,y,direction,duration):
 lines=[y+direction*80,y+direction*40]
 top=min(min(lines)-2,y-7);bottom=max(max(lines)+3,y+7);h=bottom-top
 p=subprocess.Popen([str(FF),'-loglevel','error','-i',str(source),'-t',str(duration),'-vf',f'scale=640:360,fps={FPS},crop=640:{h}:0:{top}','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
 samples={'player':[],'dad':[]};receptors={'player':[],'dad':[]};size=640*h*3
 try:
  while True:
   raw=p.stdout.read(size)
   if not raw:break
   if len(raw)!=size:raise RuntimeError('Incomplete decoded frame')
   im=np.frombuffer(raw,dtype=np.uint8).reshape(h,640,3).astype(np.int16)
   for side,bank in [('player',right),('dad',left)]:
    if not bank:continue
    samples[side].append([[float(lane_mask(im[line-top-1:line-top+2,x-19:x+20],lane).mean()) for lane,x in enumerate(bank)] for line in lines])
    receptors[side].append([float(lane_mask(im[y-top-7:y-top+7,x-7:x+8],lane,True).mean()) for lane,x in enumerate(bank)])
 finally:
  p.stdout.close()
  if p.wait():raise RuntimeError('Decode failed '+str(source))
 return ({s:np.array(f) for s,f in samples.items()},{s:np.array(f) for s,f in receptors.items()})

def review_sources(output,only=None):
 """Read-only production review: source timestamps, with no audio/data writes."""
 catalog=json.loads((ROOT/'assets/sprunki-videos/catalog.json').read_text(encoding='utf8'))['videos'];results=[]
 for id,name,right,left,y,direction,end in SOURCES:
  if only and id not in only:continue
  v=next(v for v in catalog if v['id']==id);duration=min(v['duration'],end or v['duration'])
  samples,receptors=read_source_signals(ROOT/v['file'].lstrip('/'),right,left,y,direction,duration)
  old=[];notes=[];unconfirmed=[]
  for side,frames in samples.items():
   if not len(frames):continue
   before=transcribe(frames,side,duration);after=supplement_receptors(before,receptors[side],side,duration)
   old+=before;notes+=after
   for n in before:
    a=max(0,round((n['time']-.14)*FPS));b=min(len(receptors[side]),round((n['time']+.14)*FPS)+1)
    if not (receptors[side][a:b,n['lane']]>=.3).any():unconfirmed.append(n)
  notes.sort(key=lambda n:(n['time'],n['side'],n['lane']))
  results.append(dict(sourceVideo=id,duration=duration,notes=notes,scanlineCount=len(old),added=[n for n in notes if n not in old],unconfirmedScanline=unconfirmed))
  print(id,len(old),'scanline',len(notes),'hybrid',len(unconfirmed),'unconfirmed',flush=True)
 output.parent.mkdir(parents=True,exist_ok=True);output.write_text(json.dumps(results,ensure_ascii=False),encoding='utf8')

def main():
 existing_path=ROOT/'dance-video-data.js';existing={};existing_characters={}
 if existing_path.exists():
  # JSONDecoder stops at the end of the embedded JSON before the JS wrapper.
  payload=json.JSONDecoder().raw_decode(existing_path.read_text(encoding='utf8').split('const data=',1)[1])[0]
  existing={t['sourceVideo']:t for t in payload['tracks']}
  existing_characters=payload.get('characters',{})
 catalog=json.loads((ROOT/'assets/sprunki-videos/catalog.json').read_text(encoding='utf8'))['videos'];tracks=[]
 for id,name,right,left,y,direction,end in SOURCES:
  v=next(v for v in catalog if v['id']==id);duration=min(v['duration'],end or v['duration'])
  samples,receptors=read_source_signals(ROOT/v['file'].lstrip('/'),right,left,y,direction,duration)
  notes=[]
  for side,frames in samples.items():
   if len(frames):notes+=supplement_receptors(transcribe(frames,side,duration),receptors[side],side,duration)
  notes.sort(key=lambda n:(n['time'],n['side'],n['lane']))
  # Source uploads may contain long spoken introductions without any notes.
  # Begin two seconds before the first actual arrow, and shift audio and chart
  # together. Retain the source timestamp for reproducible verification.
  offset=existing[id]['sourceStart'] if id in existing and 'sourceStart' in existing[id] else (max(0,notes[0]['time']-2) if notes and notes[0]['time']>8 else 0)
  notes=[n for n in notes if n['time']>=offset]
  duration-=offset
  for n in notes:n['time']=round(n['time']-offset,4)
  player,dad=CAST[id]
  for n in notes:n['animate']=True
  audio=ROOT/'assets/dance-video'/f'{id}.m4a';audio.parent.mkdir(exist_ok=True)
  subprocess.run([str(FF),'-loglevel','error','-ss',str(offset),'-i',str(ROOT/v['file'].lstrip('/')),'-t',str(duration),'-vn','-c:a','aac','-b:a','128k','-y',str(audio)],check=True)
  track=dict(id='video-dance-'+id,name=name,artist=v['author']+' · 视频取谱改编',bpm=120,duration=duration,reference=True,videoAdapted=True,singlePerformer=not bool(left),sourceVideo=id,audioFile='./assets/dance-video/'+id+'.m4a',menuPreview='.'+v['poster'],horror=v['horror'] and id!='Xp0wclT7zaA',source=v['source'],videoSource=v['source'],chartMethod='video-scanlines-and-receptors-30fps',notes=notes,cast=[dad] if dad else [],lead=player,initial={'player':player,'dad':dad,'gf':None},events=[],receptors={'player':right,'dad':left,'y':y,'direction':direction})
  track['sourceStart']=round(offset,4)
  if id in BACKGROUNDS:track['horrorBackground']='./assets/dance-video/'+BACKGROUNDS[id]+'-stage.png'
  if id in existing:
   # Extraction must not erase authored source events, cast, poses or stage art.
   track={**track,**existing[id],**{key:track[key] for key in ('notes','duration','sourceStart','chartMethod')}}
  tracks.append(track);print(id,len(notes),'notes',sum(n['side']=='player' for n in notes),'player',flush=True)
 catalog_path=ROOT/'assets/dance-video/characters/catalog.json'
 catalog=json.loads(catalog_path.read_text(encoding='utf8')) if catalog_path.exists() else {}
 for t in tracks:
  if t['sourceVideo'] not in existing and t['sourceVideo'] in catalog.get('castByVideo',{}):
   t['initial']=catalog['castByVideo'][t['sourceVideo']];t['lead']=t['initial']['player'];t['cast']=[t['initial']['dad']] if t['initial']['dad'] else []
 payload={'tracks':tracks,'characters':{**catalog.get('characters',{}),**existing_characters}}
 (ROOT/'dance-video-data.js').write_text('/* Optical source-video charts with independent authored character art. */\n(()=>{const data='+json.dumps(payload,ensure_ascii=False,separators=(',',':'))+';if(typeof module!=="undefined")module.exports=data;else{Object.assign(window.DanceReferenceData.characters,data.characters);window.DanceVideoData=data;}})();\n',encoding='utf8')

if __name__=='__main__':
 parser=argparse.ArgumentParser(description=__doc__)
 parser.add_argument('--review',type=pathlib.Path,help='write source-time review JSON only; do not change audio or production charts')
 parser.add_argument('--source',action='append',help='limit review to this video id (repeatable)')
 args=parser.parse_args()
 if args.review:review_sources(args.review,args.source)
 elif args.source:parser.error('--source requires --review')
 else:main()
