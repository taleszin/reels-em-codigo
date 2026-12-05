"""Mix do lab pixel-25d: voz provisória (ferramentas/voz.py, Francisca) na frente, chiptune suave e baixo, grilos ao fundo,
e 3 efeitos discretos: blip do macho (cada piscada), blip da fêmea (resposta, mais grave e longo), brilho na troca de mundo.
Uso: python3 tools/mix.py -> build/mix.wav. Tudo sintetizado em numpy."""
import json, wave, subprocess, os
import numpy as np
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
sc = json.loads(subprocess.run(['node', '-e', "const s=require('./src/scene.js');console.log(JSON.stringify({DUR:s.DUR,SFX:s.SFX}))"], cwd=P, capture_output=True, text=True).stdout)
DUR, SFX = sc['DUR'], sc['SFX']; N = int(DUR * SR); rng = np.random.default_rng(3)
def T(d): return np.arange(int(d * SR)) / SR
def env(n, a, r):
    e = np.ones(n); na, nr = int(a * SR), int(r * SR)
    if na: e[:na] = np.linspace(0, 1, na)
    if nr: e[-nr:] *= np.linspace(1, 0, nr) ** 2
    return e
def lp(x, c):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X / np.sqrt(1 + (f / c) ** 4), len(x))
def add(buf, t0, x, g=1.0, pan=0.0):
    i = int(t0 * SR); x = x[: max(0, N - i)]
    if i < 0 or len(x) == 0: return
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[i:i + len(x), 0] += x * g * l * 1.414; buf[i:i + len(x), 1] += x * g * r * 1.414
mf = lambda m: 440 * 2 ** ((m - 69) / 12)
def pulse(m, d, duty=0.25):
    t = T(d); ph = (t * mf(m)) % 1; return np.where(ph < duty, 1.0, -1.0) * 0.5
def tri(m, d):
    t = T(d); ph = (t * mf(m)) % 1; return 2 * np.abs(2 * ph - 1) - 1

# ---------- voz ----------
# voz neural (ferramentas/voz.py) já vem tratada: sem filtro extra aqui
raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', P + '/build/vozf/voz.wav', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
v = np.frombuffer(raw, np.float32).astype(float); voice = np.zeros(N); voice[:min(N, len(v))] = v[:N]
voice *= 0.25 / np.sqrt(np.mean(voice[np.abs(voice) > 0.01] ** 2))
hop = 480; act = (np.sqrt(np.convolve(voice ** 2, np.ones(hop) / hop, 'same'))[::hop] > 0.02).astype(float)
e = np.zeros_like(act); s = 0
for i, a in enumerate(act): s = s + (a - s) * (0.5 if a > s else 0.03); e[i] = s
duck = np.interp(np.arange(N), np.arange(len(e)) * hop, e)

# ---------- trilha chiptune: canção de ninar em Lá menor pentatônica, 80 bpm ----------
mus = np.zeros((N, 2)); beat = 60 / 80; bar = 4 * beat
CH = [(45, [57, 60, 64]), (41, [57, 60, 65]), (48, [55, 60, 64]), (43, [55, 59, 62])]   # Am F C G
MEL = [76, None, 72, 74, 76, None, 79, None, 76, None, 74, 72, 69, None, None, None]
for bi in range(int(DUR / bar) + 1):
    root, triad = CH[bi % 4]; t0 = bi * bar
    if t0 > DUR - 1.2: break
    add(mus, t0, lp(tri(root, bar * 0.95) * env(int(bar * 0.95 * SR), 0.02, 0.6), 900), 0.20, -0.1)       # baixo triangular
    for k in range(8):                                                                                       # arpejo de pulso 12,5%
        tt = t0 + k * beat / 2; m = triad[k % 3] + (12 if k >= 4 else 0)
        if tt < DUR - 1.2: add(mus, tt, lp(pulse(m, 0.22, 0.125) * env(int(0.22 * SR), 0.003, 0.17), 2600), 0.045, 0.35 * (1 if k % 2 else -1))
    if bi % 2 == 1:
        for k, m in enumerate(MEL):
            tt = t0 + k * beat / 4 * 2
            if m and tt < DUR - 1.2: add(mus, tt, lp(pulse(m, 0.34, 0.25) * env(int(0.34 * SR), 0.01, 0.25) * (1 + 0.004 * np.sin(2 * np.pi * 5 * T(0.34))), 3000), 0.035, 0.15)
for k, m in enumerate([69, 72, 76, 81]): add(mus, DUR - 1.6 + 0.12 * k, lp(pulse(m, 1.2, 0.25) * env(int(1.2 * SR), 0.005, 1.0), 2600), 0.05, -0.3 + 0.2 * k)
fade = np.ones(N); fo = int(0.9 * SR); fade[-fo:] = np.linspace(1, 0, fo) ** 2
fi_ = int(0.5 * SR); fade[:fi_] = np.linspace(0, 1, fi_)
mus *= (fade * (1 - 0.55 * duck))[:, None]

# ---------- grilos (ambiente) ----------
amb = np.zeros((N, 2))
for c in range(3):
    f0 = 4300 + 500 * c; per = 0.9 + 0.35 * c; t = 0.3 * c
    while t < DUR - 0.5:
        for k in range(3):
            d = 0.035; x = np.sin(2 * np.pi * f0 * T(d)) * np.sin(np.pi * np.arange(int(d * SR)) / int(d * SR)) ** 2
            add(amb, t + k * 0.055, x, 0.012, -0.7 + 0.7 * c)
        t += per + 0.2 * rng.random()
amb *= fade[:, None]

# ---------- efeitos ----------
sfx = np.zeros((N, 2))
def blip(m0, m1, d, duty=0.25, c=3500, a=0.004):
    t = T(d); f = mf(m0) * (mf(m1) / mf(m0)) ** (t / d); ph = np.cumsum(f) / SR % 1
    return lp(np.where(ph < duty, 0.5, -0.5) * env(len(t), a, d * 0.7), c)
# v2: blips com ataque suave, acompanhando a subida lenta da luz
for c in SFX['macho']: add(sfx, c + 0.08, blip(86, 88, 0.35, 0.5, 2200, 0.12), 0.06, 0.2)
for c in SFX['femea']: add(sfx, c + 0.1, blip(79, 81, 0.6, 0.5, 1800, 0.2), 0.08, -0.2)
def sparkle(d=0.7):   # brilho na troca de mundo: arpejo rápido descendo, bem baixo
    out = np.zeros(int(d * SR))
    for k, m in enumerate([96, 93, 88, 84, 81]):
        b = blip(m, m, 0.09, 0.5, 5000); i = int(k * 0.06 * SR); out[i:i + len(b)] += b * (1 - k * 0.15)
    return out
add(sfx, SFX['macro'] - 0.2, sparkle(), 0.05, 0.3); add(sfx, SFX['wide'] - 0.2, sparkle(), 0.05, -0.3)

mix = mus + amb + sfx * (1 - 0.3 * duck)[:, None]
mix[:, 0] += voice; mix[:, 1] += voice
mix *= 0.9 / np.abs(mix).max()
os.makedirs(P + '/build', exist_ok=True)
with wave.open(P + '/build/mix.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
print('mix ok', round(DUR, 2))
