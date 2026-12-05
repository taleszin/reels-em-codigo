"""Alinhamento da narração Nelton (arquivo único gerado no site).
Corta o áudio nas pausas (silencedetect -40 dB, >=0.2 s). Em cada trecho o início real do som é conhecido (fim da pausa),
então rodo whisper medium + DTW no trecho e corrijo o viés do DTW ancorando a 1ª palavra nesse início.
Depois casa as palavras ouvidas com o texto conhecido (difflib); a legenda segue o que FOI falado.
Saída: src/frases.json, src/words.json e build/nel/align.txt"""
import json, re, difflib, unicodedata, subprocess, os, sys
sys.path.insert(0, os.path.dirname(__file__)); from el_texto import FR as TXT
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = P + '/build/nel'
WM = os.environ.get('WHISPER_MODEL', os.path.expanduser('~/.local/share/whisper-models/ggml-small.bin'))
os.makedirs(D, exist_ok=True)
MP3 = os.environ.get('VOZ', P + '/narracao-11labs.mp3'); SRC = D + '/v16.wav'
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', MP3, '-ar', '16000', '-ac', '1', SRC], check=True)
DURA = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', SRC], capture_output=True, text=True).stdout)
def norm(s): s = unicodedata.normalize('NFD', s.lower()); s = ''.join(c for c in s if unicodedata.category(c) != 'Mn'); return re.sub(r'[^a-z0-9]', '', s)
NUM = {'1973': 'milnovecentosesetentaetres', '20': 'vinte', '12': 'doze', '13': 'treze', '1020': 'dezevinte'}
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', SRC, '-af', 'silencedetect=n=-40dB:d=0.12', '-f', 'null', '-'], capture_output=True, text=True).stderr
ss = [float(x) for x in re.findall(r'silence_start: ([0-9.]+)', r)]; se = [float(x) for x in re.findall(r'silence_end: ([0-9.]+)', r)]
sil = [(a, b) for a, b in zip(ss, se)]
cuts = [(a, b) for a, b in sil if b - a >= 0.2]
# trechos de fala: [onset, fim]
segs = []; on = 0.0
for a, b in cuts: segs.append((on, a)); on = b
if on < DURA - 0.15: segs.append((on, min(DURA, ss[-1] if ss and ss[-1] > on else DURA)))
heard = []  # [palavra, t0_abs, t1_abs]
for k, (s0, s1) in enumerate(segs):
    clip = f'{D}/c{k:02d}.wav'; c0 = max(0, s0 - 0.03)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-ss', str(c0), '-to', str(min(DURA, s1 + 0.12)), '-i', SRC, '-af', 'adelay=300,apad=pad_dur=0.4', '-ar', '16000', '-ac', '1', clip], check=True)
    if not os.path.exists(clip[:-4] + '.json'):
        subprocess.run(['whisper-cli', '-m', WM, '-l', 'pt', '-t', '4', '-ojf', '-of', clip[:-4], '--dtw', 'small', '-nfa', '--prompt', 'Pirambu, Rua do Avião, Xavante, Avenida Leste-Oeste, Rua Gomes Parente, Unitário, Correio do Ceará, O Povo, Pirambu Pensante.', '-f', clip], capture_output=True)
    toks = [t for s in json.load(open(clip[:-4] + '.json'))['transcription'] for t in s['tokens'] if not t['text'].startswith('[')]
    ww = []
    for t in toks:
        if t['text'].strip() in ',.?!:;': continue
        if t['text'].startswith(' ') or not ww: ww.append([t['text'].strip(), t['t_dtw'] / 100 - 0.3])
        else: ww[-1][0] += t['text']
    if not ww: continue
    bias = ww[0][1] - (s0 - c0)
    rel = [max(s0 - c0, w[1] - bias) for w in ww]
    for i in range(1, len(rel)): rel[i] = max(rel[i], rel[i - 1] + 0.06)
    for i, w in enumerate(ww):
        t0 = c0 + rel[i]; t1 = c0 + rel[i + 1] if i + 1 < len(ww) else s1
        heard.append([w[0], round(min(t0, s1 - 0.05), 3), round(t1, 3), k, round(bias, 3)])
