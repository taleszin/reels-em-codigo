"""Design de som 100% sintetizado (numpy). Lê build/cues.json e grava build/mix.wav.
Uso: python3 audio.py <cues.json> <saida.wav>"""
import json, sys, wave
import numpy as np

SR = 48000
rng = np.random.default_rng(7)
cfg = json.load(open(sys.argv[1]))
DUR = cfg['duration'] + 0.6
N = int(DUR * SR)
sfx = np.zeros((N, 2))
mus = np.zeros((N, 2))


def T(d): return np.arange(int(d * SR)) / SR
def env(n, a=0.005, r=None):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4))
    if r is not None: e *= np.exp(-t / r)
    return e
def lp(x, a):  # 1-pole lowpass, a em (0,1): maior = mais grave
    y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x): acc += (1 - a) * (v - acc); y[i] = acc
    return y
def lp_fast(x, cut):  # lowpass via FFT (cut em Hz)
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cut) ** 4); return np.fft.irfft(X, len(x))
def bp_fast(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= (1 / (1 + (lo / np.maximum(f, 1)) ** 4)) * (1 / (1 + (f / hi) ** 4)); return np.fft.irfft(X, len(x))
def add(buf, t0, x, gain=1.0, pan=0.0):
    i = int(t0 * SR)
    if i < 0: x = x[-i:]; i = 0
    j = min(len(buf), i + len(x)); x = x[: j - i]
    l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4)
    buf[i:j, 0] += x * gain * l * 1.414; buf[i:j, 1] += x * gain * r * 1.414
def sweep(f0, f1, d, shape='exp'):
    t = T(d); f = f0 * (f1 / f0) ** (t / d) if shape == 'exp' else f0 + (f1 - f0) * t / d
    return np.sin(2 * np.pi * np.cumsum(f) / SR)

# ---------- instrumentos de efeito ----------
def whoosh(k=1.0):
    d = 0.42 * (0.7 + 0.3 * k); n = int(d * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n)
    e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2.2
    # bandpass que sobe e desce (filtro variável aproximado por mistura de 2 bandas)
    lo = bp_fast(x, 250, 1400); hi = bp_fast(x, 1400, 6000)
    m = np.sin(np.pi * t / d)
    return (lo * (1 - m * 0.6) + hi * m * 0.8) * e * 0.9
def pop(k=1.0):
    d = 0.09; t = T(d); f = 900 * k * np.exp(-t * 40) + 260 * k
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.001, 0.025) * 0.9
def ting(k=1.0):
    t = T(0.7); x = sum(a * np.sin(2 * np.pi * 2093 * k * m * t) for a, m in [(1, 1), (0.4, 2.76), (0.2, 5.4)])
    return x * env(len(t), 0.001, 0.16) * 0.35
def drip():
    t = T(0.12); f = 700 * np.exp(t * 18); f = np.minimum(f, 2600)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.002, 0.03) * 0.6
def sting():
    # acorde dissonante de "metais" (saw filtrada) + prato reverso curto
    t = T(1.1); x = np.zeros(len(t))
    for f in [233.1, 277.2, 329.6, 415.3, 466.2]:
        ph = (f * t) % 1; x += (2 * ph - 1) * (1 + 0.004 * np.sin(2 * np.pi * 5 * t))
    x = lp_fast(x, 2400) * env(len(t), 0.01, 0.45) * 0.28
    hit = lp_fast(rng.standard_normal(len(t)), 5000) * env(len(t), 0.001, 0.12) * 0.3
    return x + hit
def sting2():
    # "trombone" de susto: glissando descendente
    t = T(0.9); f = 520 * np.exp(-t * 1.2); ph = np.cumsum(f) / SR
    x = sum((2 * ((ph * m) % 1) - 1) / m for m in [1, 2, 3])
    x = lp_fast(x, 2000) * env(len(t), 0.01, 0.4) * (1 + 0.3 * np.sin(2 * np.pi * 7 * t)) * 0.3
    return x
def blip():
    t = T(0.25); return np.sin(2 * np.pi * 1320 * t) * env(len(t), 0.002, 0.06) * 0.25
