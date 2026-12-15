"""Depth for the persona reels: turns a still photo into a moving 3D shot (14 December 2026).

Pratik wanted the reels livelier than a still photo sliding about. This estimates how far away
each part of the photo is with MiDaS small (github.com/isl-org/MiDaS, MIT licence, run on the
CPU with onnxruntime), and then moves a virtual camera through the photo: the woman and the
foreground move more than the background, so the picture gains real depth, like the
"3D Ken Burns" effect. On top come drifting light flecks and a slow sweep of warm light.

The model file is kept out of the repo. It is downloaded once to studio/personas/.cache/:
    https://github.com/isl-org/MiDaS/releases/download/v2_1/model-small.onnx  (67 MB)
Depth maps are cached next to it, one per photo, so a re-render is fast.
"""
import hashlib
import os
import urllib.request

import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, ".cache")
MODEL_URL = "https://github.com/isl-org/MiDaS/releases/download/v2_1/model-small.onnx"
_SESSION = None


def _session():
    global _SESSION
    if _SESSION is None:
        import onnxruntime as ort
        os.makedirs(CACHE, exist_ok=True)
        path = os.path.join(CACHE, "midas-small.onnx")
        if not os.path.exists(path):
            urllib.request.urlretrieve(MODEL_URL, path)
        _SESSION = ort.InferenceSession(path, providers=["CPUExecutionProvider"])
    return _SESSION


def depth_of(rgb):
    """rgb: HxWx3 uint8. Returns HxW float32, 0 = far, 1 = near, smoothed."""
    key = hashlib.sha1(rgb[::8, ::8].tobytes() + str(rgb.shape).encode()).hexdigest()[:16]
    os.makedirs(CACHE, exist_ok=True)
    cached = os.path.join(CACHE, f"depth-{key}.npy")
    if os.path.exists(cached):
        return np.load(cached)
    x = cv2.resize(rgb, (256, 256), interpolation=cv2.INTER_AREA).astype(np.float32) / 255.0
    x = (x - np.array([0.485, 0.456, 0.406], np.float32)) / np.array([0.229, 0.224, 0.225], np.float32)
    s = _session()
    out = s.run(None, {s.get_inputs()[0].name: x.transpose(2, 0, 1)[None]})[0][0]
    d = cv2.resize(out, (rgb.shape[1], rgb.shape[0]), interpolation=cv2.INTER_CUBIC)
    lo, hi = np.percentile(d, 2), np.percentile(d, 98)
    d = np.clip((d - lo) / max(1e-6, hi - lo), 0, 1).astype(np.float32)
    # Soft edges, so the warp never tears the outline of the woman.
    d = cv2.GaussianBlur(d, (0, 0), sigmaX=max(3, rgb.shape[1] / 160))
    np.save(cached, d)
    return d


class Parallax:
    """A still photo seen by a moving camera. src is the photo cover-cropped to a little more
    than the frame; frame(p) gives the view at progress p (0..1) as an HxWx3 uint8 array."""

    def __init__(self, src_rgb, out_w, out_h, move, strength=1.0):
        self.src = src_rgb
        self.d = depth_of(src_rgb)
        self.w, self.h = out_w, out_h
        self.move = move  # (zoom from, zoom to, drift x, drift y) as in render_reels.MOVES
        self.k = strength
        sh, sw = src_rgb.shape[:2]
        self.gx, self.gy = np.meshgrid(np.arange(out_w, dtype=np.float32), np.arange(out_h, dtype=np.float32))
        self.sx, self.sy = sw / out_w, sh / out_h
        dsmall = cv2.resize(self.d, (out_w, out_h), interpolation=cv2.INTER_LINEAR)
        self.dn = dsmall - 0.5

    def frame(self, p, punch=0.0):
        z0, z1, dx, dy = self.move
        e = 3 * p * p - 2 * p * p * p
        zoom = (z0 + (z1 - z0) * e) * (1 + punch)
        # The camera travels sideways and forwards; near things shift and grow more than far ones.
        tx = (dx * 2 + 0.025) * (e - 0.5) * self.w * self.k
        ty = (dy * 2 - 0.012) * (e - 0.5) * self.h * self.k
        dolly = (z1 - z0) * 0.9 * self.k
        cx, cy = self.w / 2, self.h / 2
        near = 1 + dolly * (e - 0.5) * self.dn * 2
        mx = (cx + (self.gx - cx) / (zoom * near) - tx * self.dn) * self.sx
        my = (cy + (self.gy - cy) / (zoom * near) - ty * self.dn) * self.sy
        sh, sw = self.src.shape[:2]
        mx = mx + (sw - self.w * self.sx) / 2
        my = my + (sh - self.h * self.sy) / 2
        return cv2.remap(self.src, mx, my, interpolation=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)


class Atmosphere:
    """Light flecks drifting up through the frame and a slow sweep of warm light, so even the
    quiet parts of a reel feel alive. Deterministic per seed, so a re-render looks the same."""

    def __init__(self, w, h, seed, count=26):
        rng = np.random.default_rng(seed)
        self.w, self.h = w, h
        self.p = [(rng.uniform(0, w), rng.uniform(0, h), rng.uniform(3, 11), rng.uniform(18, 60),
                   rng.uniform(-14, 14), rng.uniform(0, 6.28), rng.uniform(0.25, 0.6)) for _ in range(count)]

    def apply(self, rgb, t):
        h, w = self.h, self.w
        glow = np.zeros((h // 4, w // 4), np.float32)
        for x0, y0, r, vy, vx, ph, a in self.p:
            x = (x0 + vx * t + 12 * np.sin(t * 0.9 + ph)) % w
            y = (y0 - vy * t) % h
            tw = a * (0.6 + 0.4 * np.sin(t * 2.1 + ph))
            cv2.circle(glow, (int(x / 4), int(y / 4)), max(1, int(r / 4)), tw, -1, lineType=cv2.LINE_AA)
        glow = cv2.GaussianBlur(glow, (0, 0), 2.2)
        # A soft warm band of light that drifts across once every few seconds.
        band_x = ((t * 0.22) % 1.6 - 0.3) * w / 4
        xs = np.arange(w // 4, dtype=np.float32)
        ys = np.arange(h // 4, dtype=np.float32)[:, None]
        band = np.exp(-(((xs[None, :] - band_x) + (ys - h / 8) * 0.35) ** 2) / (2 * (w / 4 * 0.12) ** 2)) * 0.16
        light = cv2.resize(glow + band, (w, h), interpolation=cv2.INTER_LINEAR)[..., None]
        warm = np.array([255, 226, 170], np.float32)
        out = rgb.astype(np.float32) + light * warm
        return np.clip(out, 0, 255).astype(np.uint8)
