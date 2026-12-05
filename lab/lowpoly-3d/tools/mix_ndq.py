"""Mix do lab low-poly (sapo): voz na frente, trilha leve e baixa (pizzicato + kalimba), 2 tipos de efeito discretos:
'tlec' da língua e 'glup' do olho afundando. Tudo sintetizado em numpy (adaptado do 02-gatos-miado/tools/mix_ndq.py).
Uso: python3 tools/mix_ndq.py [voz.wav] -> build/mix.wav   (tempos vêm de build/timeline.json, gerado pelo render)"""
import json, wave, subprocess, sys, os
import numpy as np
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOZ = sys.argv[1] if len(sys.argv) > 1 else P + '/build/voz.wav'
SR = 48000
TL = json.load(open(P + '/build/timeline.json')); DUR = TL['DUR']; SFXT = TL['SFX']
WORDS = json.load(open(P + '/src/words.json'))
N = int(DUR * SR); rng = np.random.default_rng(7)
def T(d): return np.arange(int(d * SR)) / SR
def fft_filter(x, fn):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X * fn(f), len(x))
def bp(x, lo, hi): return fft_filter(x, lambda f: ((f > lo) & (f < hi)).astype(float))
def lp(x, c): return fft_filter(x, lambda f: 1 / np.sqrt(1 + (f / c) ** 4))
def adsr(n, a, r):
    e = np.ones(n); na, nr = int(a * SR), int(r * SR)
    if na: e[:na] = np.linspace(0, 1, na) ** 1.5
    if nr: e[-nr:] *= np.linspace(1, 0, nr) ** 2
    return e
def add(buf, t0, x, g=1.0, pan=0.0):
    i = int(t0 * SR)
    if i < 0: x = x[-i:]; i = 0
    x = x[: max(0, N - i)]
    if len(x) == 0: return
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[i:i + len(x), 0] += x * g * l * 1.414; buf[i:i + len(x), 1] += x * g * r * 1.414

# ---------- voz ----------
raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', VOZ, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
v = np.frombuffer(raw, np.float32).astype(float); voice = np.zeros(N); voice[:min(N, len(v))] = v[:N]
voice *= 0.25 / np.sqrt(np.mean(voice[np.abs(voice) > 0.01] ** 2))
hop = 480; fr = np.sqrt(np.convolve(voice ** 2, np.ones(hop) / hop, 'same'))[::hop]; act = (fr > 0.02).astype(float)
env = np.zeros_like(act); s = 0
for i, a in enumerate(act): s = s + (a - s) * (0.6 if a > s else 0.03); env[i] = s
duck = np.interp(np.arange(N), np.arange(len(env)) * hop, env)

# ---------- trilha: pizzicato + kalimba, 92 bpm, Fá maior ----------
mus = np.zeros((N, 2)); BPM = 92; beat = 60 / BPM; bar = 4 * beat
def mf(m): return 440 * 2 ** ((m - 69) / 12)
PZ = {}
def pz(m, d=0.45):
    if m not in PZ:
        n = int(d * SR); L = max(2, int(SR / mf(m))); buf = lp(np.tile(rng.uniform(-1, 1, L), 2), 2400)[:L]; out = np.zeros(n)
        for i in range(n): out[i] = buf[i % L]; buf[i % L] = 0.985 * 0.5 * (buf[i % L] + buf[(i + 1) % L])
        PZ[m] = out * adsr(n, 0.001, 0.12)
    return PZ[m]
def kal(m, d=0.7):  # kalimba: seno + parcial inarmônico curto
    t = T(d); f = mf(m)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 5) + 0.25 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 28)
    return x * adsr(len(t), 0.002, 0.1)
CH = [(41, [57, 60, 65]), (46, [58, 62, 65]), (48, [58, 60, 64]), (41, [57, 60, 65])]  # F Bb C7 F
MEL = [77, None, 76, 72, None, 74, 72, None]
for bi in range(int(DUR / bar) + 1):
    t0 = bi * bar; root, tri = CH[bi % 4]
    for k in range(8):
        tt = t0 + k * beat / 2
        if tt >= DUR - 1.2: break
        if k in (0, 4): add(mus, tt, pz(root + 12), 0.5, -0.3)
        if k in (2, 6): add(mus, tt, pz(tri[0]) + pz(tri[1]) + pz(tri[2]), 0.16, 0.2)
        if bi % 2 == 1 and MEL[k]: add(mus, tt, kal(MEL[k]), 0.16, 0.35)
for k, m in enumerate([65, 69, 72, 77]): add(mus, DUR - 1.5 + 0.08 * k, kal(m, 1.2), 0.3, -0.3 + 0.2 * k)
fade = np.ones(N); fo = int(0.8 * SR); fade[-fo:] = np.linspace(1, 0, fo) ** 2; mus *= fade[:, None]
mus *= (1 - 0.6 * duck)[:, None]

# ---------- efeitos ----------
def tlec():  # língua: estalo úmido curto + mini-whoosh
    t = T(0.16); f = np.interp(t, [0, 0.16], [1800, 500])
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 40)
    x += 0.5 * bp(rng.standard_normal(len(t)), 1500, 6000) * np.exp(-t * 30)
    return x / np.abs(x).max() * adsr(len(t), 0.002, 0.04)
def glup(f0=330, f1=170, d=0.28):  # olho afundando: bolha que desce
    t = T(d); f = np.interp(t, [0, d], [f0, f1]) * (1 + 0.08 * np.sin(2 * np.pi * 18 * t))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)
    return x / np.abs(x).max() * adsr(len(t), 0.01, 0.08)
sfx = np.zeros((N, 2))
add(sfx, SFXT['lingua'], tlec(), 0.22, 0.15)
add(sfx, SFXT['afunda'] + 0.02, glup(), 0.3, -0.1)
add(sfx, SFXT['empurra'] + 0.02, glup(300, 150, 0.34), 0.3, 0.0)
add(sfx, SFXT['cara'] + 0.02, glup(360, 180, 0.3), 0.28, 0.1)

mix = mus * 0.85 + sfx * (1 - 0.3 * duck)[:, None]
mix[:, 0] += voice; mix[:, 1] += voice
peak = np.abs(mix).max(); mix *= 0.9 / peak
with wave.open(P + '/build/mix.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
print('mix ok dur', round(DUR, 2), 'pico', round(peak, 3))
