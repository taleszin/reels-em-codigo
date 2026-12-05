"""QA de sincronia sobre o mp4 final: whisper medium (arquivo inteiro, DTW, sem prompt) independente do align.
Mede |início da palavra na legenda - início ouvido| com viés global e com viés por trecho (o justo: o DTW deriva).
Lista as palavras > 150 ms para conferir na energia do áudio (e, se preciso, corrigir em build/voz/fix.json)."""
import json, re, unicodedata, difflib, subprocess, sys, os, numpy as np
from collections import defaultdict
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = P + '/build/voz'
MP4 = sys.argv[1]
WM = os.environ.get('WHISPER_MODEL', os.path.expanduser('~/.local/share/whisper-models/ggml-medium-q5_0.bin'))
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', MP4, '-ar', '16000', '-ac', '1', D + '/qa16.wav'], check=True)
subprocess.run(['whisper-cli', '-m', WM, '-l', 'pt', '-t', '4', '-ojf', '-of', D + '/qa', '--dtw', 'medium', '-nfa', '-f', D + '/qa16.wav'], capture_output=True)
W = json.load(open(P + '/src/words.json')); d = json.load(open(D + '/qa.json'))
def norm(s): s = unicodedata.normalize('NFD', s.lower()); s = ''.join(c for c in s if unicodedata.category(c) != 'Mn'); return re.sub(r'[^a-z0-9]', '', s)
ww = []
for t in [t for s in d['transcription'] for t in s['tokens'] if not t['text'].startswith('[')]:
    if t['text'].strip() in ',.?!:;…': continue
    if t['text'].startswith(' ') or not ww: ww.append([t['text'].strip(), t['t_dtw'] / 100])
    else: ww[-1][0] += t['text']
a = [norm(w['w']) for w in W]; b = [norm(x[0]) for x in ww]; pairs = []
for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
    if tag == 'equal': pairs += [(i1 + k, j1 + k) for k in range(i2 - i1)]
diffs = np.array([ww[j][1] - W[i]['t0'] for i, j in pairs]); res = diffs - np.median(diffs)
print(f'ouvido no mp4: {" ".join(x[0] for x in ww)}')
print(f'palavras casadas: {len(pairs)}/{len(W)}; viés global {np.median(diffs)*1000:+.0f} ms; |desvio| mediana {np.median(abs(res))*1000:.0f} ms, p90 {np.percentile(abs(res),90)*1000:.0f}, máx {abs(res).max()*1000:.0f}')
r_ = subprocess.run(['ffmpeg', '-hide_banner', '-i', D + '/v16.wav', '-af', 'silencedetect=n=-40dB:d=0.2', '-f', 'null', '-'], capture_output=True, text=True).stderr
ends = [0.0] + [float(x) for x in re.findall(r'silence_end: ([0-9.]+)', r_)]
chunk = lambda t: max(i for i, e in enumerate(ends) if e <= t + 0.05)
g = defaultdict(list)
for (i, j), dv in zip(pairs, diffs): g[chunk(W[i]['t0'])].append((i, dv))
res2 = []
for c, L in g.items():
    m = np.median([x[1] for x in L]) if len(L) >= 3 else np.median(diffs)
    for i, dv in L: res2.append((abs(dv - m), W[i]['w'], W[i]['t0']))
r2 = np.array([x[0] for x in res2])
print(f'viés por trecho: |desvio| mediana {np.median(r2)*1000:.0f} ms, p90 {np.percentile(r2,90)*1000:.0f} ms, máx {r2.max()*1000:.0f} ms, <=100 ms: {np.mean(r2<=0.1)*100:.0f}%')
sus = [x for x in sorted(res2, reverse=True) if x[0] > 0.15]
print('suspeitas (>150 ms, conferir na energia):' if sus else 'nenhuma palavra acima de 150 ms')
for r, w, t in sus: print(f'   {w:>12} legenda {t:6.2f}  ({r*1000:.0f} ms)')
sc = json.loads(subprocess.run(['node', '-e', "const s=require('./src/scene.js');console.log(JSON.stringify(s.KARA))"], cwd=P, capture_output=True, text=True).stdout)
FR = json.load(open(P + '/src/frases.json'))['frases']; errs = []
for f in FR:
    blk = min(sc, key=lambda k: abs(k['words'][0]['t0'] - f['t0'])); errs.append(np.ceil(blk['words'][0]['t0'] * 30) / 30 - f['t0'])
print(f'início de frase: palavra acende {np.mean(errs)*1000:+.0f} ms em média, máx |{max(abs(e) for e in errs)*1000:.0f}| ms')
