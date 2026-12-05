# gera a narração frase a frase com Piper (faber), insere silêncios desenhados e grava build/voz.wav + build/frases.json
import subprocess, json, numpy as np, os, wave
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PIPER = os.environ.get('PIPER', 'piper')
M = os.environ.get('PIPER_MODEL', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../modelos/piper/pt_BR-faber-medium.onnx'))
LS = float(os.environ.get('LS', '1.12'))
# (texto, pausa depois em s, length_scale opcional)
FR = [
 ("Em mil novecentos e quarenta e dois, Fortaleza fez uma coisa que pouca gente acredita.", 0.42),
 ("A cidade vaiou o sol.", 0.85, 1.15),
 ("Era trinta de janeiro, e o dia amanheceu chovendo.", 0.51),
 ("No Ceará, chuva é boa notícia.", 0.38),
 ("Naquele mês, os jornais festejavam o inverno, a estação das chuvas.", 0.59),
 ("Na Praça do Ferreira, muita gente olhava para o céu.", 0.51),
 ("O sol tentou aparecer.", 0.38),
 ("Uma vez.", 0.3, 1.2),
 ("Outra vez.", 0.3, 1.2),
 ("E as nuvens voltavam.", 0.85),
 ("Até que ele venceu as nuvens, e brilhou.", 0.51),
 ("E a praça respondeu,", 0.38),
 ("com uma vaia.", 1.36, 1.15),
 ("Um repórter do jornal O Povo passava por ali.", 0.34),
 ("Na edição daquele mesmo dia, chamou a multidão de alegres circunstantes.", 0.59),
 ("E o sol?", 0.38),
 ("Não foi embora.", 0.34),
 ("Quem foi embora foi a multidão.", 0.77),
 ("E é por isso que, até hoje, Fortaleza é lembrada como a cidade que vaiou o sol.", 0.68),
 ("E na sua cidade, qual é a história que todo mundo conta?", 0.3),
 ("Conte pra gente nos comentários.", 0.68),
 ("Portal da História do Ceará.", 0.6),
]
SR = 22050; out = []; meta = []; t = 0.35
out.append(np.zeros(int(0.35 * SR), np.int16))
os.makedirs(P + '/build/fr', exist_ok=True)
for i, f in enumerate(FR):
    txt, pause = f[0], f[1]; ls = f[2] if len(f) > 2 else LS
    fn = f'{P}/build/fr/{i:02d}.wav'
    if not (os.path.exists(fn) and open(fn+'.txt').read()==txt+str(ls)):
      subprocess.run([PIPER, '-m', M, '-f', fn, '--length-scale', str(ls), '--noise-scale', '0.6', '--noise-w-scale', '0.8', '--sentence-silence', '0'], input=txt.encode(), check=True, capture_output=True); open(fn+'.txt','w').write(txt+str(ls))
    with wave.open(fn) as w: a = np.frombuffer(w.readframes(w.getnframes()), np.int16)
    # apara silêncio das pontas
    nz = np.where(np.abs(a) > 150)[0]; a = a[max(0, nz[0] - int(0.04*SR)): nz[-1] + int(0.08*SR)]
    meta.append({'i': i, 'txt': txt, 't0': round(t, 3), 't1': round(t + len(a) / SR, 3)})
    out.append(a); t += len(a) / SR
    out.append(np.zeros(int(pause * SR), np.int16)); t += pause
y = np.concatenate(out)
with wave.open(P + '/build/voz.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(y.tobytes())
json.dump({'dur': len(y) / SR, 'frases': meta}, open(P + '/build/frases.json', 'w'), ensure_ascii=False, indent=1)
words = sum(len(m['txt'].split()) for m in meta)
print(f'dur={len(y)/SR:.2f}s palavras={words} wps={words/(len(y)/SR):.2f}')
