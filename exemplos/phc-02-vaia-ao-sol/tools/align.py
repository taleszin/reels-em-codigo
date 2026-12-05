# alinha palavras do roteiro aos tempos do whisper (+ refinamento de onset por energia) -> src/words.json
import os, json, re, difflib, unicodedata, numpy as np, wave
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FR = json.load(open(P + '/src/frases.json'))['frases']
WH = json.load(open(P + '/build/wh_voz.json'))['transcription']
with wave.open(P + '/narracao.wav') as w: SR = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
hop = SR // 100; rms = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x) - hop, hop)])
thr = 10 ** (-38 / 20)
def norm(s): s = unicodedata.normalize('NFD', s.lower()); s = ''.join(c for c in s if unicodedata.category(c) != 'Mn'); return re.sub(r'[^a-z0-9]', '', s)
wh = [(s['text'].strip(), s['offsets']['from'] / 1000, s['offsets']['to'] / 1000) for s in WH if s['text'].strip()]
out = []
for f in FR:
    sw = f['txt'].split()
    ww = [w for w in wh if f['t0'] - 0.25 <= (w[1] + w[2]) / 2 <= f['t1'] + 0.25]
    a = [norm(w) for w in sw]; b = [norm(w[0]) for w in ww]
    times = [None] * len(sw)
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == 'equal':
            for k in range(i2 - i1): times[i1 + k] = (ww[j1 + k][1], ww[j1 + k][2])
        elif i2 > i1:
            s0 = ww[j1][1] if j2 > j1 else None; s1 = ww[j2 - 1][2] if j2 > j1 else None
            if s0 is None: continue
            L = [len(sw[k]) + 1 for k in range(i1, i2)]; tot = sum(L); acc = s0
            for k, l in zip(range(i1, i2), L): times[k] = (acc, acc + (s1 - s0) * l / tot); acc += (s1 - s0) * l / tot
    # buracos: interpola
    for k in range(len(sw)):
        if times[k] is None:
            prev = times[k - 1][1] if k else f['t0']; nxt = next((times[j][0] for j in range(k + 1, len(sw)) if times[j]), f['t1'])
            times[k] = (prev, nxt)
    # limita à frase e refina o onset pela energia (o whisper "engole" as pausas no início da palavra)
    st = []
    for k, (t0, t1) in enumerate(times):
        t0 = max(t0, f['t0']); t1 = min(max(t1, t0 + 0.05), f['t1'])
        i0, i1 = int(t0 * 100), max(int(t0 * 100) + 1, int(t1 * 100))
        seg = np.where(rms[i0:i1] > thr)[0]
        on = (i0 + seg[0]) / 100 if len(seg) else t0
        if k == 0: on = max(on, f['t0'])
        st.append(on)
    for k in range(len(sw)):
        e = st[k + 1] if k + 1 < len(sw) else f['t1']
        out.append({'w': sw[k], 't0': round(st[k], 3), 't1': round(e, 3), 'f': f['i']})
json.dump(out, open(P + '/src/words.json', 'w'), ensure_ascii=False, indent=0)
for o in out: print(f"{o['t0']:6.2f} {o['t1']:6.2f} f{o['f']:02d} {o['w']}")
