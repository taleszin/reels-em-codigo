# alinhamento por frase: whisper (medium, DTW) em cada frase isolada; o onset da 1ª palavra é conhecido
# (sei onde colei cada frase), então corrijo o viés do DTW por frase. Saída: src/words.json
import json, re, difflib, unicodedata, numpy as np, wave, subprocess, os
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FR = json.load(open(P + '/src/frases.json'))['frases']
WM = os.environ.get('WHISPER_MODEL', os.path.expanduser('~/.local/share/whisper-models/ggml-medium-q5_0.bin'))
LEAD = 0.04  # o narra.py deixa 40 ms antes do 1º som de cada frase
def norm(s): s = unicodedata.normalize('NFD', s.lower()); s = ''.join(c for c in s if unicodedata.category(c) != 'Mn'); return re.sub(r'[^a-z0-9]', '', s)
NUM = {'1973': 'milnovecentosesetentaetres', '20': 'vinte', '12': 'doze', '13': 'treze', '2000': 'duasmil', '1000': 'mil'}
os.makedirs(P + '/build/al', exist_ok=True)
out = []; report = []
for f in FR:
    clip = f"{P}/build/al/{f['i']:02d}.wav"
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-ss', str(f['t0']), '-to', str(f['t1']), '-i', P + '/narracao.wav', '-af', 'adelay=300,apad=pad_dur=0.4', '-ar', '16000', '-ac', '1', clip], check=True)
    subprocess.run(['whisper-cli', '-m', WM, '-l', 'pt', '-t', '4', '-ojf', '-of', clip[:-4], '--dtw', 'medium', '-nfa', '--prompt', f['txt'], '-f', clip], capture_output=True)
    toks = [t for s in json.load(open(clip[:-4] + '.json'))['transcription'] for t in s['tokens'] if not t['text'].startswith('[')]
    # agrupa tokens em palavras (token com espaço inicial abre palavra)
    ww = []
    for t in toks:
        if t['text'].strip() in ',.?!': continue
        if t['text'].startswith(' ') or not ww: ww.append([t['text'].strip(), t['t_dtw'] / 100 - 0.3])
        else: ww[-1][0] += t['text']
    sw = f['txt'].split()
    a = [norm(w) for w in sw]; b = [NUM.get(norm(w[0]), norm(w[0])) for w in ww]
    times = [None] * len(sw)
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if tag == 'equal':
            for k in range(i2 - i1): times[i1 + k] = ww[j1 + k][1]
        elif j2 > j1 and i2 > i1:
            s0 = ww[j1][1]; s1 = ww[j2][1] if j2 < len(ww) else ww[j2 - 1][1] + 0.4
            L = [len(sw[k]) + 1 for k in range(i1, i2)]; tot = sum(L); acc = s0
            for k, l in zip(range(i1, i2), L): times[k] = acc; acc += (s1 - s0) * l / tot
    for k in range(len(sw)):
        if times[k] is None: times[k] = times[k - 1] + 0.15 if k else 0
    bias = times[0] - LEAD  # dtw do 1º token vs onset real
    rel = [max(LEAD, t - bias) for t in times]
    for k in range(1, len(rel)): rel[k] = max(rel[k], rel[k - 1] + 0.06)
    dur = f['t1'] - f['t0']
    for k, w in enumerate(sw):
        t0 = f['t0'] + min(rel[k], dur - 0.05)
        t1 = f['t0'] + (rel[k + 1] if k + 1 < len(sw) else dur)
        out.append({'w': w, 't0': round(t0, 3), 't1': round(t1, 3), 'f': f['i']})
    report.append(f"f{f['i']:02d} bias={bias:+.2f} whisper='{' '.join(x[0] for x in ww)}'")
json.dump(out, open(P + '/src/words.json', 'w'), ensure_ascii=False, indent=0)
print('\n'.join(report))
for o in out: print(f"{o['t0']:6.2f} {o['t1']:6.2f} f{o['f']:02d} {o['w']}")
