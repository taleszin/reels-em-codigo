"""Mix do #3 (Rua do Avião): voz na frente, trilha sóbria (piano esparso + pad em Ré menor), poucos efeitos.
Tudo sintetizado em numpy. Uso: VOZ=<arquivo> python3 tools/mix.py  -> build/mix.wav
VOZ padrão = narracao.wav (Piper provisória); a final será narracao-11labs.mp3."""
import json, wave, subprocess, os
import numpy as np

P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
VOZ = os.environ.get('VOZ', P + '/narracao.wav')
_sc = json.loads(subprocess.run(['node', '-e', "const s=require('./src/scene.js');console.log(JSON.stringify({B:s.B,DUR:s.DUR}))"], cwd=P, capture_output=True, text=True).stdout)
DUR = _sc['DUR']; B = _sc['B']; N = int(DUR * SR)
rng = np.random.default_rng(7)
FR = json.load(open(P + '/src/frases.json'))['frases']
WORDS = json.load(open(P + '/src/words.json'))
F = lambda i: FR[i]['t0']
FE = lambda i: FR[i]['t1']
def word(fi, prefix):
    for w in WORDS:
        if w['f'] == fi and w['w'].lower().startswith(prefix.lower()): return w
    raise KeyError(prefix)
SIGN = B[15] + 0.2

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
    if x.ndim == 1:
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        buf[i:i + len(x), 0] += x * g * l * 1.414; buf[i:i + len(x), 1] += x * g * r * 1.414
    else: buf[i:i + len(x)] += x * g

# ---------------- voz ----------------
raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', VOZ, '-af', 'highpass=f=60,aresample=48000', '-ac', '1', '-f', 'f32le', '-'], capture_output=True).stdout
v = np.frombuffer(raw, np.float32).astype(float)
voice = np.zeros(N); voice[:min(N, len(v))] = v[:N]
voice *= 0.25 / np.sqrt(np.mean(voice[np.abs(voice) > 0.01] ** 2))
hop = 480; fr = np.sqrt(np.convolve(voice ** 2, np.ones(hop) / hop, 'same'))[::hop]
act = (fr > 0.02).astype(float); env = np.zeros_like(act); s = 0
for i, a in enumerate(act):
    s = s + (a - s) * (0.6 if a > s else 0.03); env[i] = s
duck = np.interp(np.arange(N), np.arange(len(env)) * hop, env)

# ---------------- trilha: piano esparso + pad, 60 bpm, Ré menor ----------------
def mf(m): return 440 * 2 ** ((m - 69) / 12)
def piano(m, d=3.0, vel=1.0):
    t = T(d); f = mf(m); x = np.zeros(len(t))
    for h, a, dec in [(1, 1, 1.4), (2, 0.45, 0.8), (3, 0.2, 0.5), (4, 0.1, 0.3), (5, 0.05, 0.2)]:
        x += a * np.sin(2 * np.pi * f * h * t * (1 + 0.0004 * h * h)) * np.exp(-t / dec)
    x += bp(rng.standard_normal(len(t)), 2000, 6000) * np.exp(-t / 0.01) * 0.05
    return lp(x, 3500) * adsr(len(t), 0.004, 0.6) * vel
def pad(ms, d):
    t = T(d); x = sum(np.sin(2 * np.pi * mf(m) * t * (1 + 0.002 * k)) + 0.25 * np.sin(4 * np.pi * mf(m) * t) for k, m in enumerate(ms))
    return lp(x, 900) * adsr(len(t), 1.5, 1.5) / len(ms)