def boing(k=1.0):
    t = T(0.5); f = 180 * k * (1 + 0.6 * np.exp(-t * 6) * np.sin(2 * np.pi * 14 * t)) + 140 * k * t
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.003, 0.18) * 0.55
def bulb():
    t = T(0.9); x = np.zeros(len(t))
    for i, f in enumerate([1046.5, 1318.5, 1568, 2093]):
        tt = np.clip(t - i * 0.05, 0, None); x += np.sin(2 * np.pi * f * tt) * (tt > 0) * np.exp(-tt / 0.25)
    return x * 0.18
def rattle(d, k=1.0):
    n = int(d * SR); t = np.arange(n) / SR; x = np.zeros(n)
    times = np.cumsum(rng.uniform(0.02, 0.06, 200)); times = times[times < d]
    for tt in times:
        i = int(tt * SR); m = min(n - i, 600)
        x[i:i + m] += rng.standard_normal(m) * np.exp(-np.arange(m) / 90) * (0.3 + 0.7 * tt / d)
    return bp_fast(x, 1500, 7000) * 0.35 * k
def popburst():
    d = 0.9; n = int(d * SR); x = np.zeros(n)
    times = np.sort(rng.uniform(0, 0.6, 34) ** 1.6)
    for tt in times:
        p = pop(rng.uniform(0.7, 1.6)); i = int(tt * SR); m = min(n - i, len(p)); x[i:i + m] += p[:m] * rng.uniform(0.4, 0.9)
    return x * 0.7
def thud(k=1.0):
    t = T(0.6); f = 95 * np.exp(-t * 6) + 38
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.002, 0.16)
    x += lp_fast(rng.standard_normal(len(t)), 600) * env(len(t), 0.001, 0.05) * 0.6
    return x * 0.9 * k
def boom():
    t = T(1.2); f = 70 * np.exp(-t * 3) + 32
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.002, 0.35)
    x += lp_fast(rng.standard_normal(len(t)), 2200) * env(len(t), 0.001, 0.22) * 0.9
    return np.tanh(x * 1.6) * 0.9
def splat():
    t = T(0.35); x = bp_fast(rng.standard_normal(len(t)), 300, 2500) * env(len(t), 0.001, 0.06)
    x += np.sin(2 * np.pi * np.cumsum(400 * np.exp(-t * 20) + 80) / SR) * env(len(t), 0.001, 0.05)
    return x * 0.5
def grr(k=1.0):
    t = T(0.55); f = 110 + 10 * np.sin(2 * np.pi * 9 * t); ph = np.cumsum(f) / SR
    x = (2 * (ph % 1) - 1) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 28 * t)))
    return lp_fast(x, 900) * env(len(t), 0.03, 0.25) * 0.3 * k
def slide():
    t = T(0.5); x = bp_fast(rng.standard_normal(len(t)), 900, 5000) * np.sin(np.pi * t / 0.5) ** 2
    return x * 0.35
def stamp():
    return thud(1.0) * 0.8 + np.pad(pop(0.5), (0, 0))[:int(0.6 * SR)].sum() * 0 + np.concatenate([lp_fast(rng.standard_normal(int(0.08 * SR)), 3000) * env(int(0.08 * SR), 0.0005, 0.015), np.zeros(int(0.52 * SR))]) * 0.8
def rise(d):
    t = T(d); x = sweep(120, 600, d) * 0.2 + bp_fast(rng.standard_normal(len(t)), 400, 3000) * (t / d) ** 2 * 0.2
    return x * np.minimum(1, t / 0.1)
def zip_():
    t = T(0.45); f = 300 + 1500 * t / 0.45; ph = np.cumsum(f) / SR
    x = np.sign(np.sin(2 * np.pi * ph)) * 0.1 + bp_fast(rng.standard_normal(len(t)), 2000, 8000) * 0.15
    return x * np.sin(np.pi * t / 0.45)
def crack():
    t = T(0.3); x = rng.standard_normal(len(t)) * env(len(t), 0.0005, 0.03)
    for d in [0.03, 0.07, 0.11]:
        i = int(d * SR); m = int(0.02 * SR); x[i:i + m] += rng.standard_normal(m) * np.exp(-np.arange(m) / 200)
    return bp_fast(x, 1200, 9000) * 0.5
