# narração PROVISÓRIA (Piper faber) só para cronometrar planos; a final é a do ElevenLabs.
import subprocess, json, numpy as np, os, wave, sys
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, P + '/tools'); from el_texto import FR as TXT
PIPER = os.environ.get('PIPER', 'piper')
M = os.environ.get('PIPER_MODEL', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../modelos/piper/pt_BR-faber-medium.onnx'))
PAUSA = [0.3, 0.6, 0.45, 0.55, 0.5, 0.15, 0.1, 0.7, 0.6, 0.6, 0.45, 0.55, 0.25, 0.7, 0.45, 0.65, 0.5, 0.4, 0.6]
LS = [1.0]*19; LS[5] = 1.06; LS[11] = 1.06
SR = 22050; out = [np.zeros(int(0.2 * SR), np.int16)]; meta = []; t = 0.2
os.makedirs(P + '/build/fr', exist_ok=True)
for i, txt in enumerate(TXT):
    fn = f'{P}/build/fr/{i:02d}.wav'; key = txt + str(LS[i])
    if not (os.path.exists(fn) and open(fn + '.txt').read() == key):
        subprocess.run([PIPER, '-m', M, '-f', fn, '--length-scale', str(LS[i]), '--noise-scale', '0.6', '--noise-w-scale', '0.8', '--sentence-silence', '0'], input=txt.encode(), check=True, capture_output=True); open(fn + '.txt', 'w').write(key)
    with wave.open(fn) as w: a = np.frombuffer(w.readframes(w.getnframes()), np.int16)
    nz = np.where(np.abs(a) > 150)[0]; a = a[max(0, nz[0] - int(0.04 * SR)): nz[-1] + int(0.08 * SR)]
    meta.append({'i': i, 'txt': txt, 't0': round(t, 3), 't1': round(t + len(a) / SR, 3)})
    out.append(a); t += len(a) / SR
    out.append(np.zeros(int(PAUSA[i] * SR), np.int16)); t += PAUSA[i]
y = np.concatenate(out)
with wave.open(P + '/narracao.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(y.tobytes())
json.dump({'dur': len(y) / SR, 'frases': meta}, open(P + '/src/frases.json', 'w'), ensure_ascii=False, indent=1)
print(f'dur={len(y)/SR:.2f}s')
