# ============================================================================
# Feature 2 — Histogram Analyzer
# Ported from session05_histogram.py (plt.hist, manual np.zeros counting,
# cv2.calcHist gray/color, masking + student tasks 1–3).
# ============================================================================
import time
import cv2
import numpy as np
from lab_core import src, pack


def _gray():
    # Equivalent of cv2.imread(image_path, 0)
    return cv2.cvtColor(src(), cv2.COLOR_BGR2GRAY)


def gray_image():
    g = _gray()
    res = pack(g)
    flat = g.ravel()
    res.update({"shape": list(g.shape), "flat_shape": list(flat.shape)})
    return res


def gray_hist(bins=256):
    gray = _gray()
    hist = cv2.calcHist([gray], [0], None, [int(bins)], [0, 256])
    return {
        "hist": hist.ravel().tolist(),
        "shape": list(hist.shape),                         # (bins, 1)
        "sum": float(hist.sum()),                          # Task 2
        "total": int(gray.shape[0] * gray.shape[1]),       # H * W
        "zero": float(hist.ravel()[0]),                       # pixels in first bin
    }


def color_hist():
    img = src()
    out = {}
    for i, col in enumerate(("b", "g", "r")):
        h = cv2.calcHist([img], [i], None, [256], [0, 256])
        out[col] = h.ravel().tolist()
    return out


def masked_hist(y0, y1, x0, x1, bins=256):
    gray = _gray()
    mask = np.zeros(gray.shape, np.uint8)      # all black
    mask[int(y0):int(y1), int(x0):int(x1)] = 255   # white region
    hist_masked = cv2.calcHist([gray], [0], mask, [int(bins)], [0, 256])
    hist_full = cv2.calcHist([gray], [0], None, [int(bins)], [0, 256])
    return {
        "hist": hist_masked.ravel().tolist(),
        "full": hist_full.ravel().tolist(),
        "pixels": float(hist_masked.sum()),
        "mask_pixels": int(np.count_nonzero(mask)),
        "total": int(gray.size),
    }


def manual_count():
    """3. MANUAL COUNTING WITH NP.ZEROS — the literal nested loop from the script."""
    gray = _gray()
    t0 = time.perf_counter()
    hist_manual = np.zeros(256, dtype=int)   # 256 empty buckets
    for row in gray:                         # every row of the image
        for pixel in row:                    # every pixel in that row
            hist_manual[pixel] += 1          # add 1 to its bucket
    t_loop = (time.perf_counter() - t0) * 1000
    t0 = time.perf_counter()
    hist = cv2.calcHist([gray], [0], None, [256], [0, 256])
    t_cv = (time.perf_counter() - t0) * 1000
    return {
        "hist": hist_manual.tolist(),
        "equal": bool(np.array_equal(hist_manual, hist.ravel().astype(int))),
        "ms_loop": t_loop, "ms_calc": t_cv, "pixels": int(gray.size),
    }


def student_tasks():
    gray = _gray()
    # Task 1: 16-bin histogram
    hist16 = cv2.calcHist([gray], [0], None, [16], [0, 256])
    # Task 2: Verify total count equals total pixels (H * W)
    hist_all = cv2.calcHist([gray], [0], None, [256], [0, 256])
    # Task 3: Histogram of top half with a mask
    mask_top = np.zeros(gray.shape, np.uint8)
    mask_top[:gray.shape[0] // 2, :] = 255
    top_hist = cv2.calcHist([gray], [0], mask_top, [256], [0, 256])
    hw = gray.shape[0] * gray.shape[1]
    return {
        "stdout": [
            f"Task 1 - 16-bin hist shape: {hist16.shape}",
            f"Task 2 - hist.sum() vs H*W: {hist_all.sum()} {hw}",
            f"Task 3 - Top half pixels: {top_hist.sum()}",
        ],
        "t1": int(hist16.size) == 16,
        "t2": float(hist_all.sum()) == float(hw),
        "t3": float(top_hist.sum()) == float((gray.shape[0] // 2) * gray.shape[1]),
    }
