"""Voz provisória NATURAL pros testes do NDQ (substitui o Piper). Voz neural da Microsoft via edge-tts + o mesmo
tratamento usado na voz da ElevenLabs (EQ quente, de-ess, compressor, ambiente curto). Tempos de palavra vêm do
próprio TTS (WordBoundary), então não precisa de whisper.

uso: python3 ferramentas/voz.py <frases.txt> <saida_dir> [--voz pt-BR-ThalitaMultilingualNeural] [--rate +6%] [--pausa 0.35] [--offset 0.4]
  frases.txt: uma frase por linha (o índice da linha = índice da frase usado pela cena).
gera em <saida_dir>: voz.wav (48 kHz mono, tratada), frases.json {dur, frases:[{i,txt,t0,t1}]}, words.json [{w,t0,t1,f}]
Pausa extra depois de uma frase: termine a linha com ' ||0.8' (segundos).
Vozes: pt-BR-ThalitaMultilingualNeural (fem., a mais natural), pt-BR-FranciscaNeural (fem.), pt-BR-AntonioNeural (masc.)."""
import asyncio, json, os, re, subprocess, sys, tempfile, argparse
import edge_tts

ap = argparse.ArgumentParser()
ap.add_argument('frases'); ap.add_argument('out')
ap.add_argument('--voz', default='pt-BR-FranciscaNeural')
ap.add_argument('--rate', type=int, default=-6); ap.add_argument('--pitch', type=int, default=0)
ap.add_argument('--ref', default=os.path.dirname(os.path.abspath(__file__)) + '/ref-timbre.json', help='LTAS da ElevenLabs pra casar o timbre ("" desliga)')
ap.add_argument('--sem-prosodia', action='store_true')
ap.add_argument('--pausa', type=float, default=0.32); ap.add_argument('--offset', type=float, default=0.4)
a = ap.parse_args()
os.makedirs(a.out, exist_ok=True)
linhas = [l.rstrip('\n') for l in open(a.frases) if l.strip()]
FR, EXTRA = [], []
for l in linhas:
    m = re.match(r'^(.*?)\s*\|\|\s*([0-9.]+)\s*$', l)
    FR.append((m.group(1) if m else l).strip()); EXTRA.append(float(m.group(2)) if m else 0.0)

FILTRO = ('highpass=f=75,equalizer=f=180:t=q:w=1.0:g=2,equalizer=f=3200:t=q:w=1.5:g=-1.5,'
          'equalizer=f=7000:t=q:w=2:g=-2.5,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2,'
          'aecho=0.9:0.85:28|47:0.10|0.06')

def prosodia(i, txt):
    # variação de frase a frase, como um narrador real: gancho um pouco mais rápido e alto, frases do meio alternando
    # o tom, pergunta mais alta e sem pressa, última frase desacelerando
    if a.sem_prosodia: return a.rate, a.pitch
    r, p = a.rate, a.pitch + [0, 9, -7, 7, -5, 5][i % 6]
    if i == 0: r += 4; p += 8
    if txt.rstrip().endswith("?"): p += 12; r -= 3
    if i == len(FR) - 1: r -= 3
    return r, p

async def tts(txt, mp3, i):
    r, p = prosodia(i, txt)
    c = edge_tts.Communicate(txt, a.voz, rate=f'{r:+d}%', pitch=f'{p:+d}Hz', boundary='WordBoundary')
    ws = []
    with open(mp3, 'wb') as f:
        async for ch in c.stream():
            if ch['type'] == 'audio': f.write(ch['data'])
            elif ch['type'] == 'WordBoundary': ws.append((ch['text'], ch['offset'] / 1e7, (ch['offset'] + ch['duration']) / 1e7))
    return ws

def dur(f): return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout)

