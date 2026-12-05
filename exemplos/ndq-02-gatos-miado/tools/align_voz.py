"""Alinha a voz real (ElevenLabs) com o texto de tools/texto.py.
1) prepara build/voz/v48.wav e v16.wav com a fala começando em VOICE_OFFSET (corta/insere o silêncio inicial do mp3, sem mexer em tempo/tom);
2) corta nas pausas (silencedetect -40 dB, >= 0,2 s), whisper medium + DTW por trecho, viés ancorado no início real do trecho;
3) casa o ouvido com o texto conhecido (difflib) e grava src/words.json e src/frases.json.
Correções manuais opcionais em build/voz/fix.json: [[frase, "palavra", t0], ...] (medidas na energia do áudio)."""
import json, re, difflib, unicodedata, subprocess, os, sys
H = os.path.dirname(os.path.abspath(__file__)); P = os.path.dirname(H); D = P + '/build/voz'; os.makedirs(D, exist_ok=True)
sys.path.insert(0, H); from texto import FR as TXT, VOICE_OFFSET
WM = os.environ.get('WHISPER_MODEL', os.path.expanduser('~/.local/share/whisper-models/ggml-small.bin'))
MP3 = os.environ.get('VOZ', P + '/narracao.mp3')
def sh(*a, **k): return subprocess.run(list(a), capture_output=True, text=True, **k)
def silences(src, d=0.12):
    r = sh('ffmpeg', '-hide_banner', '-i', src, '-af', f'silencedetect=n=-40dB:d={d}', '-f', 'null', '-').stderr
    return [float(x) for x in re.findall(r'silence_start: ([0-9.]+)', r)], [float(x) for x in re.findall(r'silence_end: ([0-9.]+)', r)]
ss, se = silences(MP3, 0.05)
lead = se[0] if ss and ss[0] < 0.01 else 0.0
shift = VOICE_OFFSET - lead
pre = f'adelay={int(shift*1000)}:all=1' if shift >= 0 else f'atrim=start={-shift},asetpts=PTS-STARTPTS'
sh('ffmpeg', '-y', '-loglevel', 'error', '-i', MP3, '-af', pre + ',aresample=48000', '-ac', '1', D + '/v48.wav')
sh('ffmpeg', '-y', '-loglevel', 'error', '-i', D + '/v48.wav', '-ar', '16000', '-ac', '1', D + '/v16.wav')
SRC = D + '/v16.wav'
DURA = float(sh('ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', SRC).stdout)
print(f'mp3: silêncio inicial {lead:.2f} s -> fala começa em {VOICE_OFFSET:.2f} s; duração {DURA:.2f} s')
def norm(s): s = unicodedata.normalize('NFD', s.lower()); s = ''.join(c for c in s if unicodedata.category(c) != 'Mn'); return re.sub(r'[^a-z0-9]', '', s)
ss, se = silences(SRC)
cuts = [(a, b) for a, b in zip(ss, se) if b - a >= 0.2]
segs = []; on = 0.0
for a, b in cuts: segs.append((on, a)); on = b
if on < DURA - 0.15: segs.append((on, ss[-1] if ss and ss[-1] > on else DURA))
segs = [(a, b) for a, b in segs if b - a > 0.08]
heard = []
for k, (s0, s1) in enumerate(segs):
    clip = f'{D}/c{k:02d}.wav'; c0 = max(0, s0 - 0.03)
    for f in (clip, clip[:-4] + '.json'):
        if os.path.exists(f): os.remove(f)
    sh('ffmpeg', '-loglevel', 'error', '-y', '-ss', str(c0), '-to', str(min(DURA, s1 + 0.12)), '-i', SRC, '-af', 'adelay=300,apad=pad_dur=0.4', '-ar', '16000', '-ac', '1', clip)
    sh('whisper-cli', '-m', WM, '-l', 'pt', '-t', '4', '-ojf', '-of', clip[:-4], '--dtw', 'small', '-nfa', '--prompt', 'gato, miado, filhote, rabo.', '-f', clip)
    toks = [t for s in json.load(open(clip[:-4] + '.json'))['transcription'] for t in s['tokens'] if not t['text'].startswith('[')]
    ww = []
    for t in toks:
        if t['text'].strip() in ',.?!:;…': continue
        if t['text'].startswith(' ') or not ww: ww.append([t['text'].strip(), t['t_dtw'] / 100 - 0.3])
        else: ww[-1][0] += t['text']
    if not ww: continue
    bias = ww[0][1] - (s0 - c0)
    rel = [max(s0 - c0, w[1] - bias) for w in ww]
    for i in range(1, len(rel)): rel[i] = max(rel[i], rel[i - 1] + 0.06)
    for i, w in enumerate(ww):
        t0 = c0 + rel[i]; t1 = c0 + rel[i + 1] if i + 1 < len(ww) else s1
        heard.append([w[0], round(min(t0, s1 - 0.05), 3), round(t1, 3), k, round(bias, 3)])
