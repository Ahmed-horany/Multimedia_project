/* ==========================================================================
   Pyodide bridge — loads CPython (WebAssembly) + numpy, opencv-python and
   matplotlib, installs the lab's Python modules and exposes ML.py.call().
   ========================================================================== */
(function () {
  'use strict';
  const ML = (window.ML = window.ML || {});

  // Override with window.ML_PYODIDE_BASE (e.g. a self-hosted copy) before this script loads.
  const PYODIDE_VERSION = '0.27.7';
  const BASE = window.ML_PYODIDE_BASE || `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
  const MODULES = ['lab_core', 'image_basics', 'histogram', 'color_models', 'quantization', 'mpl_figures'];

  const py = {
    ready: false, mplReady: false, error: null,
    stage: 'idle', progress: 0, versions: null,
    pyodide: null, mods: {},
    _listeners: new Set(),

    on(fn) { this._listeners.add(fn); fn(this); return () => this._listeners.delete(fn); },
    _emit() { this._listeners.forEach((fn) => { try { fn(this); } catch (e) { console.error(e); } }); },
    _set(stage, progress, pkg) {
      this.stage = stage; if (progress != null) this.progress = progress;
      if (pkg) this.pkg = pkg;
      this._emit();
    },

    async init() {
      if (this._initPromise) return this._initPromise;
      this._initPromise = this._init();
      return this._initPromise;
    },

    async _init() {
      const t0 = performance.now();
      try {
        this._set('Downloading Python runtime (WebAssembly)…', 6);
        await loadScript(BASE + 'pyodide.js');
        this.pyodide = await window.loadPyodide({ indexURL: BASE });
        const P = this.pyodide;

        this._set('Loading NumPy…', 34, { numpy: 'loading' });
        await P.loadPackage('numpy', { messageCallback: () => {} });
        this._set('Loading OpenCV (opencv-python)…', 52, { numpy: 'done', opencv: 'loading' });
        await P.loadPackage('opencv-python', { messageCallback: () => {} });

        this._set('Installing lab modules…', 82, { numpy: 'done', opencv: 'done' });
        P.FS.mkdirTree('/lab');
        for (const name of MODULES) P.FS.writeFile(`/lab/${name}.py`, await getSource(name));
        P.runPython("import sys\nif '/lab' not in sys.path: sys.path.insert(0, '/lab')");
        for (const name of MODULES) if (name !== 'mpl_figures') this.mods[name] = P.pyimport(name);
        this.versions = this.call('lab_core', 'versions');

        this.ready = true;
        this._set(`Python ${this.versions.python} ready · ${((performance.now() - t0) / 1000).toFixed(1)}s`, 88, { numpy: 'done', opencv: 'done', matplotlib: 'loading' });

        // Matplotlib is heavier — load it in the background, the lab is already usable.
        await P.loadPackage('matplotlib', { messageCallback: () => {} });
        this.mods.mpl_figures = P.pyimport('mpl_figures');
        this.mplReady = true;
        this.versions.matplotlib = P.runPython('import matplotlib; matplotlib.__version__');
        this._set(`NumPy ${this.versions.numpy} · OpenCV ${this.versions.cv2} · Matplotlib ${this.versions.matplotlib}`, 100, { numpy: 'done', opencv: 'done', matplotlib: 'done' });
      } catch (err) {
        console.warn('[Pyodide] init failed:', err);
        this.error = err;
        this._set('Python unavailable — using the built-in JS engine (' + (err.message || err).toString().slice(0, 80) + ')', this.progress);
      }
    },

    /** Call module.fn(...args) in Python and convert the result to plain JS. */
    call(mod, fn, ...args) {
      const m = this.mods[mod];
      if (!m) throw new Error(`Python module '${mod}' is not loaded`);
      const res = m[fn](...args);
      return toJS(res);
    },
  };

  function toJS(res) {
    if (res && typeof res === 'object' && typeof res.toJs === 'function') {
      const out = res.toJs({ dict_converter: Object.fromEntries, create_pyproxies: false });
      res.destroy();
      return out;
    }
    return res;
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (window.loadPyodide) return resolve();
      const s = document.createElement('script');
      s.src = src; s.async = true; s.crossOrigin = 'anonymous';
      s.onload = resolve;
      s.onerror = () => reject(new Error('Could not load ' + src));
      document.head.appendChild(s);
    });
  }

  /** Prefer python/*.py over HTTP (live-editable); fall back to the bundled copy (file://). */
  async function getSource(name) {
    if (location.protocol.startsWith('http')) {
      try {
        const r = await fetch(`python/${name}.py`, { cache: 'no-cache' });
        if (r.ok) return await r.text();
      } catch (_) { /* fall through */ }
    }
    const src = ML.PY_SOURCES && ML.PY_SOURCES[name];
    if (!src) throw new Error(`Missing Python source for ${name}`);
    return src;
  }

  ML.py = py;
})();
