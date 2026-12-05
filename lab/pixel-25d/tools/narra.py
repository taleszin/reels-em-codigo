# narração PROVISÓRIA (Piper faber) só para cronometrar; a final será a do ElevenLabs.
# Tempos das palavras: proporcionais ao nº de letras dentro de cada frase (sem whisper).
import subprocess, json, numpy as np, os, wave, sys, re
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, P + '/tools'); from texto import FR
PIPER = os.environ.get('PIPER', 'piper')
M = os.environ.get('PIPER_MODEL', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../modelos/piper/pt_BR-faber-medium.onnx'))
PAUSA = [0.8, 0.7, 1.0, 1.0, 0.6]
SR = 22050; t = 0.35; out = [np.zeros(int(t * SR), np.int16)]; meta = []; words = []
os.makedirs(P + '/build/fr', exist_ok=True)
for i, txt in enumerate(FR):
    fn = f'{P}/build/fr/{i:02d}.wav'
    if not (os.path.exists(fn) and open(fn + '.txt').read() == txt):
        subprocess.run([PIPER, '-m', M, '-f', fn, '--length-scale', '1.0', '--noise-scale', '0.6', '--noise-w-scale', '0.8', '--sentence-silence', '0'], input=txt.encode(), check=True, capture_output=True); open(fn + '.txt', 'w').write(txt)
    with wave.open(fn) as w: a = np.frombuffer(w.readframes(w.getnframes()), np.int16)
    nz = np.where(np.abs(a) > 150)[0]; a = a[max(0, nz[0] - int(0.03 * SR)): nz[-1] + int(0.06 * SR)]
    d = len(a) / SR
    meta.append({'i': i, 'txt': txt, 't0': round(t, 3), 't1': round(t + d, 3)})
    ws = txt.split(); wt = [len(re.sub(r'[^\wÀ-ú]', '', w)) + 1.2 + (2.5 if re.search(r'[.,?:]$', w) else 0) for w in ws]
    acc = t; tot = sum(wt)
    for w, k in zip(ws, wt):
        dd = d * k / tot; words.append({'w': w, 't0': round(acc, 3), 't1': round(acc + dd, 3), 'f': i}); acc += dd
    out.append(a); t += d
    out.append(np.zeros(int(PAUSA[i] * SR), np.int16)); t += PAUSA[i]
y = np.concatenate(out)
with wave.open(P + '/build/voz.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(y.tobytes())
json.dump({'dur': len(y) / SR, 'frases': meta}, open(P + '/src/frases.json', 'w'), ensure_ascii=False, indent=1)
json.dump(words, open(P + '/src/words.json', 'w'), ensure_ascii=False)
print(f'dur={len(y)/SR:.2f}s'); [print(m['t0'], m['t1'], m['txt']) for m in meta]
