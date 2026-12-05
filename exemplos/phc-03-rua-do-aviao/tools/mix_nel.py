"""Mix do vídeo 02: narração na frente, trilha calma sintetizada com ducking, poucos efeitos.
Versão Nelton: voz = narracao-nelton.mp3 (gerada no site da ElevenLabs), sem alterar tempo/tom; só passa-alta leve.
Tudo sintetizado em numpy (sem samples). Uso: python3 tools/mix_nel.py -> build/mix_nel.wav
"""
import os, json, wave, subprocess
import numpy as np

P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
_sc = json.loads(subprocess.run(['node', '-e', "const s=require('./src/scene.js');console.log(JSON.stringify({B:s.B,DUR:s.DUR}))"], cwd=P, capture_output=True, text=True).stdout)
DUR = _sc['DUR']
N = int(DUR * SR)
rng = np.random.default_rng(42)
FR = json.load(open(P + '/src/frases.json'))['frases']
WORDS = json.load(open(P + '/src/words.json'))
F = lambda i: FR[i]['t0']
FE = lambda i: FR[i]['t1']
def word(fi, prefix):
    for w in WORDS:
        if w['f'] == fi and w['w'].lower().startswith(prefix): return w
    raise KeyError(prefix)
B = _sc['B']
SIGN = B[14] + 0.25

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
    i = int(t0 * SR); x = x[: max(0, N - i)]
    if len(x) == 0 or i < 0: return
    if x.ndim == 1:
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        buf[i:i + len(x), 0] += x * g * l * 1.414; buf[i:i + len(x), 1] += x * g * r * 1.414
    else: buf[i:i + len(x)] += x * g

# ---------------- voz ----------------
raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', P + '/narracao-nelton.mp3', '-af', 'highpass=f=60,aresample=48000', '-ac', '1', '-f', 'f32le', '-'], capture_output=True).stdout
v = np.frombuffer(raw, np.float32).astype(float)
voice = np.zeros(N); voice[:min(N, len(v))] = v[:N]
voice *= 0.25 / np.sqrt(np.mean(voice[np.abs(voice) > 0.01] ** 2))   # RMS da fala ~ -12 dBFS
# envelope p/ ducking (ataque 40 ms, soltura 350 ms)
hop = 480; fr = np.sqrt(np.convolve(voice ** 2, np.ones(hop) / hop, 'same'))[::hop]
act = (fr > 0.02).astype(float); env = np.zeros_like(act); s = 0
for i, a in enumerate(act):
    s = s + (a - s) * (0.6 if a > s else 0.03); env[i] = s
duck = np.interp(np.arange(N), np.arange(len(env)) * hop, env)

# ---------------- trilha: violão dedilhado + pad, 72 bpm, Ré maior ----------------
mus = np.zeros((N, 2))
BPM = 72; beat = 60 / BPM; bar = 4 * beat
def mf(m): return 440 * 2 ** ((m - 69) / 12)
def pluck(f, d=1.6, bright=0.5):
    n = int(d * SR); L = max(2, int(SR / f)); buf = rng.uniform(-1, 1, L); buf = lp(np.concatenate([buf, buf]), 3000 * bright + 800)[:L]
    out = np.zeros(n); dec = 0.996
    for i in range(n): out[i] = buf[i % L]; buf[i % L] = dec * 0.5 * (buf[i % L] + buf[(i + 1) % L])
    return out * adsr(n, 0.002, 0.3)
PL = {}
def pl(m):
    if m not in PL: PL[m] = pluck(mf(m))
    return PL[m]
def pad(ms, d):
    t = T(d); x = sum(np.sin(2 * np.pi * mf(m) * t * (1 + 0.0015 * k)) + 0.3 * np.sin(4 * np.pi * mf(m) * t) for k, m in enumerate(ms))
    return lp(x, 1400) * adsr(len(t), 0.9, 1.0) / len(ms)
CH = [(50, [62, 66, 69]), (47, [59, 62, 66]), (43, [59, 62, 67]), (45, [61, 64, 69])]  # D Bm G A
ARP = [0, 2, 1, 2, 0, 2, 1, 2]
# intensidade por trecho (0 = silêncio)
SECT = [(0, 1.0), (B[2], 0.75), (B[6], 0.6), (F(9) + 0.3, 0.0), (B[7] + 0.35, 1.0), (word(12, 'vaia')['t0'] + 0.3, 0.35), (B[9], 0.85), (B[12], 1.0), (DUR, 1.0)]
def level(t):
    for (a, la), (b, lb) in zip(SECT, SECT[1:]):
        if a <= t < b: return la
    return 1.0
