"""Mix do lab vetor 2.5D: voz (Piper provisória em build/voz.wav, ou build/voz-final.wav se existir) na frente,
trilha leve e baixa (marimba suave + pad, Ré pentatônico, 84 bpm) com ducking, e 3 efeitos discretos:
whoosh do mergulho, brilho da marcação de feromônio e sininho do cartão. Tudo sintetizado em numpy.
Uso: python3 tools/mix.py -> build/mix.wav"""
import json, wave, subprocess, os
import numpy as np
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
sc = json.loads(subprocess.run(['node', '-e', "const s=require('./src/scene.js');console.log(JSON.stringify({DUR:s.DUR,SFX:s.SFX}))"], cwd=P, capture_output=True, text=True).stdout)
DUR, SFX = sc['DUR'], sc['SFX']
N = int(DUR * SR); rng = np.random.default_rng(11)
T = lambda d: np.arange(int(d * SR)) / SR
def env(n, a, r):
    e = np.ones(n); na, nr = int(a * SR), int(r * SR)
    if na: e[:na] = np.linspace(0, 1, na) ** 1.5
    if nr: e[-nr:] *= np.linspace(1, 0, nr) ** 2
    return e
def lp(x, c):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X / np.sqrt(1 + (f / c) ** 4), len(x))
def add(buf, t0, x, g=1.0, pan=0.0):
    i = int(t0 * SR)
    if i < 0: x = x[-i:]; i = 0
    x = x[:max(0, N - i)]
    if len(x) == 0: return
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[i:i + len(x), 0] += x * g * l * 1.414; buf[i:i + len(x), 1] += x * g * r * 1.414
mf = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---- voz ----
voice = np.zeros(N)
vf = P + '/build/voz-final.wav' if os.path.exists(P + '/build/voz-final.wav') else P + '/build/voz.wav'
raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', vf, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
v = np.frombuffer(raw, np.float32).astype(float); voice[:min(N, len(v))] = v[:N]
# voz.py já entrega a voz tratada: sem filtro aqui, só ganho de referência
voice *= 0.25 / np.sqrt(np.mean(voice[np.abs(voice) > 0.01] ** 2))
hop = 480; fr = np.sqrt(np.convolve(voice ** 2, np.ones(hop) / hop, 'same'))[::hop]; act = (fr > 0.02).astype(float)
e = np.zeros_like(act); s = 0
for i, a in enumerate(act): s = s + (a - s) * (0.5 if a > s else 0.025); e[i] = s
duck = np.interp(np.arange(N), np.arange(len(e)) * hop, e)

# ---- trilha: marimba macia + pad ----
mus = np.zeros((N, 2)); BPM = 84; beat = 60 / BPM
def mar(m, d=0.9):
    t = T(d); f = mf(m)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 5) + 0.25 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 18) + 0.08 * np.sin(2 * np.pi * f * 10 * t) * np.exp(-t * 40)
    return x * env(len(t), 0.003, 0.2)
def pad(ms, d):
    t = T(d); x = np.zeros_like(t)
    for m in ms:
        for det in (-0.08, 0.08): x += np.sin(2 * np.pi * mf(m + det) * t + rng.uniform(0, 6))
    return lp(x / len(ms), 900) * env(len(t), 1.2, 1.2)
CH = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61]]   # D Bm G A
ARP = [74, 76, 78, 81, 78, 76, 74, 69]
bar = 4 * beat
for b in range(int(DUR / bar) + 1):
    t0 = b * bar
    if t0 > DUR - 1: break
    add(mus, t0, pad(CH[b % 4], bar + 1.2), 0.11, 0)
    for k in range(8):
        tt = t0 + k * beat / 2
        if tt > DUR - 1.6: break
        if (k + b) % 3 != 2: add(mus, tt, mar(ARP[(k + b * 3) % 8] - (12 if k % 4 == 0 else 0)), 0.16, -0.4 + 0.1 * k)
for k, m in enumerate([62, 66, 69, 74]): add(mus, DUR - 1.7 + 0.09 * k, mar(m, 1.4), 0.2, -0.3 + 0.2 * k)
fade = np.ones(N); fo = int(1.0 * SR); fade[-fo:] = np.linspace(1, 0, fo) ** 2
mus *= fade[:, None]; mus *= (1 - 0.6 * duck)[:, None]

# ---- efeitos (3) ----
sfx = np.zeros((N, 2))
# 1) whoosh do mergulho: ruído filtrado com varredura subindo
d = 1.4; t = T(d); n = rng.standard_normal(len(t)); w = np.zeros_like(n)
cut = 300 + 3500 * (t / d) ** 2; a = np.exp(-2 * np.pi * cut / SR); y = 0
for i in range(len(n)): y = (1 - a[i]) * n[i] + a[i] * y; w[i] = y
w *= np.sin(np.pi * t / d) ** 2; w /= np.abs(w).max()
add(sfx, SFX['mergulho'] - 0.3, w, 0.22, 0.2)
# 2) brilho da marcação: arpejo de sininhos bem baixo
for k, m in enumerate([86, 90, 93, 98]):
    tt = T(0.6); x = np.sin(2 * np.pi * mf(m) * tt) * np.exp(-tt * 9) * env(len(tt), 0.002, 0.1)
    add(sfx, SFX['marca'] + 0.06 * k, x, 0.09, -0.2 + 0.15 * k)
# 3) sininho do cartão
for k, m in enumerate([81, 86]):
    tt = T(1.2); x = (np.sin(2 * np.pi * mf(m) * tt) + 0.3 * np.sin(2 * np.pi * mf(m) * 2.76 * tt) * np.exp(-tt * 6)) * np.exp(-tt * 3.5) * env(len(tt), 0.002, 0.3)
    add(sfx, SFX['cartao'] + 0.12 * k, x, 0.13, 0.15)

mix = mus * 0.85 + sfx * (1 - 0.3 * duck)[:, None]
mix[:, 0] += voice; mix[:, 1] += voice
peak = np.abs(mix).max(); mix *= 0.9 / peak
with wave.open(P + '/build/mix.wav', 'wb') as wv:
    wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
print('mix ok', vf.split('/')[-1], 'dur', DUR)
