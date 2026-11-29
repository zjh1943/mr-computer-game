import sys
from pathlib import Path
sys.path.insert(0,'tmp/audio-python')
import numpy as np,soundfile as sf
p=Path('assets/violin-score-easy/player-practice.ogg');x,sr=sf.read(p)
assert abs(len(x)/sr-262)<.01
assert np.all(np.isfinite(x)) and np.max(np.abs(x))<1
assert np.sqrt(np.mean(x*x))>.01
sample=x[round(3.64*sr):round(3.79*sr)]
n=65536;mag=np.abs(np.fft.rfft(sample*np.hanning(len(sample)),n));freqs=np.fft.rfftfreq(n,1/sr);peak=freqs[np.argmax(mag)]
assert abs(peak-277.1826)<4,(peak,'first score note C#4 should be audible at expected pitch')
print('Practice audio: 262s, audible signal, no clipping, first pitch C#4:',round(peak,2),'Hz')
