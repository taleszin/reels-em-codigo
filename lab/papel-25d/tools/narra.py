# narração PROVISÓRIA (Piper faber) só pra cronometrar; a final é a do ElevenLabs.
# Gera build/voz.wav, src/frases.json e src/words.json (tempo de cada palavra proporcional ao tamanho, sem whisper).
import subprocess, json, numpy as np, os, wave, sys, re
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, P + '/tools'); from texto import FR
PIPER = os.environ.get('PIPER', 'piper')
M = os.environ.get('PIPER_MODEL', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../modelos/piper/pt_BR-faber-medium.onnx'))
PAUSA = [0.45, 0.5, 0.55, 0.0]
START = 0.35
SR = 22050; out = [np.zeros(int(START * SR), np.int16)]; meta = []; words = []; t = START
os.makedirs(P + '/build/fr', exist_ok=True)
for i, txt in enumerate(FR):
    fn = f'{P}/build/fr/{i:02d}.wav'
    if not (os.path.exists(fn) and open(fn + '.txt').read() == txt):
        subprocess.run([PIPER, '-m', M, '-f', fn, '--length-scale', '0.95', '--noise-scale', '0.6', '--noise-w-scale', '0.8', '--sentence-silence', '0'], input=txt.encode(), check=True, capture_output=True); open(fn + '.txt', 'w').write(txt)
    with wave.open(fn) as w: sr = w.getframerate(); a = np.frombuffer(w.readframes(w.getnframes()), np.int16)
    assert sr == SR
    nz = np.where(np.abs(a) > 150)[0]; a = a[max(0, nz[0] - int(0.03 * SR)): nz[-1] + int(0.06 * SR)]
    d = len(a) / SR
    meta.append({'i': i, 'txt': txt, 't0': round(t, 3), 't1': round(t + d, 3)})
    # palavras: peso = letras + pausa da pontuação interna (vírgula/dois-pontos ganham respiro)
    ws = txt.split(); wt = [len(re.sub(r'\W', '', w)) + 1.5 + (2.5 if re.search(r'[,:]$', w) else 0) for w in ws]
    tot = sum(wt); acc = t + 0.02; span = d - 0.06
    for w, k in zip(ws, wt):
        dd = span * k / tot; words.append({'w': w, 't0': round(acc, 3), 't1': round(acc + dd * 0.92, 3), 'f': i}); acc += dd
    out.append(a); t += d
    out.append(np.zeros(int(PAUSA[i] * SR), np.int16)); t += PAUSA[i]
y = np.concatenate(out)
with wave.open(P + '/build/voz.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(y.tobytes())
json.dump({'dur': len(y) / SR, 'frases': meta}, open(P + '/src/frases.json', 'w'), ensure_ascii=False, indent=1)
json.dump(words, open(P + '/src/words.json', 'w'), ensure_ascii=False, indent=0)
print(f'dur={len(y)/SR:.2f}s'); [print(m['t0'], m['t1'], m['txt']) for m in meta]
