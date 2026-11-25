/* ==========================================================================
   Engine facade — routes every operation to Python (Pyodide) when ready, or
   to the JS mirror engine otherwise. Same call signature either way.
   ========================================================================== */
(function () {
  'use strict';
  const ML = (window.ML = window.ML || {});

  const engine = {
    src: null,                  // {name, w, h, rgba, origW, origH}
    version: 0,                 // increments whenever the source image changes
    pySynced: -1,               // version currently held by Python
    _listeners: new Set(),

    get mode() { return ML.py.ready ? 'python' : 'js'; },
    on(fn) { this._listeners.add(fn); return () => this._listeners.delete(fn); },
    _emit(type) { this._listeners.forEach((fn) => fn(type, this)); },

    setSource(src) {
      this.src = src;
      this.version++;
      ML.jsEngine.call('lab_core', 'set_source', src.rgba, src.w, src.h);
      this._syncPython();
      this._emit('source');
    },

    _syncPython() {
      if (!ML.py.ready || !this.src || this.pySynced === this.version) return;
      ML.py.call('lab_core', 'set_source', new Uint8Array(this.src.rgba.buffer, this.src.rgba.byteOffset, this.src.rgba.byteLength), this.src.w, this.src.h, this.src.name);
      this.pySynced = this.version;
    },

    /**
     * Run module.fn(...args). Returns {res, engine, ms}.
     * Python is authoritative; JS mirror is used while Python boots or on error.
     */
    run(mod, fn, ...args) {
      const t0 = performance.now();
      if (ML.py.ready) {
        try {
          this._syncPython();
          const res = ML.py.call(mod, fn, ...args);
          return { res, engine: 'python', ms: performance.now() - t0 };
        } catch (err) {
          console.warn(`[engine] Python ${mod}.${fn} failed, using JS mirror:`, err);
        }
      }
      const res = ML.jsEngine.call(mod, fn, ...args);
      return { res, engine: 'js', ms: performance.now() - t0 };
    },

    /** Matplotlib renders exist only in Python. */
    figure(fn, ...args) {
      if (!ML.py.mplReady) throw new Error('Matplotlib is still loading…');
      this._syncPython();
      return ML.py.call('mpl_figures', fn, ...args);
    },
  };

  ML.py.on((py) => {
    if (py.ready && engine.pySynced !== engine.version && engine.src) {
      try { engine._syncPython(); } catch (e) { console.warn(e); }
    }
    if (py.ready && !engine._announcedPy) { engine._announcedPy = true; engine._emit('python-ready'); }
    if (py.mplReady && !engine._announcedMpl) { engine._announcedMpl = true; engine._emit('mpl-ready'); }
  });

  ML.engine = engine;
})();