sw = [(w, fi) for fi, txt in enumerate(TXT) for w in txt.split()]
a = [norm(w) for w, _ in sw]; b = [norm(h[0]) for h in heard]
times = [None] * len(sw); rep = []
for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
    if tag == 'equal':
        for k in range(i2 - i1): times[i1 + k] = heard[j1 + k][1:3]
    else:
        rep.append(f'{tag}: texto="{" ".join(w for w, _ in sw[i1:i2])}" ouvido="{" ".join(h[0] for h in heard[j1:j2])}"')
        if i2 > i1 and j2 > j1:
            s0 = heard[j1][1]; s1 = heard[j2 - 1][2]; L = [len(sw[k][0]) + 1 for k in range(i1, i2)]; tot = sum(L); acc = s0
            for k, l in zip(range(i1, i2), L): times[k] = [acc, acc + (s1 - s0) * l / tot]; acc += (s1 - s0) * l / tot
for k in range(len(sw)):
    if times[k] is None: times[k] = [times[k - 1][1], times[k - 1][1] + 0.2] if k else [VOICE_OFFSET, VOICE_OFFSET + 0.2]; rep.append(f'SEM TEMPO: {sw[k][0]}')
words = [{'w': w, 't0': times[k][0], 't1': times[k][1], 'f': fi} for k, (w, fi) in enumerate(sw)]
fx = D + '/fix.json'
if os.path.exists(fx):
    for fi, w_, nt in json.load(open(fx)):
        idx = [k for k, w in enumerate(words) if w['f'] == fi and w['w'] == w_]
        words[idx[0]]['t0'] = nt; words[idx[0]]['t1'] = max(words[idx[0]]['t1'], nt + 0.1); rep.append(f'FIX {w_} -> {nt}')
for k in range(1, len(words)):
    if words[k]['t0'] <= words[k - 1]['t0']: words[k]['t0'] = words[k - 1]['t0'] + 0.06; rep.append(f'ordem forçada: {words[k]["w"]}')
for k in range(len(words) - 1): words[k]['t1'] = round(min(words[k]['t1'], words[k + 1]['t0']), 3)
fr = []
for fi, txt in enumerate(TXT):
    ws = [w for w in words if w['f'] == fi]; fr.append({'i': fi, 'txt': txt, 't0': ws[0]['t0'], 't1': ws[-1]['t1']})
json.dump(words, open(P + '/src/words.json', 'w'), ensure_ascii=False, indent=0)
json.dump({'dur': DURA, 'estimado': False, 'frases': fr}, open(P + '/src/frases.json', 'w'), ensure_ascii=False, indent=1)
with open(D + '/align.txt', 'w') as f:
    f.write('ouvido: ' + ' '.join(h[0] for h in heard) + '\n')
    f.write('vieses DTW por trecho: ' + ' '.join(sorted({f'{h[3]}:{h[4]:+.2f}' for h in heard}, key=lambda x: int(x.split(':')[0]))) + '\n')
    f.write('divergências:\n' + '\n'.join(rep) + '\n')
print(open(D + '/align.txt').read())
for x in fr: print(f"f{x['i']} {x['t0']:6.2f}-{x['t1']:6.2f} {x['txt']}")
