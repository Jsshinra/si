"""Musica y efectos de 'El precio del mañana' en estilo Fabula (lo-fi con piano), hechos 100% con codigo.
Uso: python3 scripts/precio_musica.py <salida.wav> [voz.mp3]
Lee los tiempos de src/precio-tiempos.json. Whoosh en cada corte de escena y golpe en cada zoom."""
import json, subprocess, sys, wave
import numpy as np

T = json.load(open("src/precio-tiempos.json"))
SR = 48000
DUR = float(T["dur"])
N = int(SR * DUR)
rng = np.random.default_rng(11)
mus = np.zeros((N, 2))
sfx = np.zeros((N, 2))

def add(buf, at, sig, gain=1.0, pan=0.0):
    i = int(at * SR)
    if i >= N or i < 0:
        return
    st = np.stack([sig * (1 - max(pan, 0)), sig * (1 + min(pan, 0))], 1)
    j = min(N, i + len(st))
    buf[i:j] += st[: j - i] * gain

def tt(d):
    return np.arange(int(SR * d)) / SR

def hz(m):
    return 440 * 2 ** ((m - 69) / 12)

def band(sig, lo, hi):
    sp = np.fft.rfft(sig)
    f = np.fft.rfftfreq(len(sig), 1 / SR)
    sp[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(sp, len(sig))

def noise(d, lo, hi):
    o = band(rng.standard_normal(int(SR * d)), lo, hi)
    return o / (np.abs(o).max() + 1e-9)

def cuerda(m, d, vib=1.0):
    """cello sintetico: sierra filtrada con vibrato y arco lento"""
    t = tt(d)
    f = hz(m) * (1 + 0.004 * vib * np.sin(2 * np.pi * 5.2 * t))
    ph = np.cumsum(f) / SR
    saw = 2 * (ph % 1) - 1
    o = band(saw, 30, hz(m) * 5)
    e = np.minimum(t / 1.4, 1) * np.minimum((d - t) / 1.2, 1)
    return o * e * 0.35

def piano(m, d=3.0, v=1.0):
    t = tt(d)
    f = hz(m)
    o = sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (1.2 + k * 0.9)) / k ** 1.3 for k in range(1, 7))
    return o * np.minimum(t / 0.003, 1) * 0.35 * v

def metal(d=1.6, f0=180):
    t = tt(d)
    o = sum(np.sin(2 * np.pi * f0 * r * t) * np.exp(-t * (2 + r)) for r in (1, 2.76, 5.4, 8.93))
    o += noise(d, 300, 4000) * np.exp(-t * 30) * 0.8
    return np.tanh(o * 1.2) * 0.6

def rumble(d):
    t = tt(d)
    return noise(d, 25, 160) * np.sin(np.pi * t / d) ** 0.7

def lapiz(d):
    t = tt(d)
    trazos = (np.sin(2 * np.pi * 7 * t + np.sin(2 * np.pi * 1.3 * t) * 3) > -0.2).astype(float)
    return noise(d, 2500, 9000) * trazos * 0.18 * np.minimum((d - t) * 10, 1)

def papel(d=0.35):
    t = tt(d)
    return noise(d, 800, 8000) * np.exp(-t * 9) * 0.6

def rasgado(d=0.6):
    t = tt(d)
    return noise(d, 1200, 7000) * (np.abs(np.sin(2 * np.pi * 34 * t)) ** 2) * np.exp(-t * 3)

def tecla():
    t = tt(0.09)
    return noise(0.09, 1500, 7000) * np.exp(-t * 80) + np.sin(2 * np.pi * 180 * t) * np.exp(-t * 60) * 0.5

def sello():
    t = tt(0.4)
    return np.tanh((np.sin(2 * np.pi * np.cumsum(60 + 90 * np.exp(-t * 30)) / SR) * np.exp(-t * 12) + noise(0.4, 200, 2000) * np.exp(-t * 40) * 0.5) * 2)

def latido():
    t = tt(0.45)
    th = lambda f: np.sin(2 * np.pi * f * t) * np.exp(-t * 20)
    o = th(52)
    k = int(0.16 * SR)
    o[k:] += th(46)[: len(t) - k] * 0.7
    return o

