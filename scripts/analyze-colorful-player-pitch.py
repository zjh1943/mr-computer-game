import sys,json,subprocess
from pathlib import Path
sys.path.insert(0,'tmp/audio-python')
import numpy as np,soundfile as sf
from scipy.signal import resample_poly,correlate
ROOT=Path.cwd();t=json.loads(subprocess.check_output(['node','-e',"process.stdout.write(JSON.stringify(require('./dance-reference-data').tracks.find(t=>t.id==='reference-colorful-bunch')))"]))
x,sr=sf.read(ROOT/'assets/dance-reference/stems/colorful-bunch/Voices-Player.ogg');x=resample_poly(x.mean(axis=1),1,4);sr=sr/4
out=[]
def yin(segment):
 W=512;maxlag=int(sr/80);minlag=int(sr/1000)
 if len(segment)<W+maxlag:return None
 segment=segment[:W+maxlag];segment=segment-segment.mean()
 ref=segment[:W];energy=np.r_[0,np.cumsum(segment**2)];cross=correlate(segment,ref,mode='valid',method='fft')[:maxlag+1]
 d=np.maximum(0,np.sum(ref**2)+energy[W:W+maxlag+1]-energy[:maxlag+1]-2*cross)
 cm=np.ones(len(d));cm[1:]=d[1:]*np.arange(1,len(d))/np.maximum(1e-15,np.cumsum(d[1:]));
 candidates=[i for i in range(minlag,maxlag-1) if cm[i]<.2 and cm[i]<=cm[i-1] and cm[i]<cm[i+1]]
 k=candidates[0] if candidates else minlag+int(np.argmin(cm[minlag:]))
 kf=k+(0.5*(cm[k-1]-cm[k+1])/(cm[k-1]-2*cm[k]+cm[k+1]) if 1<=k<len(cm)-1 and abs(cm[k-1]-2*cm[k]+cm[k+1])>1e-9 else 0)
 return 69+12*np.log2(sr/kf/440),1-float(cm[k]),float(np.sqrt(np.mean(ref**2)))
for idx,n in enumerate(t['notes']):
 if n['side']!='player':continue
 estimates=[]
 for offset in [.012,.025,.04]:
  start=int((n['time']+offset)*sr);result=yin(x[start:start+700])
  if result and result[2]>.003:estimates.append(result)
 if estimates:
  best=max(estimates,key=lambda a:a[1]);out.append({'index':idx,'time':n['time'],'midi':round(best[0]),'rawMidi':round(float(best[0]),2),'confidence':round(best[1],3),'rms':round(best[2],4)})
# Keep the original measurements; low-confidence estimates remain explicitly flagged.
for n in out:
 n['review']=n['confidence']<.8
 n['violinMidi']=n['midi']+12
 if n['violinMidi']<55:n['violinMidi']+=12
Path('output/music/colorful-player-pitches.json').write_text(json.dumps({'method':'YIN on isolated Voices-Player stem; automatic draft, not aurally verified','source':'assets/dance-reference/stems/colorful-bunch/Voices-Player.ogg','octaveShift':12,'lowNotesRaisedAnotherOctave':True,'notes':out},indent=2))
print('Notes',len(out),'confident',sum(n['confidence']>=.8 for n in out));print(out[:15]);print('Pitches',sorted(set(n['midi'] for n in out if n['confidence']>=.8)))
