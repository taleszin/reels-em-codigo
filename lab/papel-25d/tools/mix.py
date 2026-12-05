"""Mix do lab papel 2.5D: voz na frente, trilha de kalimba bem baixa, 3 efeitos de papel discretos
(estalo do rabo soltando, 2 petelecos do rabo pulando, deslize do cartão). Tudo sintetizado em numpy.
Uso: python3 tools/mix.py [voz.wav]  -> build/mix.wav (48 kHz estéreo)"""
import json, wave, subprocess, sys, os
import numpy as np
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOZ = sys.argv[1] if len(sys.argv) > 1 else P + '/build/vozf/voz.wav'
SR = 48000
sc = json.loads(subprocess.run(['node', '-e', "const s=require('./src/scene.js');console.log(JSON.stringify({DUR:s.DUR,SFX:s.SFX,FE:s.FR[s.FR.length-1].t1}))"], cwd=P, capture_output=True, text=True).stdout)
DUR, SFX = sc['DUR'], sc['SFX']; N = int(DUR * SR); rng = np.random.default_rng(11)
def T(d): return np.arange(int(d * SR)) / SR
def fftf(x, fn): X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X * fn(f), len(x))
def bp(x, lo, hi): return fftf(x, lambda f: np.exp(-((np.log(np.maximum(f, 1)) - np.log(np.sqrt(lo * hi))) / (0.5 * np.log(hi / lo))) ** 2))
def add(buf, t0, x, g=1.0, pan=0.0):
    i = int(t0 * SR); x = x[: max(0, N - i)]
    if i < 0 or len(x) == 0: return
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[i:i + len(x), 0] += x * g * l * 1.414; buf[i:i + len(x), 1] += x * g * r * 1.414

# voz + envelope pra ducking
raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', VOZ, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
v = np.frombuffer(raw, np.float32).astype(float); voice = np.zeros(N); voice[:min(N, len(v))] = v[:N]
voice *= 0.25 / np.sqrt(np.mean(voice[np.abs(voice) > 0.01] ** 2))
hop = 480; fr = np.sqrt(np.convolve(voice ** 2, np.ones(hop) / hop, 'same'))[::hop]; act = (fr > 0.02).astype(float)
env = np.zeros_like(act); s = 0
for i, a in enumerate(act): s = s + (a - s) * (0.5 if a > s else 0.025); env[i] = s
duck = np.interp(np.arange(N), np.arange(len(env)) * hop, env)

# trilha: kalimba (seno + 2º parcial inarmônico, ataque de unha) em Fá maior, 92 bpm
mus = np.zeros((N, 2)); beat = 60 / 92
def mf(m): return 440 * 2 ** ((m - 69) / 12)
def kal(m, d=1.4):
    t = T(d); f = mf(m)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 3.2) + 0.28 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 14) + 0.12 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 6)
    a = int(0.004 * SR); x[:a] *= np.linspace(0, 1, a); return x
CH = [[53, 57, 60], [50, 53, 57], [46, 50, 53], [48, 52, 55]]   # F Dm Bb C
ARP = [0, 1, 2, 1, 2, 1, 0, 2]
for bi in range(int(DUR / (4 * beat)) + 1):
    ch = CH[bi % 4]
    for k in range(8):
        tt = bi * 4 * beat + k * beat / 2
        if tt > DUR - 1.6: break
        add(mus, tt, kal(ch[ARP[k]] + 12, 1.2), 0.20 if k % 2 == 0 else 0.13, -0.35 + 0.1 * (k % 3))
    add(mus, bi * 4 * beat, kal(ch[0], 2.0), 0.22, 0.2)
for k, m in enumerate([65, 69, 72, 77]): add(mus, DUR - 1.55 + 0.09 * k, kal(m, 1.5), 0.24, -0.3 + 0.2 * k)
fade = np.ones(N); fo = int(0.6 * SR); fade[-fo:] = np.linspace(1, 0, fo) ** 2
mus *= (fade * (1 - 0.55 * duck))[:, None]

# efeitos de papel
def snap():   # estalo seco + baque grave (rabo soltando)
    t = T(0.16); x = bp(rng.standard_normal(len(t)), 1500, 6000) * np.exp(-t * 60) + 0.6 * np.sin(2 * np.pi * 140 * t * (1 - t * 2)) * np.exp(-t * 30)
    return x / np.abs(x).max()
def flick():  # peteleco de papel (rabo pulando)
    t = T(0.09); x = bp(rng.standard_normal(len(t)), 900, 4000) * np.exp(-t * 70); return x / np.abs(x).max()
def slide():  # cartão deslizando
    t = T(0.38); x = bp(rng.standard_normal(len(t)), 2500, 9000) * np.sin(np.pi * t / 0.38) ** 2; return x / np.abs(x).max()
sfx = np.zeros((N, 2))
add(sfx, SFX['solta'], snap(), 0.32, 0.2)
for tf in SFX['flips']: add(sfx, tf, flick(), 0.18, -0.1); add(sfx, tf + 0.4, flick(), 0.12, -0.05)
add(sfx, SFX['card'] - 0.12, slide(), 0.10, 0.25); add(sfx, SFX['card2'] - 0.1, slide(), 0.07, 0.3)

mix = mus * 0.85 + sfx
mix[:, 0] += voice; mix[:, 1] += voice
peak = np.abs(mix).max(); mix *= 0.9 / peak
os.makedirs(P + '/build', exist_ok=True)
with wave.open(P + '/build/mix.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
print('mix ok dur', round(DUR, 2), 'pico', round(peak, 3))