def flutter():
    t = T(1.2); x = bp_fast(rng.standard_normal(len(t)), 1500, 7000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 16 * t))) * np.exp(-t * 1.5)
    return x * 0.25
def hum(d, k=1.0):
    t = T(d); x = np.sin(2 * np.pi * 60 * t) + 0.5 * np.sin(2 * np.pi * 120 * t) + 0.25 * np.sign(np.sin(2 * np.pi * 180 * t)) * 0.3
    x *= (1 + 0.15 * np.sin(2 * np.pi * 3 * t))
    e = np.minimum(1, t / 0.08) * np.minimum(1, (d - t) / 0.08)
    return lp_fast(x, 700) * e * 0.12 * k
def mwhum(d):
    t = T(d); x = np.sin(2 * np.pi * 110 * t) * 0.6 + np.sin(2 * np.pi * 220 * t) * 0.3 + bp_fast(rng.standard_normal(len(t)), 200, 900) * 0.15
    return x * np.minimum(1, t / 0.1) * np.minimum(1, (d - t) / 0.02) * 0.12
def beep(k=0.4):
    t = T(0.09); return np.sign(np.sin(2 * np.pi * 1800 * t)) * env(len(t), 0.002) * np.minimum(1, (0.09 - t) / 0.01) * 0.12 * k / 0.4
def ding():
    # "bell" de micro-ondas: parciais inarmônicos + leve batimento
    t = T(2.2); x = np.zeros(len(t))
    for a, f, dc in [(1, 1975.5, 0.9), (0.5, 1981.0, 0.9), (0.35, 4210, 0.35), (0.2, 5380, 0.2), (0.25, 987.7, 1.2)]:
        x += a * np.sin(2 * np.pi * f * t) * np.exp(-t / dc)
    return x * env(len(t), 0.001) * 0.32
def cap():
    t = T(0.05); return np.sin(2 * np.pi * np.cumsum(1400 * np.exp(-t * 60) + 500) / SR) * env(len(t), 0.0008, 0.012) * 0.18

def chug(d, k=1.0):
    # motor a gasolina "puf-puf": pulsos graves com ruído
    n = int(d * SR); t = np.arange(n) / SR; x = np.zeros(n)
    rate = 7.5
    for j in range(int(d * rate)):
        i = int(j / rate * SR); m = min(n - i, int(0.11 * SR)); tt = np.arange(m) / SR
        x[i:i + m] += (np.sin(2 * np.pi * (70 + 30 * (j % 2)) * tt) * 0.8 + rng.standard_normal(m) * 0.35) * np.exp(-tt / 0.03)
    x = lp_fast(x, 900) * np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.08)
    return x * 0.5 * k
def neigh(k=1.0):
    t = T(1.0); f = 520 * (1 + 0.25 * np.sin(2 * np.pi * 11 * t) * np.exp(-t * 1.5)) * np.exp(-t * 0.7)
    ph = np.cumsum(f) / SR
    x = sum(np.sin(2 * np.pi * ph * m) / m for m in [1, 2, 3, 4])
    x = bp_fast(x * (1 + 0.5 * np.sign(np.sin(2 * np.pi * 30 * t))), 300, 3500)
    return x * env(len(t), 0.02, 0.35) * 0.35 * k
def cough():
    out = np.zeros(int(0.7 * SR))
    for j, d in enumerate([0, 0.22, 0.42]):
        n = int(0.14 * SR); tt = np.arange(n) / SR
        b = bp_fast(rng.standard_normal(n), 300, 2200) * np.exp(-tt / 0.04) * (1 - 0.2 * j)
        i = int(d * SR); out[i:i + n] += b
    return out * 0.7
def suck():
    t = T(0.9); f = 300 + 900 * (t / 0.9)
    x = bp_fast(rng.standard_normal(len(t)), 500, 4000) * np.sin(np.pi * t / 0.9) ** 0.7 * 0.5
    x += np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.08 * np.sin(np.pi * t / 0.9)
    return x
