"""Checagem de pisca (guia de fotossensibilidade, ~WCAG 2.3.1): decodifica em 90x160 cinza, divide em blocos
de 15x16 px (~1/60 da tela cada, área de ~0,5% a 2% conta como "elemento grande" se somar vários vizinhos),
e conta, por bloco, quantas inversões claro->escuro->claro com variação > 10% de luminância acontecem em
qualquer janela de 1 s. Também mede a variação de brilho médio da tela inteira quadro a quadro.
uso: python3 ferramentas/flicker.py video.mp4"""
import subprocess, sys, numpy as np
W, H = 90, 160
raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-threads', '2', '-i', sys.argv[1], '-vf', f'scale={W}:{H}:flags=area,format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
v = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(float) / 255
n = len(v); BX, BY = 15, 16
blk = v.reshape(n, H // BY, BY, W // BX, BX).mean(axis=(2, 4))          # n x 10 x 6
# luminância relativa aproximada (gamma 2.2)
L = blk ** 2.2
worst, where = 0, None
for j in range(L.shape[1]):
    for i in range(L.shape[2]):
        s = L[:, j, i]; d = np.diff(s); ext = []   # extremos com amplitude > 0.1
        last = s[0]; dirn = 0
        for k in range(1, n):
            if dirn >= 0 and s[k] < last - 0.1 and s[k] < s[k - 1]: ext.append(k); dirn = -1; last = s[k]
            elif dirn <= 0 and s[k] > last + 0.1 and s[k] > s[k - 1]: ext.append(k); dirn = 1; last = s[k]
            elif (dirn == 1 and s[k] > last) or (dirn == -1 and s[k] < last): last = s[k]
        ext = np.array(ext)
        for k in range(len(ext)):
            c = np.sum((ext >= ext[k]) & (ext < ext[k] + 30)) / 2   # pares de transição = "flashes" em 1 s
            if c > worst: worst, where = c, (j, i, ext[k] / 30)
m = (v ** 2.2).mean(axis=(1, 2)); dm = np.abs(np.diff(m))
print(f'quadros={n}  pior bloco: {worst:.1f} flashes/s (>10% lum) em bloco {where}')
print(f'brilho médio da tela: min {m.min():.3f} max {m.max():.3f}  maior salto entre quadros {dm.max():.4f} em t={dm.argmax()/30:.2f}s')
