import sys,json,re
from pathlib import Path
sys.path.insert(0,'tmp/audio-python')
import numpy as np,soundfile as sf
notes=json.loads(Path('output/music/colorful-player-practice-notes.json').read_text());sr=22050;x=np.zeros(sr*262,dtype=np.float32)
# Join tied fragments before synthesis, so they produce one sustained bow.
joined=[]
for n in notes:
 if n['tieIn'] and joined and joined[-1]['index']==n['index'] and abs(joined[-1]['time']+joined[-1]['duration']-n['time'])<.001:joined[-1]['duration']+=n['duration']
 else:joined.append(dict(n))
for n in joined:
 match=re.match(r'([A-G])([#b]?)(\d)',n['pitch']);pc={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}[match[1]]+(1 if match[2]=='#' else -1 if match[2]=='b' else 0);midi=(int(match[3])+1)*12+pc;f=440*2**((midi-69)/12)
 length=max(1,int(n['duration']*sr));t=np.arange(length)/sr;env=np.minimum(1,t/.012)*np.minimum(1,(n['duration']-t)/.025)
 tone=sum(np.sin(2*np.pi*f*h*t)/h**1.6 for h in range(1,7))*env*.22
 start=round(n['time']*sr);end=min(len(x),start+length);x[start:end]+=tone[:end-start]
with sf.SoundFile('assets/violin-score-easy/player-practice.ogg',mode='w',samplerate=sr,channels=1,format='OGG',subtype='VORBIS') as audio:
 for offset in range(0,len(x),8192):audio.write(x[offset:offset+8192])
print('Rendered practice audio:',len(joined),'attacks, 262 seconds')