def thwack():
    t = T(0.25); x = lp_fast(rng.standard_normal(len(t)), 1800) * env(len(t), 0.0005, 0.03)
    x += np.sin(2 * np.pi * np.cumsum(180 * np.exp(-t * 30) + 60) / SR) * env(len(t), 0.001, 0.05)
    return x * 0.8
def choir():
    # acorde de "órgão/coro" para a abadia
    t = T(2.2); x = np.zeros(len(t))
    for m in [48, 55, 60, 64, 67]:
        f = 440 * 2 ** ((m - 69) / 12)
        for h, a in [(1, 1), (2, 0.5), (3, 0.3), (4, 0.15)]: x += a * np.sin(2 * np.pi * f * h * t + 0.3 * np.sin(2 * np.pi * 5 * t))
    return x * np.minimum(1, t / 0.25) * np.exp(-np.maximum(0, t - 1.4) / 0.4) * 0.05
def robot():
    out = np.zeros(int(0.6 * SR))
    for j, f in enumerate([880, 1320, 1100]):
        n = int(0.08 * SR); tt = np.arange(n) / SR; i = int(j * 0.12 * SR)
        out[i:i + n] += np.sign(np.sin(2 * np.pi * f * tt)) * env(n, 0.002) * np.minimum(1, (0.08 - tt) / 0.01) * 0.12
    return out
def vac(d, k=1.0):
    t = T(d); x = bp_fast(rng.standard_normal(len(t)), 600, 6000) * 0.3 + np.sin(2 * np.pi * 240 * t) * 0.1
    return x * np.minimum(1, t / 0.15) * np.minimum(1, (d - t) / 0.1) * 0.5 * k
def slap():
    t = T(0.2); return bp_fast(rng.standard_normal(len(t)), 800, 6000) * env(len(t), 0.0005, 0.02) * 0.9
def hammer():
    t = T(0.25); x = np.sin(2 * np.pi * 900 * t) * np.exp(-t / 0.03) * 0.4 + lp_fast(rng.standard_normal(len(t)), 4000) * env(len(t), 0.0005, 0.01)
    return x * 0.7

def ufo(d, k=1.0):
    t = T(d); f = 620 * k * (1 + 0.25 * np.sin(2 * np.pi * 0.7 * t)) * (1 + 0.035 * np.sin(2 * np.pi * 6.5 * t))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.25 * np.sin(2 * np.pi * np.cumsum(f * 2.01) / SR)
    e = np.minimum(1, t / 0.15) * np.minimum(1, (d - t) / 0.25)
    return x * e * 0.22
def paper():
    t = T(0.35); x = bp_fast(rng.standard_normal(len(t)), 1500, 7000)
    m = np.abs(np.sin(2 * np.pi * 9 * t)) ** 3
    return x * m * env(len(t), 0.01, 0.15) * 0.5
def click():
    t = T(0.08); return (bp_fast(rng.standard_normal(len(t)), 2000, 9000) * env(len(t), 0.0003, 0.006) + np.sin(2 * np.pi * 1800 * t) * env(len(t), 0.0005, 0.01) * 0.5) * 0.9
def cricket():
    out = np.zeros(int(1.2 * SR))
    for c in range(3):
        for p in range(4):
            t0 = c * 0.38 + p * 0.045; t = T(0.03)
            x = np.sin(2 * np.pi * 4300 * t) * np.sin(np.pi * t / 0.03)
            i = int(t0 * SR); out[i:i + len(x)] += x
    return out * 0.16
def honk():
    t = T(0.5); ph = np.cumsum(np.full(len(t), 330.0)) / SR
    x = sum((2 * ((ph * m) % 1) - 1) / m for m in [1, 2, 3, 4])
    return lp_fast(x, 1800) * env(len(t), 0.01, 0.2) * 0.3

