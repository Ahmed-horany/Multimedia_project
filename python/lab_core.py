# ============================================================================
# Multimedia Lab — shared Python core (runs inside Pyodide / WebAssembly)
# Holds the current source image as an OpenCV BGR NumPy array, exactly like
# `img = cv2.imread(image_path)` in the course scripts.
# ============================================================================
import numpy as np
import cv2

_STATE = {"bgr": None, "name": "image"}


def _as_buffer(buf):
    """Accept a JS Uint8Array proxy (Pyodide), bytes or memoryview."""
    if hasattr(buf, "to_py"):
        buf = buf.to_py()
    return buf


def set_source(rgba_buf, w, h, name="image"):
    """Receive RGBA pixels from the browser canvas and store as BGR (cv2.imread layout)."""
    arr = np.frombuffer(_as_buffer(rgba_buf), dtype=np.uint8).reshape(int(h), int(w), 4)
    _STATE["bgr"] = cv2.cvtColor(arr, cv2.COLOR_RGBA2BGR)
    _STATE["name"] = str(name)
    return list(_STATE["bgr"].shape)


def src():
    img = _STATE["bgr"]
    if img is None:
        raise RuntimeError("No image loaded")
    return img


def pack(img):
    """Gray (H, W) or BGR (H, W, 3) uint8 -> dict with RGBA bytes for the canvas."""
    img = np.ascontiguousarray(img)
    if img.ndim == 2:
        rgba = cv2.cvtColor(img, cv2.COLOR_GRAY2RGBA)
    else:
        rgba = cv2.cvtColor(img, cv2.COLOR_BGR2RGBA)
    return {"w": int(rgba.shape[1]), "h": int(rgba.shape[0]), "rgba": rgba.tobytes()}


def pack_rgb(rgb):
    """RGB-ordered (H, W, 3) array (what Matplotlib would display) -> RGBA bytes."""
    rgb = np.clip(np.asarray(rgb), 0, 255).astype(np.uint8)
    rgba = cv2.cvtColor(np.ascontiguousarray(rgb), cv2.COLOR_RGB2RGBA)
    return {"w": int(rgba.shape[1]), "h": int(rgba.shape[0]), "rgba": rgba.tobytes()}


def versions():
    import sys
    return {"python": sys.version.split()[0], "numpy": np.__version__, "cv2": cv2.__version__}
