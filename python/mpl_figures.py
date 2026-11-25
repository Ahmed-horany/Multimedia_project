# ============================================================================
# Matplotlib renders — reproduce the exact plt figures from the 4 scripts,
# rendered to PNG inside the browser (Agg backend) with a dark lab theme.
# ============================================================================
import io
import base64
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import cv2
from lab_core import src

_THEME = {
    "figure.facecolor": "#0b1120", "axes.facecolor": "#0f172a",
    "axes.edgecolor": "#334155", "axes.labelcolor": "#cbd5e1",
    "text.color": "#e2e8f0", "xtick.color": "#94a3b8", "ytick.color": "#94a3b8",
    "axes.titleweight": "bold", "font.size": 10, "grid.color": "#1e293b",
}


def _png(fig):
    buf = io.BytesIO()
    fig.savefig(buf, format="png", dpi=110, bbox_inches="tight")
    plt.close(fig)
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def fig_basics(T=127):
    """session04 §6 — Original (RGB) · Grayscale (cmap='gray') · Binary Threshold."""
    with plt.rc_context(_THEME):
        img = src()
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        _, binary = cv2.threshold(gray, int(T), 255, cv2.THRESH_BINARY)
        img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        fig, ax = plt.subplots(1, 3, figsize=(12, 4))
        ax[0].imshow(img_rgb); ax[0].set_title("Original (RGB)")
        ax[1].imshow(gray, cmap="gray"); ax[1].set_title('Grayscale (cmap="gray")')
        ax[2].imshow(binary, cmap="gray"); ax[2].set_title(f"Binary Threshold (T={int(T)})")
        for a in ax:
            a.axis("off")
        return _png(fig)


def fig_hist():
    """session05 §2 + §5 — plt.hist and calcHist (color)."""
    with plt.rc_context(_THEME):
        img = src()
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        fig, ax = plt.subplots(1, 2, figsize=(12, 4))
        ax[0].hist(gray.ravel(), bins=256, range=(0, 256), color="#34d399")
        ax[0].set_title("plt.hist")
        ax[0].set_xlabel("Pixel intensity (0-255)"); ax[0].set_ylabel("Number of pixels")
        colors = {"b": "#60a5fa", "g": "#34d399", "r": "#f87171"}
        for i, col in enumerate(("b", "g", "r")):
            h = cv2.calcHist([img], [i], None, [256], [0, 256])
            ax[1].plot(h, color=colors[col])
        ax[1].set_xlim([0, 256]); ax[1].set_title("calcHist (color)")
        ax[1].set_xlabel("Pixel intensity"); ax[1].set_ylabel("Number of pixels")
        return _png(fig)


def fig_cmyk():
    """session06 §4 — CMYK individual ink separations (gray_r) + reconstruction."""
    from color_models import _cmyk_planes
    with plt.rc_context(_THEME):
        rgb, cmyk_image, (c, m, y, k) = _cmyk_planes()
        fig, axes = plt.subplots(1, 5, figsize=(16, 3.6))
        chans = [("Cyan (C)", c), ("Magenta (M)", m), ("Yellow (Y)", y), ("Black (K)", k)]
        for a, (title, ch) in zip(axes, chans):
            a.imshow(ch, cmap="gray_r", vmin=0, vmax=1)
            a.set_title(title)
            a.axis("off")
        rec = 255.0 * (1.0 - cmyk_image[..., :3]) * (1.0 - cmyk_image[..., 3:])
        axes[4].imshow(np.round(rec).astype(np.uint8)); axes[4].set_title("Reconstructed RGB")
        axes[4].axis("off")
        fig.suptitle("CMYK Individual Ink Separations (Darker = More Ink)", y=1.03)
        return _png(fig)


def fig_quant():
    """session07 §3 — Original + 5/4/3/2-bit grid (2x3 subplots)."""
    from quantization import _quantize
    with plt.rc_context(_THEME):
        image = cv2.cvtColor(src(), cv2.COLOR_BGR2RGB)
        fig = plt.figure(figsize=(15, 6))
        plt.subplot(2, 3, 1); plt.imshow(image); plt.title("Original (8-bit / 256 levels)"); plt.axis("off")
        for i, bits in enumerate((5, 4, 3, 2)):
            q, _ = _quantize(image, bits)
            plt.subplot(2, 3, i + 2); plt.imshow(q)
            plt.title(f"{bits}-bit Quantization ({2 ** bits} levels)"); plt.axis("off")
        plt.tight_layout()
        return _png(fig)
