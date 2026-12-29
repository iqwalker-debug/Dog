"""The painted grain of the swimming hole: python3 tools/rock.py -> public/bake/rock.webp (512 px, repeats).
r = soft brush lumps, g = torn threads (foam, weed), b = slow patches (lichen; its middle line is where cracks run). No cells anywhere."""
import numpy as np
from PIL import Image
N = 512; rng = np.random.default_rng(7); fx, fy = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N); f = np.hypot(fx, fy); f[0, 0] = 1

def noise(lo, hi, slope, turn=0.0, long=1.0):
    """Repeating noise with waves lo..hi per tile; long > 1 stretches it along the angle turn."""
    u, v = fx * np.cos(turn) + fy * np.sin(turn), -fx * np.sin(turn) + fy * np.cos(turn); q = np.hypot(u * long, v)
    a = np.fft.fft2(rng.standard_normal((N, N))) * np.exp(-((lo / np.maximum(q, 1e-3)) ** 4) - (q / hi) ** 4) * np.maximum(q, 1) ** -slope
    n = np.fft.ifft2(a).real; return (n - n.mean()) / n.std()

def bent(n, k):
    """The same picture pulled about by slow noise, so that strokes curve."""
    y, x = np.mgrid[0:N, 0:N].astype(float); x += noise(2, 5, 1) * k; y += noise(2, 5, 1) * k; i, j = np.floor(x).astype(int), np.floor(y).astype(int); u, v = x - i, y - j
    g = lambda a, b: n[b % N, a % N]
    return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v

strokes = bent(np.tanh(noise(8, 60, 0.7, 0.5, 1.9) * 1.6), 7)
lumps = 0.70 * noise(3, 14, 1) + 0.42 * strokes + 0.16 * noise(40, 160, 0.4)
threads = bent(np.exp(-np.abs(noise(6, 26, 0.8, -0.3, 2.0)) * 3.2), 10); threads = 0.9 * threads + 0.30 * noise(3, 9, 0.8)
patches = bent(noise(2, 6, 1.2) + 0.06 * noise(16, 50, 0.6), 12)
fit = lambda a, m, s: np.clip(m + (a - a.mean()) / a.std() * s, 0, 1)
out = np.stack([fit(lumps, 0.45, 0.15), fit(threads, 0.42, 0.23), fit(patches, 0.5, 0.17)], -1)
Image.fromarray((out * 255).astype('uint8')).save('public/bake/rock.webp', quality=90, method=6, use_sharp_yuv=True)