mus = np.zeros((N, 2)); bar = 4.0
CH = [(38, [62, 65, 69]), (34, [58, 62, 65]), (41, [60, 65, 69]), (33, [61, 64, 69])]   # Dm Bb F A
MEL = [[69, None, 67, 65], [65, None, 62, None], [65, 67, 69, None], [64, None, 61, None]]
t_cala = F(5) - 0.25              # "Eram dez e vinte": a música cala
t_volta = B[7] + 0.6              # depois do escuro: só pad grave
t_piano = B[12]                   # "A avenida tá lá até hoje": o piano volta
nb = int(DUR / bar) + 1
for bi in range(nb):
    t0 = bi * bar; root, tri = CH[bi % 4]
    if t0 > DUR - 4: root, tri = CH[0]
    add(mus, t0, pad(tri, bar + 1.5), 0.20, 0)
    piano_on = t0 < t_cala - 0.5 or t0 >= t_piano - 0.1
    if piano_on:
        add(mus, t0, piano(root, 4.0, 0.5), 0.5, -0.2)
        for k, m in enumerate(MEL[bi % 4]):
            if m is not None and t0 + k < DUR - 1.5: add(mus, t0 + k, piano(m, 3.0, 0.8 if k == 0 else 0.6), 0.32, 0.25)
# acorde final
for k, m in enumerate([50, 62, 65, 69]): add(mus, SIGN + 0.08 * k, piano(m, 4.0, 0.7), 0.35, -0.3 + 0.2 * k)
SECT = [(0, 0.9), (t_cala, 0.0), (t_volta, 0.45), (t_piano, 0.85), (DUR, 0.85)]
def level(t):
    for (a, la), (b, lb) in zip(SECT, SECT[1:]):
        if a <= t < b: return la
    return 0.85
lv = np.array([level(t) for t in np.arange(0, DUR, 0.01)])
lv = np.convolve(lv, np.ones(40) / 40, 'same')
lvl = np.interp(np.arange(N) / SR, np.arange(len(lv)) * 0.01, lv)
mus *= lvl[:, None]
fade = np.ones(N); fo = int(1.5 * SR); fade[-fo:] = np.linspace(1, 0, fo) ** 2; fi = int(0.3 * SR); fade[:fi] = np.linspace(0, 1, fi)
mus *= fade[:, None]
mus *= (1 - 0.62 * duck)[:, None]

# ---------------- efeitos ----------------
sfx = np.zeros((N, 2))
def jet(d=4.0, f0=700, f1=380):
    """passagem de jato: ruído filtrado com varredura (Doppler) e envelope que cresce e some"""
    n = int(d * SR); x = rng.standard_normal(n); out = np.zeros(n); blk = 4800
    for i in range(0, n, blk):
        u = i / n; fc = f0 + (f1 - f0) * u
        out[i:i + blk] = bp(x[max(0, i - 2400): i + blk + 2400], fc * 0.4, fc * 2.2)[min(i, 2400): min(i, 2400) + len(out[i:i + blk])]
    roar = lp(rng.standard_normal(n), 180) * 2.0
    e = np.exp(-((np.arange(n) / n - 0.45) / 0.22) ** 2)
    return (out * 0.6 + roar) * e
def thud(f=55, d=0.6, k=1.0):
    t = T(d); return (np.sin(2 * np.pi * f * t * (1 - 0.3 * t)) * np.exp(-t / 0.18) + lp(rng.standard_normal(len(t)), 300) * np.exp(-t / 0.05) * 0.6) * k
def paper(d=0.45):
    n = int(d * SR); x = bp(rng.standard_normal(n), 1200, 7000); am = np.abs(lp(rng.standard_normal(n), 30)); am /= am.max()
    return x * am * adsr(n, 0.02, 0.2) * 0.5
def marker(d=0.8):
    n = int(d * SR); x = bp(rng.standard_normal(n), 2500, 6000); t = T(d); am = (0.5 + 0.5 * np.sin(2 * np.pi * 5 * t)) ** 2
    return x * am * adsr(n, 0.04, 0.15) * 0.22
def tick():
    t = T(0.05); return bp(rng.standard_normal(len(t)), 2000, 7000) * np.exp(-t / 0.006) * 0.6
def murmur(d):
    n = int(d * SR); x = bp(rng.standard_normal(n), 200, 1400); am = np.abs(lp(rng.standard_normal(n), 3)); am /= am.max()
    return x * (0.4 + 0.6 * am) * adsr(n, 0.8, 0.8) * 0.25
def bell(f=660, d=2.5):
    t = T(d); x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / (d * dd)) for r, a, dd in [(1, 1, 0.5), (2.0, 0.5, 0.3), (2.76, 0.35, 0.2)])
    return x * adsr(len(t), 0.003, 0.2)

