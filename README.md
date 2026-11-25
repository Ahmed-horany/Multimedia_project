# Multimedia Lab — Image Processing Web Studio

A browser-only studio built around four course scripts. The Python logic runs client-side on **Pyodide 0.27.7** (CPython 3.12 in WebAssembly) with **NumPy 2.0, OpenCV 4.10 and Matplotlib 3.8**.

| Lab | Source script | Python module |
|---|---|---|
| Image Basics & Transforms | `session04_digital_images.py` | `python/image_basics.py` |
| Histogram Analyzer | `session05_histogram.py` | `python/histogram.py` |
| CMY & CMYK Color Converter | `session06_color_models.py` | `python/color_models.py` |
| Bit-Depth Quantizer | `session07_image_quantization.py` | `python/quantization.py` |

`python/mpl_figures.py` renders the scripts' original `plt` figures with Matplotlib. `python/lab_core.py` holds the shared image state.

## Run it

```bash
cd multimedia-lab
python -m http.server 8000      # then open http://localhost:8000
```

You can also open `index.html` straight from disk. Pyodide (about 35 MB the first time, then cached by the browser) loads from jsDelivr.

## How it works

- **Python is the authoritative engine.** Once Pyodide is ready, every card calls the ported script functions. The stage pill shows **Python · OpenCV**.
- **JS mirror engine** (`js/engine-js.js`). This is a numerically matched copy of each function, used while Python is still loading and as a fallback if it can't load. Grayscale, threshold, rotate, histograms, CMY/CMYK and quantization give bit-identical results to OpenCV. Bilinear resize can differ by at most ±1 level.
- Uploaded images are capped to 1024 px on the longest side so the controls stay fast. The workspace bar shows the original size.
- Quantization uses `bins[np.digitize(...) - 1]`, which gives exactly the same result as the script's `np.vectorize(bins.tolist().__getitem__)` but runs much faster on full images. The 1D Array Lab runs the literal `np.vectorize` code.

## Project layout

```
index.html
css/styles.css
js/
  app.js               routing, image workspace (upload / samples / drag & drop / paste)
  constellation.js     particle background + Home feature node-map
  pyodide-bridge.js    Pyodide loader, package install, ML.py.call()
  engine.js            routes calls to Python or the JS mirror
  engine-js.js         JS mirror implementations
  components.js        CompareStage (split slider + download), ImageView, Matplotlib buttons
  charts.js            canvas histogram chart with hover tooltips
  samples.js           3 built-in procedural sample images
  utils.js             helpers, spotlight / magnetic hover, toasts, modal
  views/*.js           Home + the 4 laboratories
  python-sources.js    AUTO-GENERATED bundle of python/*.py (for file://)
python/*.py            the ported Python modules
tools/bundle_python.py regenerates js/python-sources.js
```

When served over HTTP, the bridge loads `python/*.py` directly, so changes to those files apply on reload. After editing them, run `python tools/bundle_python.py` to update the `file://` fallback bundle.

### Self-hosting Pyodide (offline / lab machines)

Download the full Pyodide 0.27.7 release, extract it next to the app, and add this before the scripts in `index.html`:

```html
<script>window.ML_PYODIDE_BASE = 'pyodide/';</script>
```