nb = int(DUR / bar) + 1
for bi in range(nb):
    t0 = bi * bar; root, tri = CH[bi % 4]
    if t0 > DUR - 3.0: root, tri = CH[0]
    add(mus, t0, pad(tri, bar + 1.2), 0.16, 0)
    add(mus, t0, pl(root - 12 + 12), 0.35, -0.2)
    for k in range(8):
        tt = t0 + k * beat / 2
        if tt >= DUR - 1.2: break
        if B[6] <= tt < B[7] and k % 2: continue   # trecho das nuvens: mais esparso
        add(mus, tt, pl(tri[ARP[k]]), 0.22 * (0.9 + 0.2 * rng.random()), 0.25 * (1 if k % 2 else -1))
# acorde final resolvendo no Ré (assinatura)
for k, m in enumerate([62, 66, 69, 74]): add(mus, SIGN + 0.05 * k, pl(m), 0.3, -0.3 + 0.2 * k)
lv = np.array([level(t) for t in np.arange(0, DUR, 0.01)])
lv = np.convolve(lv, np.ones(25) / 25, 'same')  # rampas de ~250 ms
lvl = np.interp(np.arange(N) / SR, np.arange(len(lv)) * 0.01, lv)
mus[:, 0] *= lvl; mus[:, 1] *= lvl
fade = np.ones(N); fo = int(1.5 * SR); fade[-fo:] = np.linspace(1, 0, fo) ** 2; fi = int(0.4 * SR); fade[:fi] = np.linspace(0, 1, fi)
mus *= fade[:, None]
mus *= (1 - 0.62 * duck)[:, None]   # ducking ~ -8,5 dB sob a voz

# ---------------- efeitos (discretos) ----------------
sfx = np.zeros((N, 2))
def bell(f=660, d=2.5):
    t = T(d); x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / (d * dd)) for r, a, dd in [(1, 1, 0.5), (2.0, 0.5, 0.3), (2.76, 0.35, 0.2), (5.4, 0.15, 0.08)])
    return x * adsr(len(t), 0.003, 0.2)
def rain(d, k=1.0):
    n = int(d * SR); x = bp(rng.standard_normal(n), 500, 7000) * 0.18
    drops = np.zeros(n); idx = rng.integers(0, n, int(d * 60)); drops[idx] = rng.uniform(0.3, 1, len(idx))
    x += bp(np.convolve(drops, np.exp(-np.arange(200) / 30), 'same'), 1500, 6000) * 0.5
    return x * adsr(n, 1.2, 1.5) * k
def voice_add(f0, d, formants, glide=0.0, vib=0.01, breath=0.15):
    t = T(d); f = f0 * (1 + glide * t / d) * (1 + vib * np.sin(2 * np.pi * (4.5 + rng.random()) * t))
    ph = 2 * np.pi * np.cumsum(f) / SR; x = np.zeros(len(t))
    for h in range(1, 24):
        fh = f0 * h
        if fh > 4000: break
        a = sum(g * np.exp(-((fh - fc) / bw) ** 2) for fc, bw, g in formants) + 0.02
        x += a / h ** 0.3 * np.sin(h * ph)
    x += bp(rng.standard_normal(len(t)), 200, 1200) * breath
    return x
U = [(330, 110, 1.0), (820, 160, 0.45), (2300, 300, 0.05)]  # vogal "u"
def boo(d=1.8, n=34, spread=0.35):
    out = np.zeros((int((d + spread + 0.2) * SR), 2))
    for i in range(n):
        f0 = rng.choice([rng.uniform(95, 150), rng.uniform(180, 260), rng.uniform(260, 330)], p=[0.55, 0.35, 0.10])
        dd = d * rng.uniform(0.65, 1.0); x = voice_add(f0, dd, U, glide=-rng.uniform(0.05, 0.22), vib=0.015)
        x *= adsr(len(x), rng.uniform(0.08, 0.25), rng.uniform(0.3, 0.6)) * rng.uniform(0.5, 1.0)
        add(out, rng.uniform(0, spread), x / n * 4.0, 1.0, rng.uniform(-0.8, 0.8))
    return lp(out[:, 0], 3500)[:, None] * np.array([[1, 0]]) + lp(out[:, 1], 3500)[:, None] * np.array([[0, 1]])