def calor(d):
    t = tt(d)
    f = 200 + 300 * t / d
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.2 + noise(d, 3000, 9000) * 0.25) * np.sin(np.pi * t / d)

def lvl(points):
    xs, ys = zip(*points)
    return np.interp(np.arange(N) / SR, xs, ys)

def whoosh(d=0.45):
    t = tt(d)
    return noise(d, 500, 6000) * np.sin(np.pi * t / d) ** 2 * 0.7

def golpe():
    t = tt(0.35)
    return np.sin(2 * np.pi * np.cumsum(55 + 120 * np.exp(-t * 35)) / SR) * np.exp(-t * 14)

def hat():
    t = tt(0.05)
    return noise(0.05, 6000, 12000) * np.exp(-t * 90) * 0.4

def bombo():
    t = tt(0.25)
    return np.sin(2 * np.pi * np.cumsum(48 + 70 * np.exp(-t * 30)) / SR) * np.exp(-t * 16)

def caja():
    t = tt(0.2)
    return noise(0.2, 900, 5000) * np.exp(-t * 22) * 0.5

def tic(alto=True):
    t = tt(0.06)
    return (np.sin(2 * np.pi * (2400 if alto else 1800) * t) * 0.6 + noise(0.06, 2000, 8000) * 0.4) * np.exp(-t * 90)

def bip(m=88, d=0.12):
    t = tt(d)
    return np.sign(np.sin(2 * np.pi * hz(m) * t)) * 0.25 * np.minimum((d - t) * 40, 1)

def caja_registradora():
    t = tt(0.6)
    return (np.sin(2 * np.pi * 2093 * t) + np.sin(2 * np.pi * 2637 * t)) * np.exp(-t * 7) * 0.3 + noise(0.6, 2000, 7000) * np.exp(-t * 40) * 0.3

# ---------- musica: lo-fi melancolico, Am7 - Fmaj7 - Cmaj7 - G, 75 bpm ----------
BEAT = 0.8
ACORDES = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 65]]
t0, k = 0.0, 0
while t0 < DUR:
    notas = ACORDES[k % 4]
    for j, n in enumerate(notas):
        add(mus, t0 + j * 0.03, piano(n, 3.4, 0.55), 0.8, pan=-0.2 + j * 0.13)
    add(mus, t0, piano(notas[0] - 12, 3.4, 0.6), 0.9)
    for b in range(4):
        tb = t0 + b * BEAT
        if T["reglas"] <= tb < T["titulo"] and not (T["cero"] <= tb < T["r3"]):
            add(mus, tb, bombo() if b % 2 == 0 else caja(), 0.5)
            add(mus, tb + BEAT / 2, hat(), 0.6)
            add(mus, tb, hat(), 0.4)
        if b in (1, 3) and t0 >= T["r1"]:
            add(mus, tb + 0.4, piano(notas[(b + k) % 4] + 12, 1.6, 0.5), 0.6, pan=0.3)
    t0 += 4 * BEAT
    k += 1
crackle = np.zeros(N)
idx = rng.integers(0, N, size=int(DUR * 25))
crackle[idx] = rng.uniform(-0.4, 0.4, size=len(idx))
mus += np.stack([crackle, np.roll(crackle, 97)], 1) * 0.25
mus *= lvl([(0, 0.6), (T["reglas"], 0.75), (T["cero"] - 0.2, 0.75), (T["cero"], 0.1), (T["r3"], 0.8), (T["pocos"], 0.9), (T["leccion"], 0.7), (T["titulo"], 1.0), (DUR - 2, 1.0), (DUR, 0.0)])[:, None]

# ---------- efectos ----------
CORTES = [1.9, T["reloj"], T["reloj"] + 1.7, T["reglas"], T["r1"], T["r1"] + 2.3, T["para"], T["r2"], T["cero"] - 0.8, T["cero"] + 1.3,
          T["r3"], T["cafe"], T["colectivo"], T["divide"], T["ricos"], T["ricos"] + 3.0, T["pobres"], T["pobres"] + 3.0, T["suben"],
          T["pocos"], T["pocos"] + 2.8, T["pocos"] + 4.4, T["leccion"], T["noVes"], T["titulo"], T["pregunta"]]
