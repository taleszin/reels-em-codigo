"""Tempos de fala ESTIMADOS (prévia sem voz): sílabas por segundo + pausas pela pontuação.
Ritmo calibrado pela fala medida da Nelton (vídeo 02 do PHC: 5,2 sílabas/s, pausa de ponto ~0,5 s), um pouco mais solto aqui.
Saída: src/frases.json e src/words.json no MESMO formato que o alinhamento real (tools/align_voz.py) gera."""
import json, re, os, sys
sys.path.insert(0, os.path.dirname(__file__)); from texto import FR, VOICE_OFFSET
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SYL = float(os.environ.get('SYL', '6.0'))    # sílabas/s (fala casual; a Nelton medida no vídeo 02 fazia 5,2 narrando calmo)
PAUSE = {'...': 0.75, '.': 0.42, '?': 0.5, ':': 0.3, ',': 0.18}
def syl(w):
    w = re.sub(r'[^a-záéíóúâêôãõàüç]', '', w.lower())
    return max(1, len(re.findall(r'[aeiouáéíóúâêôãõàü]+', w)))
def pause_of(w):
    for k in ('...', '.', '?', ':', ','):
        if w.endswith(k): return PAUSE[k]
    return 0.0
t = VOICE_OFFSET; words = []; fr = []
for fi, txt in enumerate(FR):
    t0 = t
    ws = txt.split()
    for k, w in enumerate(ws):
        d = syl(w) / SYL
        words.append({'w': w, 't0': round(t, 3), 't1': round(t + d, 3), 'f': fi})
        t += d
        if k < len(ws) - 1: t += pause_of(w)
    fr.append({'i': fi, 'txt': txt, 't0': round(t0, 3), 't1': round(t, 3)})
    t += pause_of(ws[-1])
dur = t
json.dump(words, open(P + '/src/words.json', 'w'), ensure_ascii=False, indent=0)
json.dump({'dur': round(dur, 3), 'estimado': True, 'frases': fr}, open(P + '/src/frases.json', 'w'), ensure_ascii=False, indent=1)
n = len(words); print(f'fala estimada: {fr[0]["t0"]:.2f}–{fr[-1]["t1"]:.2f} s, {n} palavras, {n / (fr[-1]["t1"] - fr[0]["t0"]):.2f} palavras/s')