for c in cfg['cues']:
    ty, t0, k = c['type'], c['t'], c.get('k', 1.0)
    pan = float(np.clip(rng.normal(0, 0.25), -0.5, 0.5))
    if ty == 'whoosh': add(sfx, t0 - 0.2 * k + 0.12, whoosh(k), 0.55 * k, pan)
    elif ty == 'hum': add(sfx, t0, hum(c['t1'] - t0, k), 1)
    elif ty == 'drip': add(sfx, t0, drip(), 0.7, 0.2)
    elif ty == 'sting': add(sfx, t0, sting(), 1.0)
    elif ty == 'sting2': add(sfx, t0, sting2(), 1.0)
    elif ty == 'pop': add(sfx, t0, pop(k), 0.6, pan)
    elif ty == 'ting': add(sfx, t0, ting(), 0.8, 0.3)
    elif ty == 'blip': add(sfx, t0, blip(), 0.7, -0.4)
    elif ty == 'boing': add(sfx, t0, boing(k), 0.8)
    elif ty == 'bulb': add(sfx, t0, bulb(), 1.0)
    elif ty == 'rattle': add(sfx, t0, rattle(c['t1'] - t0, k), 1)
    elif ty == 'popburst': add(sfx, t0, popburst(), 1)
    elif ty == 'thud': add(sfx, t0, thud(k), 1)
    elif ty == 'boom': add(sfx, t0, boom(), 1.1)
    elif ty == 'splat': add(sfx, t0, splat(), 1)
    elif ty == 'grr': add(sfx, t0, grr(k), 1, 0.3)
    elif ty == 'slide': add(sfx, t0, slide(), 1)
    elif ty == 'stamp': add(sfx, t0, stamp(), 1.1)
    elif ty == 'rise': add(sfx, t0, rise(c['t1'] - t0), 1)
    elif ty == 'zip': add(sfx, t0, zip_(), 0.8)
    elif ty == 'crack': add(sfx, t0, crack(), 1)
    elif ty == 'flutter': add(sfx, t0, flutter(), 1, 0.2)
    elif ty == 'mwhum': add(sfx, t0, mwhum(c['t1'] - t0), 1)
    elif ty == 'beep': add(sfx, t0, beep(k), 1)
    elif ty == 'ding': add(sfx, t0, ding(), 1.25)
    elif ty == 'cap': add(sfx, t0, cap(), 0.5)
    elif ty == 'chug': add(sfx, t0, chug(c['t1'] - t0, k), 1)
    elif ty == 'neigh': add(sfx, t0, neigh(k), 1, 0.3)
    elif ty == 'cough': add(sfx, t0, cough(), 1)
    elif ty == 'suck': add(sfx, t0, suck(), 1)
    elif ty == 'thwack': add(sfx, t0, thwack(), k, pan)
    elif ty == 'choir': add(sfx, t0, choir(), 1)
    elif ty == 'robot': add(sfx, t0, robot(), 1)
    elif ty == 'vac': add(sfx, t0, vac(c['t1'] - t0, k), 1)
    elif ty == 'slap': add(sfx, t0, slap(), 1)
    elif ty == 'hammer': add(sfx, t0, hammer(), k, pan)
    elif ty == 'ufo': add(sfx, t0, ufo(c['t1'] - t0, k), 0.5, pan)
    elif ty == 'paper': add(sfx, t0, paper(), k)
    elif ty == 'click': add(sfx, t0, click(), k)
    elif ty == 'cricket': add(sfx, t0, cricket(), 1, 0.3)
    elif ty == 'honk': add(sfx, t0, honk(), k)
    elif ty == 'outro': pass

# ---------- cama musical: baião sintetizado (zabumba + triângulo + sanfona) ----------
def note(m): return 440 * 2 ** ((m - 69) / 12)
MP = cfg.get('music', {})
BPM = MP.get('bpm', 116); beat = 60 / BPM
TR = MP.get('transpose', 0)
end_music = cfg['duration'] - MP.get('endBefore', 0.9)
def zab_low():
    t = T(0.35); f = 62 + 70 * np.exp(-t * 30)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.002, 0.12) + lp_fast(rng.standard_normal(len(t)), 900) * env(len(t), 0.001, 0.015) * 0.4) * 0.9
def bacalhau():
    t = T(0.08); return bp_fast(rng.standard_normal(len(t)), 1800, 6000) * env(len(t), 0.0005, 0.012) * 0.5
