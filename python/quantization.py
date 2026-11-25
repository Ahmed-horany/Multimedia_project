# ============================================================================
# Feature 4 — Bit-Depth Quantizer
# Ported from session07_image_quantization.py (np.linspace bin edges,
# np.digitize, map back to edge values + 1D student lab task).
# ============================================================================
import cv2
import numpy as np
from lab_core import src, pack_rgb


def _rgb():
    # Convert BGR (OpenCV default) to RGB (Matplotlib default)
    return cv2.cvtColor(src(), cv2.COLOR_BGR2RGB)


def _quantize(image, bits):
    bins = np.linspace(0, image.max(), 2 ** bits)
    digit = np.digitize(image, bins)
    # Script: np.vectorize(bins.tolist().__getitem__)(digit - 1).astype(int)
    # NumPy fancy indexing `bins[digit - 1]` returns the identical values and is
    # much faster on a full image inside WebAssembly. (The literal np.vectorize
    # form is used verbatim in lab_task() below.)
    return bins[digit - 1].astype(int), bins


def _stats(q, bits, h, w):
    packed = (q[..., 0] << 16) | (q[..., 1] << 8) | q[..., 2]
    unique_colors = int(np.unique(packed).size)
    original_bits = h * w * 3 * 8
    q_bits = h * w * 3 * bits
    return {
        "bits": bits, "levels": 2 ** bits, "unique_colors": unique_colors,
        "size_bits": q_bits, "size_bytes": q_bits / 8,
        "orig_bytes": original_bits / 8,
        "reduction": 100.0 * (1 - q_bits / original_bits),
    }


def quantize(bits=4):
    image = _rgb()
    bits = int(bits)
    q, bins = _quantize(image, bits)
    h, w = image.shape[:2]
    res = pack_rgb(q)
    res.update(_stats(q, bits, h, w))
    res["bins"] = bins.tolist()
    res["max"] = int(image.max())
    return res


def grid(bit_list=(8, 5, 4, 3, 2, 1)):
    if hasattr(bit_list, "to_py"):
        bit_list = bit_list.to_py()
    image = _rgb()
    h, w = image.shape[:2]
    tiles = []
    for bits in bit_list:
        q, _ = _quantize(image, int(bits))
        t = pack_rgb(q)
        t.update(_stats(q, int(bits), h, w))
        tiles.append(t)
    return tiles


def lab_task(values=(0, 50, 100, 150, 200, 255), bits=2):
    """4. STUDENT LAB TASK — literal script code on a 1-row NumPy array."""
    if hasattr(values, "to_py"):
        values = values.to_py()
    test_image = np.array([list(values)])
    bins_task = np.linspace(0, test_image.max(), 2 ** int(bits))
    digit = np.digitize(test_image, bins_task)
    task = (np.vectorize(bins_task.tolist().__getitem__)(digit - 1).astype(int))
    return {
        "input": test_image.tolist(), "bins": bins_task.tolist(),
        "digitize": digit.tolist(), "result": task.tolist(),
        "stdout": [f"Input array:\n {test_image}", f"{bits}-bit result:\n {task}"],
    }