GOLPES = [2.7, T["unAnio"], T["cero"] + 0.3, T["paga"], T["colectivo"] + 1.3, T["para"] + 1.2, T["suben"] + 3.2, T["leccion"] + 3.0, T["noVes"] + 2.0]
for c in CORTES:
    add(sfx, c - 0.2, whoosh(), 0.45, pan=rng.uniform(-0.3, 0.3))
for g in GOLPES:
    add(sfx, g, golpe(), 0.7)
s, j = 0.0, 0
while s < T["reglas"]:
    add(sfx, s, tic(j % 2 == 0), 0.45, pan=0.25)
    s += 0.5
    j += 1
add(sfx, 0.7, bip(91, 0.2), 0.5)
for k2 in range(3):
    add(sfx, T["reglas"] + 0.4 + k2 * 0.25, bip(76 + k2 * 5, 0.12), 0.5)
for s2 in np.arange(T["r1"] + 0.2, T["r1"] + 2.1, 0.19):
    add(sfx, s2, bip(60 + (s2 - T["r1"]) * 10, 0.06), 0.25)
for s2 in np.arange(T["para"], T["para"] + 2.8, 0.7):
    add(sfx, s2, bip(84, 0.08), 0.35)
add(sfx, T["unAnio"], bip(96, 0.3), 0.5)
for s2 in np.arange(T["cero"] - 0.8, T["cero"], 0.05):
    add(sfx, s2, bip(100, 0.03), 0.18)
add(sfx, T["cero"], bip(52, 1.4), 0.6)
add(sfx, T["cero"] + 0.45, golpe(), 1.0)
add(sfx, T["paga"] + 0.3, caja_registradora(), 0.8)
add(sfx, T["cafe"] + 1.0, caja_registradora(), 0.7)
add(sfx, T["colectivo"] + 1.4, bip(58, 0.5), 0.5)
for k2 in range(3):
    add(sfx, T["suben"] + 0.6 + (k2 + 1) * 0.8, golpe(), 0.6)
    add(sfx, T["suben"] + 0.6 + (k2 + 1) * 0.8, bip(70 + k2 * 4, 0.15), 0.4)
add(sfx, T["pocos"] + 1.4, golpe(), 0.6)
for k2 in range(3):
    add(sfx, T["leccion"] + 0.6 + k2 * 0.6, bip(84, 0.1), 0.4)
add(sfx, T["titulo"], golpe(), 0.9)
for k2 in range(2):
    add(sfx, T["pregunta"] + 1.2 + k2 * 0.25, bip(79 + k2 * 5, 0.15), 0.5)

# ---------- reverb y mezcla ----------
base = mus * 0.85 + sfx
ir_t = tt(2.2)
ir = rng.standard_normal(len(ir_t)) * np.exp(-ir_t * 2.6)
nfft = 1 << (N + len(ir) - 2).bit_length()
IR = np.fft.rfft(ir, nfft)
wet = np.stack([np.fft.irfft(np.fft.rfft(base[:, c], nfft) * IR, nfft)[:N] for c in (0, 1)], 1)
bed = base / np.abs(base).max() + wet / np.abs(wet).max() * 0.28
bed = np.tanh(bed * 1.2)
bed /= np.abs(bed).max()

if len(sys.argv) > 2:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[2], "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    voz = np.frombuffer(raw, dtype=np.float32).astype(np.float64)[:N]
    voz = np.pad(voz, (0, N - len(voz)))
    voz = voz / np.abs(voz).max() * 0.92
    win = int(0.05 * SR)
    act = (np.convolve(np.abs(voz), np.ones(win) / win, mode="same") > 0.02).astype(float)
    sw = int(0.3 * SR)
    duck = 1 - 0.6 * np.convolve(act, np.ones(sw) / sw, mode="same").clip(0, 1)
    mix = voz[:, None] + bed * 0.5 * duck[:, None]
else:
    mix = bed
mix /= np.abs(mix).max() / 0.92
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print("ok", sys.argv[1])