def tri(open_):
    d = 0.45 if open_ else 0.06; t = T(d)
    x = sum(a * np.sin(2 * np.pi * f * t) for a, f in [(1, 4120), (0.7, 5630), (0.5, 7110), (0.35, 8980)])
    return x * env(len(t), 0.0005, 0.16 if open_ else 0.012) * 0.18
def reed(f, d):
    t = T(d); x = np.zeros(len(t))
    for det in (0.996, 1.004):
        ph = (f * det * t) % 1; x += 2 * ph - 1
    x = lp_fast(x, 2600) * (1 + 0.06 * np.sin(2 * np.pi * 5.5 * t))
    e = np.minimum(1, t / 0.03) * np.minimum(1, np.maximum(0, (d - t)) / 0.06)
    return x * e * 0.25
def bassp(f, d=0.4):
    t = T(d); return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * env(len(t), 0.004, 0.18) * 0.5
ZL, BC, TC, TO = zab_low(), bacalhau(), tri(False), tri(True)
prog = [55, 53, 48, 50]  # G F C D (raízes)
mel = [[74, 72, 71, 67, 71, 72, 74, None], [72, 69, 65, 69, 72, 74, 72, None], [72, 71, 67, 64, 67, 69, 71, None], [69, 66, 69, 72, 74, 72, 69, None]]
RC = {}
def R(m, d):
    if (m, d) not in RC: RC[(m, d)] = reed(note(m + TR), d)
    return RC[(m, d)]
gaps = MP.get('gaps', [])
leadOn = MP.get('lead', [])  # janelas [t0,t1] onde a sanfona toca
def in_win(tt, ws): return any(a <= tt < b for a, b in ws)
t = 0.0; bar = 0
while t < end_music:
    root = prog[bar % 4] + TR
    for bt in range(4):
        tb = t + bt * beat
        if tb >= end_music: break
        # zabumba: baião (1, 1.75 de cada par de tempos), bacalhau no contratempo
        if bt % 2 == 0:
            add(mus, tb, ZL, 0.75); add(mus, tb + 0.75 * beat, ZL, 0.55)
            add(mus, tb, bassp(note(root - 12)), 0.5); add(mus, tb + 0.75 * beat, bassp(note(root - 12 + 7)), 0.35)
        add(mus, tb + 0.5 * beat, BC, 0.6, 0.2)
        # triângulo em semicolcheias: fechado, fechado, aberto, fechado
        for s16 in range(4):
            add(mus, tb + s16 * beat / 4, TO if s16 == 2 else TC, 0.55 if s16 == 0 else 0.4, -0.35)
    if in_win(t, leadOn):
        for i, m in enumerate(mel[bar % 4]):
            tt = t + i * beat / 2
            if m is not None and tt < end_music: add(mus, tt, R(m, beat / 2 * 0.92), 0.5, 0.1)
    t += 4 * beat; bar += 1
for m in [43, 55, 59, 62, 67]: add(mus, end_music + 0.3, reed(note(m + TR), 1.4), 0.35)
add(mus, end_music + 0.3, ZL, 0.9); add(mus, end_music + 0.3, TO, 0.8)
# buracos de silêncio na música (antes do clímax)
for a, b in gaps:
    i, j = int(a * SR), int(b * SR); f = int(0.06 * SR)
    mus[i:j] *= 0
    mus[max(0, i - f):i] *= np.linspace(1, 0, i - max(0, i - f))[:, None]
    jj = min(N, j + f); mus[j:jj] *= np.linspace(0, 1, jj - j)[:, None]

# ducking leve da música sob os impactos
duck = np.ones(N)
for c in cfg['cues']:
    if c['type'] in ('boom', 'sting', 'stamp', 'thud', 'popburst', 'ding', 'sting2', 'neigh', 'choir', 'boom'):
        i = int(c['t'] * SR); m = int(0.7 * SR); j = min(N, i + m)
        duck[i:j] = np.minimum(duck[i:j], 0.45 + 0.55 * np.linspace(0, 1, j - i) ** 2)
mix = sfx + mus * 0.72 * duck[:, None]
mix /= max(1e-9, np.abs(mix).max()) / 0.9
pcm = (mix * 32767).astype(np.int16)
w = wave.open(sys.argv[2], 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes()); w.close()
print('ok', DUR)