def murmur(d, n=10):
    out = np.zeros(int(d * SR))
    VOW = [[(700, 130, 1), (1200, 150, .5)], [(400, 100, 1), (2000, 200, .3)], [(330, 110, 1), (820, 160, .45)], [(500, 120, 1), (900, 150, .5)]]
    for i in range(n):
        tt = 0
        while tt < d - 0.3:
            sl = rng.uniform(0.12, 0.3); x = voice_add(rng.uniform(100, 240), sl, VOW[rng.integers(4)], glide=rng.uniform(-.1, .1), breath=0.05)
            x *= adsr(len(x), 0.03, 0.06); i0 = int(tt * SR); out[i0:i0 + len(x)] += x[: len(out) - i0]
            tt += sl + (rng.uniform(0.3, 1.2) if rng.random() < 0.25 else 0.02)
    return lp(out, 1800) / n * adsr(len(out), 0.8, 0.8)
def paper(d=0.5):
    n = int(d * SR); x = bp(rng.standard_normal(n), 1200, 7000); am = np.abs(lp(rng.standard_normal(n), 30)); am /= am.max()
    return x * am * adsr(n, 0.02, 0.2) * 0.5
def pencil(d=1.0):
    n = int(d * SR); x = bp(rng.standard_normal(n), 2500, 6500); t = T(d); am = (0.5 + 0.5 * np.sin(2 * np.pi * 7 * t)) ** 3
    return x * am * adsr(n, 0.05, 0.2) * 0.25
def step_(k=1.0):
    t = T(0.12); return (np.sin(2 * np.pi * 90 * t) * np.exp(-t / 0.02) + bp(rng.standard_normal(len(t)), 300, 2000) * np.exp(-t / 0.01) * 0.3) * k
def shimmer():
    out = np.zeros(int(2.5 * SR))
    for k, m in enumerate([86, 90, 93, 98, 102]):
        t = T(1.8); x = np.sin(2 * np.pi * mf(m) * t) * np.exp(-t / 0.5) + 0.3 * np.sin(2 * np.pi * mf(m) * 2.76 * t) * np.exp(-t / 0.15)
        i0 = int(k * 0.09 * SR); out[i0:i0 + len(x)] += x * adsr(len(x), 0.002, 0.3)
    return out * 0.25

# 1) Coluna da Hora: o relógio bate baixinho quando a praça aparece (plano 2)
add(sfx, B[1] + 0.5, bell(523), 0.10, -0.4); add(sfx, B[1] + 1.6, bell(523), 0.08, -0.4)
# 2) vaia distante no gancho, curtinha (é o "spoiler")
vw = word(0, 'vaiou'); add(sfx, vw['t1'] + 0.35, boo(0.9, 16, 0.2), 0.22)
# 3) chuva do plano 3 até as nuvens
add(sfx, B[2] - 0.2, np.stack([rain(B[6] + 1.2 - B[2]), rain(B[6] + 1.2 - B[2])], 1), 0.55)
# 4) papel do recorte (jornais de janeiro de 1942)
add(sfx, B[4] + 0.1, paper(), 0.35, 0.2)
# 5) burburinho na praça
add(sfx, B[5], murmur(B[6] - B[5] + 0.3), 0.35, 0.0)
# 6) o sol vence: brilho
br = word(10, 'brilhou'); add(sfx, br["t0"] - 0.05, shimmer(), 0.35, 0.15)
# 7) A VAIA (o pico): a pausa natural da voz é curta, então a vaia é mais curta e fica sob a frase seguinte (ducking forte)
vv = word(12, 'vaia'); add(sfx_boo := np.zeros((N, 2)), vv['t1'] + 0.0, boo(1.5, 40, 0.25), 0.8)
add(sfx, B[8] + 0.1, murmur(vv['t0'] - B[8] + 0.2, 8), 0.3)
# 8) lápis do repórter
add(sfx, B[9] + 1.7, pencil(1.0), 0.45, 0.3)
# 9) o jornal
add(sfx, B[10] + 0.05, paper(0.6), 0.4, -0.2)
# 10) a multidão vai embora (passos)
qf = F(17)
for k in range(9): add(sfx, qf + 0.1 + k * 0.24, step_(0.6 - k * 0.05), 0.4, -0.5 if k % 2 else 0.5)
# 11) assinatura
add(sfx, SIGN, bell(1046, 2.0), 0.12, 0.0)

# ---------------- soma ----------------
mix = mus * 1.6 + sfx * (1 - 0.5 * duck)[:, None] + sfx_boo * (1 - 0.8 * duck)[:, None]
sfx = sfx + sfx_boo
mix[:, 0] += voice; mix[:, 1] += voice
peak = np.abs(mix).max(); mix *= 0.9 / peak
with wave.open(P + '/build/mix_nel.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
# stems p/ conferência
for name, x in [('voz', np.stack([voice, voice], 1)), ('musica', mus), ('sfx', sfx)]:
    with wave.open(P + f'/build/nel/stem_{name}.wav', 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x * 0.9 / peak, -1, 1) * 32767).astype(np.int16).tobytes())
print('ok', round(peak, 3))
