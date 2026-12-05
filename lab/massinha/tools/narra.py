# OBSOLETO: trocado por ferramentas/voz.py (Francisca, tempos reais) -> tts/fran/. Mantido só como registro.
# narração PROVISÓRIA (Piper faber) só para cronometrar planos; a final é a do ElevenLabs.
# Gera tts/narracao.wav, src/frases.json e src/words.json (tempo de palavra proporcional ao tamanho, sem whisper).
import subprocess, json, numpy as np, os, wave, sys, re
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, P + '/tools'); from texto import FR as TXT
PIPER = os.environ.get('PIPER', 'piper')
M = os.environ.get('PIPER_MODEL', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../modelos/piper/pt_BR-faber-medium.onnx'))
INICIO = 0.35
PAUSA = [0.55, 0.45, 0.45, 0.6, 0.0]
LS = [1.05, 1.0, 1.0, 1.0, 1.02]
SR = 22050; out = [np.zeros(int(INICIO * SR), np.int16)]; meta = []; words = []; t = INICIO
os.makedirs(P + '/build/fr', exist_ok=True)
for i, txt in enumerate(TXT):
    fn = f'{P}/build/fr/{i:02d}.wav'; key = txt + str(LS[i])
    if not (os.path.exists(fn) and os.path.exists(fn + '.txt') and open(fn + '.txt').read() == key):
        subprocess.run([PIPER, '-m', M, '-f', fn, '--length-scale', str(LS[i]), '--noise-scale', '0.6', '--noise-w-scale', '0.8', '--sentence-silence', '0'], input=txt.encode(), check=True, capture_output=True); open(fn + '.txt', 'w').write(key)
    with wave.open(fn) as w: a = np.frombuffer(w.readframes(w.getnframes()), np.int16)
    nz = np.where(np.abs(a) > 150)[0]; a = a[max(0, nz[0] - int(0.04 * SR)): nz[-1] + int(0.08 * SR)]
    d = len(a) / SR
    meta.append({'i': i, 'txt': txt, 't0': round(t, 3), 't1': round(t + d, 3)})
    # palavras: peso = letras + 1.5 (vogais/sílabas ~ letras); pontuação soma pausa curta
    ws = txt.split(); wt = [len(re.sub(r'[^\wÀ-ÿ]', '', w)) + 1.5 + (2.0 if re.search(r'[,.?!]$', w) else 0) for w in ws]
    span = d - 0.12; acc = t + 0.04; tot = sum(wt)
    for w, k in zip(ws, wt):
        dd = span * k / tot; words.append({'w': w, 't0': round(acc, 3), 't1': round(acc + dd * 0.92, 3), 'f': i}); acc += dd
    out.append(a); t += d
    out.append(np.zeros(int(PAUSA[i] * SR), np.int16)); t += PAUSA[i]
y = np.concatenate(out)
with wave.open(P + '/tts/narracao.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(y.tobytes())
json.dump({'dur': len(y) / SR, 'frases': meta}, open(P + '/src/frases.json', 'w'), ensure_ascii=False, indent=1)
json.dump(words, open(P + '/src/words.json', 'w'), ensure_ascii=False, indent=0)
print(f'dur={len(y)/SR:.2f}s'); [print(m['t0'], m['t1'], m['txt']) for m in meta]
