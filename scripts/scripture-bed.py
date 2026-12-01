# The background music for Scripture Audio (Reading settings → Background music): a slow, warm pad with no rhythm and
# no melody, so it never competes with the reader. Eight chords in D, 15 s each with 5 s blends, three detuned voices
# per note with soft overtones, kept low (lowpass ~1.3 kHz, clear of the voice's presence range), a long reverb,
# and periodic end to end so it loops without a seam. Mastered 20 dB under the narration (Scripture Audio is −16 LUFS).
# Made locally, free.   python scripts/scripture-bed.py   → public/sounds/scripture-bed.mp3
import subprocess, tempfile, os, re, wave
import numpy as np
from scipy.signal import butter, sosfilt

SR, CHORD, BLEND = 44100, 15.0, 5.0
N = lambda name: {"C": -9, "D": -7, "E": -5, "F": -4, "G": -2, "A": 0, "B": 2}[name[0]] + (1 if "#" in name else 0) + 12 * (int(name[-1]) - 4)
hz = lambda name: 440.0 * 2 ** (N(name) / 12)
CHORDS = [  # warm, unresolved voicings in D; nothing above F#4 so the voice stays clear
  ["D2", "A2", "D3", "E3", "F#3", "A3"],      # D add9
  ["B1", "F#2", "B2", "D3", "E3", "A3"],      # Bm7 add11
  ["G2", "D3", "F#3", "B3"],                  # Gmaj7
  ["A2", "E3", "A3", "B3"],                   # Asus2
  ["D3", "A3", "E4", "F#4"],                  # D add9, higher
  ["E2", "B2", "D3", "F#3", "G3"],            # Em9
  ["G2", "D3", "A3", "B3"],                   # G add9
  ["A2", "D3", "E3", "A3"],                   # Asus4
]
L = int(SR * CHORD * len(CHORDS) * 2)  # the progression twice: 240 s
t = np.arange(L) / SR
rng = np.random.default_rng(7)

def chord_env(i):
    """raised-cosine window for chord i, circular over the whole file, so the last chord blends into the first"""
    tt = (t - i * CHORD) % (L / SR)
    lin = np.clip(np.minimum(tt / BLEND, (CHORD + BLEND - tt) / BLEND), 0, 1)
    return 0.5 - 0.5 * np.cos(np.pi * lin)

def voice(f, side, tt):
    """one note at times tt: three detuned voices, soft overtones (1/n^1.7), a slow swell; periodic in L"""
    out = np.zeros(len(tt))
    for cents in (-4.0, 0.0, 4.5):
        # snap the frequency so a whole number of cycles fits in L (seamless loop)
        fr = f * 2 ** (cents / 1200)
        fr = round(fr * L / SR) * SR / L
        ph = rng.uniform(0, 2 * np.pi)
        for n in range(1, 7):
            if fr * n > 2200: break
            out += np.sin(2 * np.pi * fr * n * tt + ph * n) / n ** 1.7
    lfo_f = round(rng.uniform(0.04, 0.11) * L / SR) * SR / L
    swell = 0.8 + 0.2 * np.sin(2 * np.pi * lfo_f * tt + rng.uniform(0, 2 * np.pi) + side)
    return out * swell

def channel(side):
    x = np.zeros(L)
    for k in range(2 * len(CHORDS)):
        env = chord_env(k)
        idx = np.nonzero(env)[0]
        acc = np.zeros(len(idx))
        for name in CHORDS[k % len(CHORDS)]:
            acc += voice(hz(name), side, t[idx]) * (1.0 if hz(name) < 200 else 0.7)  # a little less in the upper notes
        x[idx] += acc * env[idx]
    return x

def circ_reverb(x, seed, seconds=4.5):
    """circular convolution with a soft exponential-noise tail, so the reverb wraps too"""
    r = np.random.default_rng(seed)
    n = int(SR * seconds)
    ir = r.standard_normal(n) * np.exp(-np.arange(n) / (SR * seconds / 6.5))
    ir = sosfilt(butter(2, 2500, "low", fs=SR, output="sos"), ir)
    ir /= np.sqrt((ir ** 2).sum())
    h = np.zeros(L); h[:n] = ir
    wet = np.real(np.fft.ifft(np.fft.fft(x) * np.fft.fft(h)))
    return 0.55 * x + 0.75 * wet

def tone(x):
    x = sosfilt(butter(2, 55, "high", fs=SR, output="sos"), np.tile(x, 2))[L:]  # warm up the filter on a copy: still periodic
    x = sosfilt(butter(4, 1300, "low", fs=SR, output="sos"), np.tile(x, 2))[L:]
    return x

left, right = tone(circ_reverb(channel(0.0), 11)), tone(circ_reverb(channel(1.3), 23))
st = np.stack([left, right], 1)
st /= np.abs(st).max() * 1.05
tmp = tempfile.mkdtemp()
wav = os.path.join(tmp, "bed.wav")
with wave.open(wav, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype("<i2").tobytes())
meas = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", wav, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
lufs = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", meas)[-1])
TARGET = -36.0  # 20 dB under the −16 LUFS narration
out = "public/sounds/scripture-bed.mp3"
subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", wav, "-af", f"volume={TARGET - lufs:.2f}dB", "-c:a", "libmp3lame", "-b:a", "96k", out], check=True)
print(f"{out}: {L / SR:.0f} s, measured {lufs:.1f} LUFS before, set to {TARGET} LUFS")
