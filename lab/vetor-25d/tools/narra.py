# Narração PROVISÓRIA (Piper faber) só para cronometrar; a final é gravada na ElevenLabs.
# Gera build/voz.wav, src/frases.json e src/words.json (tempo da palavra proporcional ao tamanho dentro da frase).
import subprocess, json, numpy as np, os, wave, sys, re
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, P + '/tools'); from texto import FR
PIPER = os.environ.get('PIPER', 'piper')
M = os.environ.get('PIPER_MODEL', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../modelos/piper/pt_BR-faber-medium.onnx'))
START = 0.35
PAUSA = [0.55, 0.45, 0.7, 0.0]
SR = 22050; out = [np.zeros(int(START * SR), np.int16)]; meta = []; words = []; t = START
os.makedirs(P + '/build/fr', exist_ok=True)
for i, txt in enumerate(FR):
    fn = f'{P}/build/fr/{i:02d}.wav'
    if not (os.path.exists(fn) and open(fn + '.txt').read() == txt):
        subprocess.run([PIPER, '-m', M, '-f', fn, '--length-scale', '1.06', '--noise-scale', '0.6', '--noise-w-scale', '0.8', '--sentence-silence', '0.12'], input=txt.encode(), check=True, capture_output=True)
        open(fn + '.txt', 'w').write(txt)
    with wave.open(fn) as w: a = np.frombuffer(w.readframes(w.getnframes()), np.int16)
    nz = np.where(np.abs(a) > 150)[0]; a = a[max(0, nz[0] - int(0.03 * SR)): nz[-1] + int(0.06 * SR)]
    d = len(a) / SR
    meta.append({'i': i, 'txt': txt, 't0': round(t, 3), 't1': round(t + d, 3)})
    # palavras: peso = letras + pausa extra após pontuação
    ws = txt.split(); wt = [len(re.sub(r'\W', '', w)) + 1.2 for w in ws]
    pz = [2.5 if re.search(r'[.,?!:]$', w) and k < len(ws) - 1 else 0 for k, w in enumerate(ws)]
    tot = sum(wt) + sum(pz); u = t
    for k, w in enumerate(ws):
        dw = d * wt[k] / tot; words.append({'w': w, 't0': round(u, 3), 't1': round(u + dw, 3), 'f': i}); u += dw + d * pz[k] / tot
    out.append(a); t += d
    out.append(np.zeros(int(PAUSA[i] * SR), np.int16)); t += PAUSA[i]
y = np.concatenate(out)
with wave.open(P + '/build/voz.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(y.tobytes())
json.dump({'dur': len(y) / SR, 'estimado': True, 'frases': meta}, open(P + '/src/frases.json', 'w'), ensure_ascii=False, indent=1)
json.dump(words, open(P + '/src/words.json', 'w'), ensure_ascii=False, indent=0)
print(f'dur={len(y)/SR:.2f}s'); [print(m) for m in meta]
