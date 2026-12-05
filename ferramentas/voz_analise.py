"""Mede a prosódia de uma voz pra comparar com a ElevenLabs (só numpy + ffmpeg).
uso: python3 ferramentas/voz_analise.py <audio> [nº de palavras]   (ou --json pra saída em JSON)
Métricas: ritmo (palavras/s de fala), pausas, F0 (mediana, desvio e faixa p5–p95 em semitons, velocidade de variação),
dinâmica de energia e espectro médio (LTAS) em bandas de 1/3 de oitava."""
import subprocess, sys, json
import numpy as np

SR = 16000
def load(f):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32)

BANDS = [100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000, 6300]

def analisa(f, nwords=None):
    x = load(f); hop, win = 160, 640                      # 10 ms / 40 ms
    n = (len(x) - win) // hop
    fr = np.lib.stride_tricks.as_strided(x, (n, win), (x.strides[0] * hop, x.strides[0])) * np.hanning(win)
    db = 10 * np.log10((fr ** 2).mean(1) + 1e-12)
    thr = np.percentile(db, 95) - 35
    sp = db > thr
    # pausas: trechos sem fala >= 150 ms entre o primeiro e o último trecho de fala
    i0, i1 = np.argmax(sp), len(sp) - np.argmax(sp[::-1])
    pausas, run = [], 0
    for v in sp[i0:i1]:
        if not v: run += 1
        else:
            if run * hop / SR >= 0.15: pausas.append(run * hop / SR)
            run = 0
    fala = (i1 - i0) * hop / SR - sum(pausas)
    # F0 por autocorrelação normalizada nos quadros com fala
    lo, hi = SR // 400, SR // 70
    f0 = np.full(n, np.nan)
    for k in np.where(sp)[0]:
        s = fr[k] - fr[k].mean()
        ac = np.correlate(s, s, 'full')[win - 1:]
        if ac[0] <= 0: continue
        ac = ac / ac[0]; lag = lo + np.argmax(ac[lo:hi])
        if ac[lag] > 0.45: f0[k] = SR / lag
    v = f0[~np.isnan(f0)]
    med = np.median(v); st = 12 * np.log2(v / med)
    st = st[np.abs(st) < 12]                               # tira erros de oitava
    # velocidade do contorno: |Δsemitom| entre quadros vozeados consecutivos
    stc = 12 * np.log2(f0 / med); d = np.abs(np.diff(stc)); d = d[~np.isnan(d) & (d < 3)]
    # LTAS em 1/3 de oitava, relativo à média
    spec = (np.abs(np.fft.rfft(fr[sp], axis=1)) ** 2).mean(0); fq = np.fft.rfftfreq(win, 1 / SR)
    ltas = []
    for b in BANDS:
        m = (fq >= b / 2 ** (1 / 6)) & (fq < b * 2 ** (1 / 6)); ltas.append(10 * np.log10(spec[m].mean() + 1e-12))
    ltas = np.array(ltas); ltas -= ltas.mean()
    r = {'arquivo': f.split('/')[-1], 'dur_fala_s': round(fala, 2),
         'palavras_s': round(nwords / fala, 2) if nwords else None,
         'pausas_n': len(pausas), 'pausa_media_s': round(float(np.mean(pausas)), 2) if pausas else 0,
         'pausa_max_s': round(max(pausas), 2) if pausas else 0,
         'f0_mediana_hz': round(float(med), 1), 'f0_desvio_st': round(float(st.std()), 2),
         'f0_faixa_st': round(float(np.percentile(st, 95) - np.percentile(st, 5)), 2),
         'f0_variacao_st_por_10ms': round(float(d.mean()), 3),
         'energia_desvio_db': round(float(db[sp].std()), 2),
         'ltas_db': [round(float(v), 1) for v in ltas]}
    return r

if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if x != '--json']
    r = analisa(a[0], int(a[1]) if len(a) > 1 else None)
    if '--json' in sys.argv: print(json.dumps(r, ensure_ascii=False))
    else:
        for k, v in r.items():
            if k != 'ltas_db': print(f'{k:24s} {v}')
        print('ltas ' + ' '.join(f'{b}:{v:+.1f}' for b, v in zip(BANDS, r['ltas_db'])))
