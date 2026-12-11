"""Read saved source footage; derive arrow times from two scanline crossings.

No executable mod code or random/generated musical patterns are used. Coordinates
are calibrated against 640x360 frames. A head must cross both scanlines with the
same lane/color; its travel time extrapolates the receptor crossing. Timing is an
optical transcription (30 fps), not an exported original mod chart.
"""
import json, pathlib, subprocess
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

def main():
 catalog=json.loads((ROOT/'assets/sprunki-videos/catalog.json').read_text(encoding='utf8'))['videos'];tracks=[]
 for id,name,right,left,y,direction,end in SOURCES:
  v=next(v for v in catalog if v['id']==id);duration=min(v['duration'],end or v['duration'])
  lines=[y+direction*80,y+direction*40];top=min(lines)-2;bottom=max(lines)+3;h=bottom-top
  p=subprocess.Popen([str(FF),'-loglevel','error','-i',str(ROOT/v['file'].lstrip('/')),'-t',str(duration),'-vf',f'scale=640:360,fps={FPS},crop=640:{h}:0:{top}','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
  samples={'player':[],'dad':[]};size=640*h*3
  while True:
   raw=p.stdout.read(size)
   if not raw:break
   if len(raw)!=size:raise RuntimeError('Incomplete decoded frame')
   im=np.frombuffer(raw,dtype=np.uint8).reshape(h,640,3).astype(np.int16)
   for side,bank in [('player',right),('dad',left)]:
    if not bank:continue
    values=[]
    for line in lines:
     row=[]
     for lane,x in enumerate(bank):
      patch=im[line-top-1:line-top+2,x-19:x+20];r,g,b=patch[:,:,0],patch[:,:,1],patch[:,:,2]
      masks=[(r>120)&(b>110)&(r>g*1.18)&(b>g*1.15),(g>130)&(b>130)&(g>r*1.25)&(b>r*1.25),(g>130)&(g>r*1.3)&(g>b*1.18),(r>145)&(r>g*1.4)&(r>b*1.12)]
      row.append(float(masks[lane].mean()))
     values.append(row)
    samples[side].append(values)
  if p.wait():raise RuntimeError('Decode failed '+id)
  notes=[]
  for side,frames in samples.items():
   if frames:notes+=transcribe(np.array(frames),side,duration)
  notes.sort(key=lambda n:(n['time'],n['side'],n['lane']))
  # Source uploads may contain long spoken introductions without any notes.
  # Begin two seconds before the first actual arrow, and shift audio and chart
  # together. Retain the source timestamp for reproducible verification.
  offset=max(0,notes[0]['time']-2) if notes and notes[0]['time']>8 else 0
  duration-=offset
  for n in notes:n['time']=round(n['time']-offset,4)
  player,dad=CAST[id]
  for n in notes:n['animate']=True
  audio=ROOT/'assets/dance-video'/f'{id}.m4a';audio.parent.mkdir(exist_ok=True)
  subprocess.run([str(FF),'-loglevel','error','-ss',str(offset),'-i',str(ROOT/v['file'].lstrip('/')),'-t',str(duration),'-vn','-c:a','aac','-b:a','128k','-y',str(audio)],check=True)
  track=dict(id='video-dance-'+id,name=name,artist=v['author']+' · 视频取谱改编',bpm=120,duration=duration,reference=True,videoAdapted=True,singlePerformer=not bool(left),sourceVideo=id,audioFile='./assets/dance-video/'+id+'.m4a',menuPreview='.'+v['poster'],horror=v['horror'] and id!='Xp0wclT7zaA',source=v['source'],videoSource=v['source'],chartMethod='video-two-scanlines-30fps',notes=notes,cast=[dad] if dad else [],lead=player,initial={'player':player,'dad':dad,'gf':None},events=[],receptors={'player':right,'dad':left,'y':y,'direction':direction})
  track['sourceStart']=round(offset,4)
  if id in BACKGROUNDS:track['horrorBackground']='./assets/dance-video/'+BACKGROUNDS[id]+'-stage.png'
  tracks.append(track);print(id,len(notes),'notes',sum(n['side']=='player' for n in notes),'player',flush=True)
 catalog_path=ROOT/'assets/dance-video/characters/catalog.json'
 catalog=json.loads(catalog_path.read_text(encoding='utf8')) if catalog_path.exists() else {}
 for t in tracks:
  if t['sourceVideo'] in catalog.get('castByVideo',{}):
   t['initial']=catalog['castByVideo'][t['sourceVideo']];t['lead']=t['initial']['player'];t['cast']=[t['initial']['dad']] if t['initial']['dad'] else []
 payload={'tracks':tracks,'characters':catalog.get('characters',{})}
 (ROOT/'dance-video-data.js').write_text('/* Optical source-video charts with independent authored character art. */\n(()=>{const data='+json.dumps(payload,ensure_ascii=False,separators=(',',':'))+';if(typeof module!=="undefined")module.exports=data;else{Object.assign(window.DanceReferenceData.characters,data.characters);window.DanceVideoData=data;}})();\n',encoding='utf8')

if __name__=='__main__':main()
