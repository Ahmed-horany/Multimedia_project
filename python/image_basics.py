# ============================================================================
# Feature 1 — Image Basics & Transforms
# Ported from session04_digital_images.py (read, inspect, gray, threshold,
# resize, rotate).
# ============================================================================
import cv2
import numpy as np
from lab_core import src, pack

ROTATIONS = {
    0: None,
    90: cv2.ROTATE_90_CLOCKWISE,
    180: cv2.ROTATE_180,
    270: cv2.ROTATE_90_COUNTERCLOCKWISE,
}


def info():
    img = src()
    # An image is a 3D NumPy array: (Height, Width, Channels)
    return {"shape": list(img.shape), "p00": img[0][0].tolist(), "dtype": str(img.dtype)}


def pixel(x, y):
    img = src()
    h, w = img.shape[:2]
    x = int(min(max(x, 0), w - 1))
    y = int(min(max(y, 0), h - 1))
    b, g, r = img[y][x]          # NumPy indexing is [row][col] = [y][x]
    return {"x": x, "y": y, "bgr": [int(b), int(g), int(r)]}


def channels(r_on=True, g_on=True, b_on=True):
    out = src().copy()
    if not b_on:
        out[:, :, 0] = 0
    if not g_on:
        out[:, :, 1] = 0
    if not r_on:
        out[:, :, 2] = 0
    return pack(out)


def grayscale():
    gray = cv2.cvtColor(src(), cv2.COLOR_BGR2GRAY)
    res = pack(gray)
    res["shape"] = list(gray.shape)          # (H, W)
    res["mean"] = float(gray.mean())
    return res


def threshold(T=127):
    gray = cv2.cvtColor(src(), cv2.COLOR_BGR2GRAY)
    _, binary = cv2.threshold(gray, int(T), 255, cv2.THRESH_BINARY)
    total = binary.size
    white = int(np.count_nonzero(binary))
    res = pack(binary)
    res.update({"T": int(T), "white": white, "black": total - white, "total": total,
                "shape": list(binary.shape)})
    return res


def resize(w=300, h=300):
    # cv2.resize takes (Width, Height)
    resized = cv2.resize(src(), (int(w), int(h)))
    res = pack(resized)
    res["shape"] = list(resized.shape)
    return res


def rotate(deg=90):
    img = src()
    code = ROTATIONS[int(deg) % 360]
    rotated = img.copy() if code is None else cv2.rotate(img, code)
    res = pack(rotated)
    res["shape"] = list(rotated.shape)
    return res