tmp = tempfile.mkdtemp()
partes, frases, words, t = [], [], [], a.offset
for i, txt in enumerate(FR):
    mp3 = f'{tmp}/{i:02d}.mp3'; wav = f'{tmp}/{i:02d}.wav'
    ws = asyncio.run(tts(txt, mp3, i))
    # corta o silêncio do começo/fim que o TTS põe, guardando quanto saiu do começo
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', mp3, '-ar', '48000', '-ac', '1', wav], check=True)
    lead = ws[0][1] - 0.05 if ws else 0.0
    end = (ws[-1][2] + 0.12) if ws else dur(wav)
    cut = f'{tmp}/{i:02d}c.wav'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-af', f'atrim={max(0, lead)}:{end},asetpts=PTS-STARTPTS', cut], check=True)
    d = dur(cut)
    # casa as palavras do texto (com pontuação) com as do TTS, na ordem
    toks = txt.split(); k = 0; norm = lambda s: re.sub(r'\W', '', s.lower())
    for tok in toks:
        if k < len(ws) and (norm(ws[k][0]) and norm(ws[k][0]) in norm(tok) or norm(tok) in norm(ws[k][0])):
            w0, w1 = ws[k][1] - lead, ws[k][2] - lead; k += 1
            while k < len(ws) and not norm(ws[k][0]): k += 1
        else:
            w0 = words[-1]['t1'] - t if words and words[-1]['f'] == i else 0.0; w1 = w0 + 0.2
        words.append({'w': tok, 't0': round(t + w0, 3), 't1': round(t + w1, 3), 'f': i})
    frases.append({'i': i, 'txt': txt, 't0': round(t, 3), 't1': round(t + d, 3)})
    partes.append(cut); t += d
    p = a.pausa + EXTRA[i] + (0.12 if txt.rstrip().endswith('?') else 0) + 0.04 * ((i * 7919) % 5 - 2) / 2
    sil = f'{tmp}/{i:02d}s.wav'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', f'anullsrc=r=48000:cl=mono', '-t', str(p), sil], check=True)
    partes.append(sil); t += p
for k in range(len(words) - 1): words[k]['t1'] = round(min(words[k]['t1'], words[k + 1]['t0']), 3)
eq = ''
if a.ref and os.path.exists(a.ref):
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from voz_analise import analisa, BANDS
    cru = f'{tmp}/cru.wav'; open(f'{tmp}/c.txt', 'w').write(''.join(f"file '{p}'\n" for p in partes))
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{tmp}/c.txt', cru], check=True)
    ref = json.load(open(a.ref))['ltas_db']; meu = analisa(cru)['ltas_db']
    import numpy as np
    dif = np.clip(np.array(ref) - np.array(meu), -6, 6); dif = np.convolve(np.pad(dif, 1, mode='edge'), [0.25, 0.5, 0.25], 'valid')
    dif *= 0.7   # casa 70% do caminho: corrige o timbre sem copiar defeito
    eq = "firequalizer=gain_entry='" + ';'.join(f'entry({b},{g:.1f})' for b, g in zip(BANDS, dif)) + "'," 
lst = f'{tmp}/l.txt'; open(lst, 'w').write(''.join(f"file '{p}'\n" for p in partes))
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst,
                '-af', f'adelay={int(a.offset * 1000)}:all=1,{eq}{FILTRO},apad=pad_dur=0.3', '-ar', '48000', '-ac', '1', a.out + '/voz.wav'], check=True)
D = dur(a.out + '/voz.wav')
json.dump({'dur': D, 'estimado': False, 'voz': a.voz, 'frases': frases}, open(a.out + '/frases.json', 'w'), ensure_ascii=False, indent=1)
json.dump(words, open(a.out + '/words.json', 'w'), ensure_ascii=False, indent=0)
print(f'voz.wav {D:.2f}s  ({a.voz}, rate {a.rate}%, eq {"ElevenLabs" if eq else "não"})')
for f in frases: print(f"f{f['i']} {f['t0']:6.2f}-{f['t1']:6.2f} {f['txt']}")