# capas batendo (plano 2)
for t0 in (0.05, 0.38, 0.71): add(sfx, B[1] + t0, thud(70, 0.5, 0.8), 0.5); add(sfx, B[1] + t0, paper(0.3), 0.35)
# burburinho da festa (planos 3–5)
add(sfx, B[2], np.stack([murmur(B[5] - B[2]), murmur(B[5] - B[2])], 1), 0.6)
# jatos passando (plano 5) e ao longe (plano 7)
add(sfx, B[4] - 0.3, np.stack([jet(4.5), jet(4.5)], 1), 0.30)
add(sfx, B[6] - 0.2, np.stack([jet(3.2, 600, 420), jet(3.2, 600, 420)], 1), 0.18)
# vivas do povo nos loopings
add(sfx, B[4] + 1.0, np.stack([murmur(3.0) * 1.8, murmur(3.0) * 1.8], 1), 0.5)
# relógio (plano 6)
for k in range(int((B[6] - B[5]) / 1.0) + 1): add(sfx, B[5] + 0.2 + k, tick(), 0.5, 0.2)
# a queda
def boom(d=2.6):
    t = T(d); n = len(t)
    low = np.sin(2 * np.pi * 38 * t * (1 - 0.25 * t / d)) * np.exp(-t / 0.5)
    body = lp(rng.standard_normal(n), 420) * np.exp(-t / 0.7) * 1.4
    crack = bp(rng.standard_normal(n), 800, 5000) * np.exp(-t / 0.08) * 0.8
    return (low + body + crack) * adsr(n, 0.004, 0.8)
def crackle(d):
    n = int(d * SR); x = np.zeros(n)
    for _ in range(int(d * 22)):
        i = rng.integers(0, n - 2400); L2 = rng.integers(200, 1600); x[i:i + L2] += bp(rng.standard_normal(L2 + 4800), 1500, 7000)[2400:2400 + L2] * np.exp(-np.arange(L2) / (L2 / 4)) * rng.uniform(0.3, 1)
    return x * 0.5 + lp(rng.standard_normal(n), 250) * 0.6
def sputter(d):
    t = T(d); am = (np.sin(2 * np.pi * 7 * t) > 0.2).astype(float); am = np.convolve(am, np.ones(400) / 400, 'same')
    return jet(d, 650, 600) * am
td = word(7, 'caiu')['t0']; tg = word(7, 'Gomes')['t0']; ti = tg + 0.12
# v3: só o mergulho subindo e um baque grave abafado, distante; sem estrondo nem fogo
dv = ti - td + 0.1
add(sfx, td - 0.1, jet(dv, 700, 1100) * np.linspace(0.6, 1, int(dv * SR)), 0.20)
add(sfx, ti + 0.3, lp(thud(42, 1.6, 1.0), 200), 0.5)
# páginas: papel ao entrar, caneta no marcador
for i in (7, 8, 9, 10, 13): add(sfx, B[i] + 0.05, paper(0.4), 0.22, -0.1)
# carimbo "SUSPENSA"
add(sfx, word(14, 'suspensa')['t0'] + 0.1, thud(90, 0.3, 0.9), 0.55)
# CTA: balão da pergunta e card de comentário
add(sfx, word(17, 'pergunta')['t0'], bell(1320, 0.5), 0.06, 0.2)
add(sfx, word(17, 'comentários')['t0'] - 0.25, bell(990, 0.8), 0.08, 0.2)
# marcador na tabuleta (gancho e eco)
add(sfx, word(0, 'Rua')['t0'] + 0.3, marker(0.7), 0.4, 0.2)
add(sfx, SIGN, bell(880, 2.0), 0.10, 0.0)

mix = mus * 1.5 + sfx * (1 - 0.45 * duck)[:, None]
mix[:, 0] += voice; mix[:, 1] += voice
peak = np.abs(mix).max(); mix *= 0.9 / peak
with wave.open(P + '/build/mix.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
print('ok', round(peak, 3), 'dur', DUR)
