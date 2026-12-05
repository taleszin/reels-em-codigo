# QA de sincronia: (1) compara o início de cada palavra destacada na legenda (words.json) com uma
# transcrição INDEPENDENTE (whisper medium, DTW, arquivo inteiro, sem prompt; viés global removido pela mediana);
# (2) mede o desvio entre o 1º quadro em que cada bloco aparece e o início real da 1ª palavra.
import os, json, re, unicodedata, difflib, numpy as np
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = json.load(open(P + '/src/words.json'))
FR = json.load(open(P + '/src/frases.json'))['frases']
import sys; d = json.load(open(P + (sys.argv[1] if len(sys.argv) > 1 else '/build/wh_full.json')))
def norm(s): s = unicodedata.normalize('NFD', s.lower()); s = ''.join(c for c in s if unicodedata.category(c) != 'Mn'); return re.sub(r'[^a-z0-9]', '', s)
toks = [t for s in d['transcription'] for t in s['tokens'] if not t['text'].startswith('[')]
ww = []
for t in toks:
    if t['text'].strip() in ',.?!': continue
    if t['text'].startswith(' ') or not ww: ww.append([t['text'].strip(), t['t_dtw'] / 100])
    else: ww[-1][0] += t['text']
NUM = {'1942': ['mil','novecentos','e','quarenta','e','dois'], '30': ['trinta']}
# número que o whisper escreve em algarismo: expande e reparte o tempo (só a 1ª palavra herda o tempo real)
ww2 = []
for x in ww:
    k = norm(x[0])
    if k in NUM: ww2 += [[NUM[k][0], None if len(NUM[k]) > 1 else x[1]]] + [[p_, None] for p_ in NUM[k][1:]]
    else: ww2.append(x)
ww = ww2
a = [norm(w['w']) for w in W]; b = [norm(x[0]) for x in ww]
pairs = []
for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
    if tag == 'equal': pairs += [(i1 + k, j1 + k) for k in range(i2 - i1) if ww[j1 + k][1] is not None]
diffs = np.array([ww[j][1] - W[i]['t0'] for i, j in pairs])
bias = np.median(diffs); res = diffs - bias
print(f'palavras casadas: {len(pairs)}/{len(W)}  viés do DTW (mediana): {bias*1000:+.0f} ms')
print(f'desvio |legenda - fala|: mediana {np.median(abs(res))*1000:.0f} ms, p90 {np.percentile(abs(res),90)*1000:.0f} ms, máx {abs(res).max()*1000:.0f} ms, <=100 ms: {np.mean(abs(res)<=0.1)*100:.0f}%')
worst = sorted(zip(abs(res), pairs), reverse=True)[:6]
for r, (i, j) in worst: print(f'   {W[i]["w"]:>14} legenda {W[i]["t0"]:6.2f}  whisper {ww[j][1]-bias:6.2f}  ({r*1000:.0f} ms)')
# (2) início real das frases é exato (fui eu que colei); blocos que abrem frase:
import subprocess
sc = json.loads(subprocess.run(['node', '-e', "const s=require('./src/scene.js');console.log(JSON.stringify(s.KARA))"], cwd=P, capture_output=True, text=True).stdout)
FPS = 30; errs = []
for f in FR[:-1]:  # última frase (assinatura) não tem legenda: o cartão mostra
    on = f['t0']  # 1º som do trecho (fim da pausa no silencedetect)
    blk = min(sc, key=lambda k: abs(k['words'][0]['t0'] - on))
    first_frame = np.ceil(blk['t0'] * FPS) / FPS
    hl_frame = np.ceil(blk['words'][0]['t0'] * FPS) / FPS
    errs.append((first_frame - on, hl_frame - on))
    if abs(hl_frame - on) > 0.1: print("   frase", f.get("txt", f)["t0"] if False else round(on,2), "acende", round((hl_frame-on)*1000))
e = np.array(errs)
print(f'início de frase (fim da pausa medido no áudio): bloco aparece {np.mean(e[:,0])*1000:+.0f} ms em média (máx |{abs(e[:,0]).max()*1000:.0f}| ms); palavra acende {np.mean(e[:,1])*1000:+.0f} ms (máx |{abs(e[:,1]).max()*1000:.0f}| ms)')
# (3) viés do DTW de referência deriva ao longo do arquivo: removo o viés por trecho de fala (entre pausas >= 0,2 s)
import re as _re
r_ = subprocess.run(['ffmpeg', '-hide_banner', '-i', P + '/build/nel/v16.wav', '-af', 'silencedetect=n=-40dB:d=0.2', '-f', 'null', '-'], capture_output=True, text=True).stderr
ends = [0.0] + [float(x) for x in _re.findall(r'silence_end: ([0-9.]+)', r_)]
chunk = lambda t: max(i for i, e in enumerate(ends) if e <= t + 0.05)
from collections import defaultdict
g = defaultdict(list)
for (i, j), dv in zip(pairs, diffs): g[chunk(W[i]['t0'])].append((i, j, dv))
res2 = []; worst2 = []
for c, L in g.items():
    if len(L) < 3: continue
    m = np.median([x[2] for x in L])
    for i, j, dv in L: res2.append(abs(dv - m)); worst2.append((abs(dv - m), W[i]['w'], W[i]['t0'], c))
res2 = np.array(res2)
print(f'viés removido por trecho ({len(res2)} palavras em trechos de 3+): mediana {np.median(res2)*1000:.0f} ms, p90 {np.percentile(res2,90)*1000:.0f} ms, máx {res2.max()*1000:.0f} ms, <=100 ms: {np.mean(res2<=0.1)*100:.0f}%')
for r, w, t, c in sorted(worst2, reverse=True)[:8]: print(f'   {w:>14} {t:6.2f} trecho {c}: {r*1000:.0f} ms')
