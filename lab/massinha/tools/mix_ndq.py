"""Mix do lab massinha (beija-flor): voz na frente, trilha leve e baixa (kalimba de madeira, combina com massinha),
3 efeitos discretos: zumbido das asas (nos planos em que ele paira), "plop" de massa no título, golinho na flor.
Uso: python3 tools/mix_ndq.py [voz|previa] -> build/mix.wav   (voz = tts/fran/voz.wav, gerada por ferramentas/voz.py — já tratada; aqui só ganho, nenhum filtro)
Tudo sintetizado em numpy."""
import json, wave, subprocess, sys, os
import numpy as np
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODE = sys.argv[1] if len(sys.argv) > 1 else 'voz'
SR = 48000
sc = json.loads(subprocess.run(['node', '-e', "const s=require('./src/scene.js');console.log(JSON.stringify({DUR:s.DUR,SFX:s.SFX}))"], cwd=P, capture_output=True, text=True).stdout)
DUR, SFX = sc['DUR'], sc['SFX']
N = int(DUR * SR); rng = np.random.default_rng(11)
WORDS = json.load(open(P + '/src/words.json'))
def T(d): return np.arange(int(d * SR)) / SR
def fft_filter(x, fn):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X * fn(f), len(x))
def bp(x, lo, hi): return fft_filter(x, lambda f: np.exp(-((np.log(np.maximum(f, 1) / np.sqrt(lo * hi))) / np.log(hi / lo) * 2) ** 2))
def lp(x, c): return fft_filter(x, lambda f: 1 / np.sqrt(1 + (f / c) ** 4))
def add(buf, t0, x, g=1.0, pan=0.0):
    i = int(t0 * SR)
    if i < 0: x = x[-i:]; i = 0
    x = x[: max(0, N - i)]
    if len(x) == 0: return
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[i:i + len(x), 0] += x * g * l * 1.414; buf[i:i + len(x), 1] += x * g * r * 1.414

# ---------- voz ----------
voice = np.zeros(N)
if MODE == 'voz':
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', P + '/tts/fran/voz.wav', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    v = np.frombuffer(raw, np.float32).astype(float); voice[:min(N, len(v))] = v[:N]
    voice *= 0.25 / np.sqrt(np.mean(voice[np.abs(voice) > 0.01] ** 2))
hop = 480; act = np.zeros(N // hop + 1)
for w in WORDS: act[int(w['t0'] * SR / hop):int(w['t1'] * SR / hop)] = 1
env = np.zeros_like(act); s = 0
for i, a in enumerate(act): s = s + (a - s) * (0.6 if a > s else 0.03); env[i] = s
duck = np.interp(np.arange(N), np.arange(len(env)) * hop, env)

# ---------- trilha: kalimba (seno + parciais inarmônicas, decaimento rápido), 104 bpm, Fá maior ----------
mus = np.zeros((N, 2)); BPM = 104; beat = 60 / BPM
def mf(m): return 440 * 2 ** ((m - 69) / 12)
KC = {}
def kal(m, d=0.9):
    if m not in KC:
        t = T(d); f = mf(m)
        x = np.sin(2 * np.pi * f * t) * np.exp(-t * 5) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 14) + 0.12 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 30)
        x[:int(0.003 * SR)] *= np.linspace(0, 1, int(0.003 * SR)); KC[m] = x
    return KC[m]
CH = [(41, [65, 69, 72]), (46, [65, 70, 74]), (48, [67, 70, 72]), (41, [65, 69, 72])]   # F Bb C F
MEL = [77, None, 76, 72, None, 74, 72, None]
nb = int(DUR / beat)
for b in range(nb):
    tt = b * beat
    if tt > DUR - 1.6: break
    root, tri = CH[(b // 4) % 4]
    if b % 4 == 0: add(mus, tt, kal(root + 12, 1.2), 0.5, -0.2)
    if b % 2 == 1: add(mus, tt, kal(tri[0]) + kal(tri[1]) + kal(tri[2]), 0.13, 0.2)
    m = MEL[b % 8] if (b // 8) % 2 == 1 else None
    if m: add(mus, tt + beat * 0.5, kal(m, 0.6), 0.2, 0.35)
for k, m in enumerate([65, 69, 72, 77]): add(mus, DUR - 1.7 + 0.09 * k, kal(m, 1.4), 0.3, -0.3 + 0.2 * k)
fade = np.ones(N); fo = int(0.6 * SR); fade[-fo:] = np.linspace(1, 0, fo) ** 2; mus *= fade[:, None]
mus *= (1 - 0.6 * duck)[:, None]

# ---------- efeitos ----------
sfx = np.zeros((N, 2))
def hum(d):  # zumbido: batida de ~42 Hz com harmônicos filtrados (o que o ouvido pega é o "hmmm" 150–900 Hz)
    t = T(d); f = 42 * (1 + 0.03 * np.sin(2 * np.pi * 0.7 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR; x = np.zeros_like(t)
    for h in range(2, 22): x += np.sin(h * ph) / h ** 0.7
    x = bp(x + 0.4 * rng.standard_normal(len(t)), 140, 900)
    e = np.ones(len(t)); a = int(0.25 * SR); e[:a] = np.linspace(0, 1, a); e[-a:] = np.linspace(1, 0, a)
    return x / np.abs(x).max() * e
for a, b in SFX['hum']: add(sfx, a, hum(b - a), 0.06, -0.1)
def plop():  # massa apertada: queda de tom curta + estalo úmido
    t = T(0.16); f = 340 * np.exp(-t * 14) + 90; x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 26)
    x += 0.25 * lp(rng.standard_normal(len(t)), 2500) * np.exp(-t * 80); return x / np.abs(x).max()
add(sfx, SFX['pop'], plop(), 0.32, 0.0)
add(sfx, SFX['pop'] + 0.17, plop(), 0.26, 0.1)
def gole():  # bolhinha: tom subindo rápido
    t = T(0.09); f = 700 + 2600 * (t / 0.09) ** 1.5; x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 0.09) ** 2; return x
add(sfx, SFX['gole'], gole(), 0.14, 0.3)
add(sfx, SFX['gole'] + 0.22, gole(), 0.1, 0.3)

mix = mus * 0.85 + sfx * (1 - 0.35 * duck)[:, None]
mix[:, 0] += voice; mix[:, 1] += voice
peak = np.abs(mix).max(); mix *= 0.9 / peak
os.makedirs(P + '/build', exist_ok=True)
with wave.open(P + '/build/mix.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
print('mix ok', MODE, 'dur', round(DUR, 2), 'pico', round(peak, 3))
