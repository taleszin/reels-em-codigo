# métrica simples de prosódia: F0 (autocorrelação) -> desvio em semitons, faixa p10-p90, % de voz, taxa de pausas
import sys, numpy as np, subprocess
def load(p):
    raw = subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(raw, np.float32)
for p in sys.argv[1:]:
    x = load(p); sr=16000; hop=160; win=640; f0=[]; en=[]
    for i in range(0, len(x)-win, hop):
        w = x[i:i+win]*np.hanning(win); e = np.sqrt(np.mean(w**2)); en.append(e)
        if e < 0.01: f0.append(0); continue
        ac = np.correlate(w,w,'full')[win-1:]; lo, hi = sr//400, sr//70
        k = lo+np.argmax(ac[lo:hi]); f0.append(sr/k if ac[k] > 0.35*ac[0] else 0)
    f0=np.array(f0); v=f0[f0>0]; st=12*np.log2(v/np.median(v))
    en=np.array(en); sil=(en<0.01)
    # pausas >=150 ms
    runs=0;c=0
    for s in sil:
        if s: c+=1
        else:
            if c>=15: runs+=1
            c=0
    print(f"{p.split('/')[-1]:32s} F0med={np.median(v):5.0f}Hz  desvio={st.std():4.2f}st  faixa={np.percentile(st,90)-np.percentile(st,10):4.1f}st  pausas={runs}  dur={len(x)/sr:4.1f}s")
