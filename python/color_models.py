# ============================================================================
# Feature 3 — CMY & CMYK Color Converter
# Ported from session06_color_models.py (subtractive CMY, CMYK with K channel
# and 1e-10 epsilon guard, ink separations, reconstruction, rgb_to_cmyk task).
# ============================================================================
import cv2
import numpy as np
from lab_core import src, pack, pack_rgb


def cmy():
    bgr_image = src()
    # Normalize pixel values from [0, 255] to float [0.0, 1.0]
    bgr_normalized = bgr_image / 255.0
    B, G, R = cv2.split(bgr_normalized)
    # Subtractive formula: Cyan absorbs Red, Magenta absorbs Green, Yellow absorbs Blue
    C = 1.0 - R
    M = 1.0 - G
    Y = 1.0 - B
    cmy_image = cv2.merge([C, M, Y])
    cmy_uint8 = np.round(cmy_image * 255.0).astype(np.uint8)
    # Matplotlib reads the 3 channels as RGB -> displays the CMY negative
    res = pack_rgb(cmy_uint8)
    res["means"] = [float(C.mean()), float(M.mean()), float(Y.mean())]
    res["shape"] = list(cmy_image.shape)
    return res


def _cmyk_planes():
    rgb_image = cv2.cvtColor(src(), cv2.COLOR_BGR2RGB)
    rgb_normalized = rgb_image / 255.0
    r, g, b = cv2.split(rgb_normalized)
    # K = 1 - max(R, G, B)
    k = 1.0 - np.maximum(np.maximum(r, g), b)
    # C = (1 - R - K) / (1 - K), guarded against division by zero for pure black
    eps = 1e-10
    c = (1.0 - r - k) / (1.0 - k + eps)
    m = (1.0 - g - k) / (1.0 - k + eps)
    y = (1.0 - b - k) / (1.0 - k + eps)
    cmyk_image = cv2.merge([c, m, y, k])
    return rgb_image, cmyk_image, (c, m, y, k)


def cmyk():
    rgb_image, cmyk_image, (c, m, y, k) = _cmyk_planes()
    plates = {}
    for name, ch in (("c", c), ("m", m), ("y", y), ("k", k)):
        # cmap='gray_r' -> darker pixels = more ink
        disp = np.round((1.0 - np.clip(ch, 0, 1)) * 255.0).astype(np.uint8)
        p = pack(disp)
        p["mean"] = float(ch.mean())
        plates[name] = p
    # Reconstructed RGB = 255 * (1 - C) * (1 - K)
    reconstructed_rgb = 255.0 * (1.0 - cmyk_image[..., :3]) * (1.0 - cmyk_image[..., 3:])
    reconstructed_rgb = np.round(reconstructed_rgb).astype(np.uint8)
    err = np.abs(reconstructed_rgb.astype(int) - rgb_image.astype(int))
    return {
        "plates": plates,
        "reconstructed": pack_rgb(reconstructed_rgb),
        "max_err": int(err.max()),
        "mean_err": float(err.mean()),
        "shape": list(cmyk_image.shape),     # (H, W, 4)
    }


def rgb_to_cmyk(r, g, b):
    # Normalize inputs to 0.0 - 1.0
    rn, gn, bn = r / 255.0, g / 255.0, b / 255.0
    # Calculate K (Black)
    k_val = 1.0 - max(rn, gn, bn)
    # Denominator with epsilon guard for black pixels (k_val = 1.0)
    denominator = 1.0 - k_val + 1e-10
    c_val = (1.0 - rn - k_val) / denominator
    m_val = (1.0 - gn - k_val) / denominator
    y_val = (1.0 - bn - k_val) / denominator
    return c_val, m_val, y_val, k_val


def pixel_cmyk(x, y):
    img = src()
    h, w = img.shape[:2]
    x = int(min(max(x, 0), w - 1)); y = int(min(max(y, 0), h - 1))
    b, g, r = (int(v) for v in img[y][x])
    return {"x": x, "y": y, "rgb": [r, g, b], "cmyk": list(rgb_to_cmyk(r, g, b))}


TEST_COLORS = [
    ("Pure White", (255, 255, 255)),
    ("Pure Black", (0, 0, 0)),
    ("Pure Red",   (255, 0, 0)),
    ("Pure Green", (0, 255, 0)),
    ("Pure Blue",  (0, 0, 255)),
    ("Yellow",     (255, 255, 0)),
]


def benchmarks():
    rows, stdout = [], ["=" * 50, "Single-Pixel RGB to CMYK Verification:", "=" * 50]
    for name, (cr, cg, cb) in TEST_COLORS:
        c_out, m_out, y_out, k_out = rgb_to_cmyk(cr, cg, cb)
        rows.append({"name": name, "rgb": [cr, cg, cb], "cmyk": [c_out, m_out, y_out, k_out]})
        stdout.append(f"{name:12} RGB({cr:3}, {cg:3}, {cb:3}) -> "
                      f"CMYK({c_out:.2f}, {m_out:.2f}, {y_out:.2f}, {k_out:.2f})")
    stdout.append("=" * 50)
    return {"rows": rows, "stdout": stdout}
