# QA de sincronia: (1) compara o início de cada palavra destacada na legenda (words.json) com uma
# transcrição INDEPENDENTE (whisper medium, DTW, arquivo inteiro, sem prompt; viés global removido pela mediana);
# (2) mede o desvio entre o 1º quadro em que cada bloco aparece e o início real da 1ª palavra.
import os, json, re, unicodedata, difflib, numpy as np
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = json.load(open(P + '/src/words.json'))
FR = json.load(open(P + '/src/frases.json'))['frases']
d = json.load(open(P + '/build/wh_full.json'))
def norm(s): s = unicodedata.normalize('NFD', s.lower()); s = ''.join(c for c in s if unicodedata.category(c) != 'Mn'); return re.sub(r'[^a-z0-9]', '', s)
toks = [t for s in d['transcription'] for t in s['tokens'] if not t['text'].startswith('[')]
ww = []
for t in toks:
    if t['text'].strip() in ',.?!': continue
    if t['text'].startswith(' ') or not ww: ww.append([t['text'].strip(), t['t_dtw'] / 100])
    else: ww[-1][0] += t['text']
a = [norm(w['w']) for w in W]; b = [norm(x[0]) for x in ww]
pairs = []
for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
    if tag == 'equal': pairs += [(i1 + k, j1 + k) for k in range(i2 - i1)]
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
    on = f['t0'] + 0.04  # 1º som da frase (40 ms de folga no corte)
    blk = min(sc, key=lambda k: abs(k['words'][0]['t0'] - on))
    first_frame = np.ceil(blk['t0'] * FPS) / FPS
    hl_frame = np.ceil(blk['words'][0]['t0'] * FPS) / FPS
    errs.append((first_frame - on, hl_frame - on))
    if abs(hl_frame - on) > 0.1: print("   frase", f.get("txt", f)["t0"] if False else round(on,2), "acende", round((hl_frame-on)*1000))
e = np.array(errs)
print(f'início de frase (verdade exata): bloco aparece {np.mean(e[:,0])*1000:+.0f} ms em média (máx |{abs(e[:,0]).max()*1000:.0f}| ms); palavra acende {np.mean(e[:,1])*1000:+.0f} ms (máx |{abs(e[:,1]).max()*1000:.0f}| ms)')