# casa com o texto conhecido
sw = []; 
for fi, txt in enumerate(TXT):
    for w in txt.split(): sw.append((w, fi))
a = [norm(w) for w, _ in sw]; b = [NUM.get(norm(h[0]), norm(h[0])) for h in heard]
# whisper às vezes junta/escreve número: expande
times = [None] * len(sw); rep = []
for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
    if tag == 'equal':
        for k in range(i2 - i1): times[i1 + k] = heard[j1 + k][1:3]
    else:
        rep.append(f'{tag}: texto="{" ".join(w for w, _ in sw[i1:i2])}" ouvido="{" ".join(h[0] for h in heard[j1:j2])}"')
        if i2 > i1 and j2 > j1:  # distribui proporcional às letras no intervalo ouvido
            s0 = heard[j1][1]; s1 = heard[j2 - 1][2]; L = [len(sw[k][0]) + 1 for k in range(i1, i2)]; tot = sum(L); acc = s0
            for k, l in zip(range(i1, i2), L): times[k] = [acc, acc + (s1 - s0) * l / tot]; acc += (s1 - s0) * l / tot
for k in range(len(sw)):
    if times[k] is None: times[k] = [times[k - 1][1], times[k - 1][1] + 0.2] if k else [0, 0.2]; rep.append(f'SEM TEMPO: {sw[k][0]}')
words = [{'w': w, 't0': times[k][0], 't1': times[k][1], 'f': fi} for k, (w, fi) in enumerate(sw)]
# correções medidas na energia/cruzamentos por zero do áudio (onde o DTW falha):
# - "mil novecentos e quarenta e dois" vira 1 token "1942" no whisper e o DTW o empurra ~1 s pra frente;
#   soltura do "d" de "de" em 9,84 s, "mil" ~9,96, "s" de novecentos 10,42, fechamento do "q" de quarenta 10,92, "d" de dois ~11,36
# - "sol." do gancho: fricativa "s" começa em 2,54 s; "ali.": depois do "por" (oclusiva em 40,62) a vogal entra em 40,76 s
FIX = []  # preencher se o DTW errar algum início de palavra (medir na energia do áudio)
for fx in FIX:
    fi, ww_, nt = fx[:3]; after = fx[3] if len(fx) > 3 else None
    idx = [k for k, w in enumerate(words) if w['f'] == fi and w['w'] == ww_ and (after is None or (k and words[k - 1]['w'] == after))]
    words[idx[0]]['t0'] = nt; words[idx[0]]['t1'] = max(words[idx[0]]['t1'], nt + 0.1)
for k in range(1, len(words)): assert words[k]['t0'] > words[k - 1]['t0'], (words[k - 1], words[k])
# fim de cada palavra: no máximo o início da próxima
for k in range(len(words) - 1): words[k]['t1'] = round(min(words[k]['t1'], words[k + 1]['t0']), 3)
fr = []
for fi, txt in enumerate(TXT):
    ws = [w for w in words if w['f'] == fi]; fr.append({'i': fi, 'txt': txt, 't0': ws[0]['t0'], 't1': ws[-1]['t1']})
json.dump(words, open(P + '/src/words.json', 'w'), ensure_ascii=False, indent=0)
json.dump({'dur': DURA, 'frases': fr}, open(P + '/src/frases.json', 'w'), ensure_ascii=False, indent=1)
with open(D + '/align.txt', 'w') as f:
    f.write('ouvido (whisper por trecho): ' + ' '.join(h[0] for h in heard) + '\n')
    f.write('vieses DTW por trecho: ' + ' '.join(sorted({f'{h[3]}:{h[4]:+.2f}' for h in heard}, key=lambda x: int(x.split(':')[0]))) + '\n')
    f.write('divergências:\n' + '\n'.join(rep) + '\n')
print(open(D + '/align.txt').read())
for x in fr: print(f"f{x['i']:02d} {x['t0']:6.2f}-{x['t1']:6.2f} {x['txt']}")
