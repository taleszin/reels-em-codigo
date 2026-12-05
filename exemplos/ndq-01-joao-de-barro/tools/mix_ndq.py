"""Mix do NDQ #01 (joão-de-barro): voz na frente, trilha leve e acolhedora bem baixa (pizzicato), 3 efeitos: 2 cantos curtos e 1 zumbido.
Uso: python3 tools/mix_ndq.py [voz|previa] -> build/mix.wav
 voz    = usa build/voz/v48.wav (preparado pelo align_voz.py), ducking pelo envelope real
 previa = sem voz, ducking pelos tempos estimados de src/words.json
Tudo sintetizado em numpy."""
import json, wave, subprocess, sys, os
import numpy as np
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODE = sys.argv[1] if len(sys.argv) > 1 else 'voz'
SR = 48000
sc = json.loads(subprocess.run(['node', '-e', "const s=require('./src/scene.js');console.log(JSON.stringify({B:s.B,DUR:s.DUR,SFX:s.SFX}))"], cwd=P, capture_output=True, text=True).stdout)
DUR, B, SFXT = sc['DUR'], sc['B'], sc['SFX']
N = int(DUR * SR); rng = np.random.default_rng(7)
FR = json.load(open(P + '/src/frases.json'))['frases']; WORDS = json.load(open(P + '/src/words.json'))
F = lambda i: FR[i]['t0']; FE = lambda i: FR[i]['t1']
def word(fi, prefix):
    for w in WORDS:
        if w['f'] == fi and w['w'].lower().startswith(prefix): return w
    raise KeyError(prefix)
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

# ---------- voz / envelope de ducking ----------
voice = np.zeros(N)
if MODE == 'voz':
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', P + '/build/voz/v48.wav', '-af', 'highpass=f=60', '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'], capture_output=True).stdout
    v = np.frombuffer(raw, np.float32).astype(float); voice[:min(N, len(v))] = v[:N]
    voice *= 0.25 / np.sqrt(np.mean(voice[np.abs(voice) > 0.01] ** 2))
    hop = 480; fr = np.sqrt(np.convolve(voice ** 2, np.ones(hop) / hop, 'same'))[::hop]; act = (fr > 0.02).astype(float)
else:
    hop = 480; act = np.zeros(N // hop + 1)
    for w in WORDS: act[int(w['t0'] * SR / hop):int(w['t1'] * SR / hop)] = 1
env = np.zeros_like(act); s = 0
for i, a in enumerate(act): s = s + (a - s) * (0.6 if a > s else 0.03); env[i] = s
duck = np.interp(np.arange(N), np.arange(len(env)) * hop, env)

# ---------- trilha: pizzicato leve, 112 bpm, Dó maior ----------
mus = np.zeros((N, 2)); BPM = 96; beat = 60 / BPM; bar = 4 * beat
def mf(m): return 440 * 2 ** ((m - 69) / 12)
PZ = {}
def pz(m, d=0.45):  # pizzicato: corda dedilhada curta (Karplus-Strong com amortecimento alto)
    if m not in PZ:
        n = int(d * SR); L = max(2, int(SR / mf(m))); buf = lp(np.tile(rng.uniform(-1, 1, L), 2), 2600)[:L]; out = np.zeros(n)
        for i in range(n): out[i] = buf[i % L]; buf[i % L] = 0.985 * 0.5 * (buf[i % L] + buf[(i + 1) % L])
        PZ[m] = out * adsr(n, 0.001, 0.12)
    return PZ[m]
CH = [(48, [60, 64, 67]), (53, [60, 65, 69]), (55, [59, 62, 67]), (48, [60, 64, 67])]  # C F G C
MEL = [72, None, 74, 76, 79, None, 76, None]   # motivo "na ponta dos pés"
v_ = word(1, 'verdade')['t0']
SECT = [(0, 1.0), (v_ - 0.15, 0.0), (B[3], 1.0), (DUR, 1.0)]   # a trilha some no "não é verdade" e volta com o casal
def level(t):
    for (a, la), (b, lb) in zip(SECT, SECT[1:]):
        if a <= t < b: return la
    return 1.0
for bi in range(int(DUR / bar) + 1):
    t0 = bi * bar; root, tri = CH[bi % 4]
    for k in range(8):
        tt = t0 + k * beat / 2
        if tt >= DUR - 1.0: break
        if k in (0, 4): add(mus, tt, pz(root - 12 + 12), 0.5, -0.3)
        if k in (2, 6): add(mus, tt, pz(tri[0]) + pz(tri[1]) + pz(tri[2]), 0.18, 0.2)
        if bi % 2 == 1 and MEL[k]: add(mus, tt, pz(MEL[k], 0.3), 0.22, 0.35)
SIGN = F(len(FR) - 1) + 0.3
for k, m in enumerate([60, 64, 67, 72]): add(mus, DUR - 1.4 + 0.07 * k, pz(m, 0.8), 0.35, -0.3 + 0.2 * k)
lv = np.array([level(t) for t in np.arange(0, DUR, 0.01)]); lv = np.convolve(lv, np.ones(5) / 5, 'same')
lvl = np.interp(np.arange(N) / SR, np.arange(len(lv)) * 0.01, lv); mus *= lvl[:, None]
fade = np.ones(N); fo = int(0.8 * SR); fade[-fo:] = np.linspace(1, 0, fo) ** 2; mus *= fade[:, None]
mus *= (1 - 0.6 * duck)[:, None]

# ---------- efeitos: canto curto (trinado descendente do joão-de-barro) e zumbido ----------
def chirp(n=9, f0=3600):
    out = np.zeros(int(1.6 * SR)); tt = 0.0
    for k in range(n):
        d = 0.07; t = T(d); f = (f0 - k * 140) * (1 + 0.25 * np.exp(-t / 0.015)) * (1 - 0.15 * t / d)
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 2
        i = int(tt * SR); out[i:i + len(x)] += x; tt += 0.085 + 0.004 * k
    return out[:int((tt + 0.1) * SR)] * 0.6
def buzz(d=0.9):
    t = T(d); f = 220 * (1 + 0.04 * np.sin(2 * np.pi * 7 * t)); ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(h * ph) / h for h in range(1, 14)); x = bp(x, 150, 3000)
    return x / np.abs(x).max() * adsr(len(t), 0.15, 0.3) * (0.6 + 0.4 * np.sin(np.pi * t / d))
sfx = np.zeros((N, 2))
add(sfx, SFXT['canto'][0], chirp(), 0.22, 0.4)
add(sfx, SFXT['canto'][1], chirp(7, 3300), 0.16, -0.3); add(sfx, SFXT['canto'][1] + 0.12, chirp(6, 3900), 0.13, 0.4)
add(sfx, SFXT['zumbido'], buzz(1.0), 0.16, 0.3)

mix = mus * 0.9 + sfx * (1 - 0.35 * duck)[:, None]
mix[:, 0] += voice; mix[:, 1] += voice
peak = np.abs(mix).max(); mix *= 0.9 / peak
os.makedirs(P + '/build', exist_ok=True)
with wave.open(P + '/build/mix.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
print('mix ok', MODE, 'dur', round(DUR, 2), 'pico', round(peak, 3))
