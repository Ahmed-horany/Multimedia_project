/* ==========================================================================
   Reusable UI components: CompareStage (before/after split), ImageView,
   Matplotlib figure buttons, engine pills.
   ========================================================================== */
(function () {
  'use strict';
  const ML = (window.ML = window.ML || {});
  const U = ML.U;

  /* ---------------- Before / After split comparison ---------------- */
  class CompareStage {
    constructor(host, { view, outLabel = 'Output' } = {}) {
      this.view = view;
      this.split = 50;
      this.el = U.html(`
        <div class="card stage-card spot">
          <div class="stage-top">
            <div class="lbl">
              <span class="engine-pill" data-pill>JS preview</span>
              <span>Original <span class="faint">vs</span> <strong data-out>${outLabel}</strong></span>
              <span class="mono faint" data-shape></span>
            </div>
            <div class="row">
              <span class="faint mono" data-ms></span>
              <button class="btn sm ghost" data-reset title="Center the split">⟷ 50 / 50</button>
              <button class="btn sm primary" data-dl>
                <svg viewBox="0 0 24 24"><path d="M12 4v12M6 10l6 6 6-6M4 20h16"/></svg>Download result
              </button>
            </div>
          </div>
          <div class="stage" data-stage>
            <canvas class="orig"></canvas>
            <canvas class="proc"></canvas>
            <div class="divider"><div class="handle" tabindex="0" role="slider" aria-label="Comparison split" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50">
              <svg viewBox="0 0 24 24"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6"/></svg></div></div>
            <span class="side-lbl l">Original</span>
            <span class="side-lbl r" data-rlabel>${outLabel}</span>
            <div class="busy"><span class="spinner"></span><span data-busy>Processing…</span></div>
          </div>
        </div>`);
      host.appendChild(this.el);
      this.stage = U.$('[data-stage]', this.el);
      this.cOrig = U.$('canvas.orig', this.el);
      this.cProc = U.$('canvas.proc', this.el);
      this.handle = U.$('.handle', this.el);
      this.setSplit(50);

      const move = (e) => {
        const r = this.stage.getBoundingClientRect();
        this.setSplit(((e.clientX - r.left) / r.width) * 100);
      };
      this.stage.addEventListener('pointerdown', (e) => {
        this.stage.setPointerCapture(e.pointerId); this.dragging = true; this.stage.classList.add('dragging'); move(e);
      });
      this.stage.addEventListener('pointermove', (e) => { if (this.dragging) move(e); });
      const end = () => { this.dragging = false; this.stage.classList.remove('dragging'); };
      this.stage.addEventListener('pointerup', end);
      this.stage.addEventListener('pointercancel', end);
      this.handle.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') { this.setSplit(this.split - 2); e.preventDefault(); }
        if (e.key === 'ArrowRight') { this.setSplit(this.split + 2); e.preventDefault(); }
      });
      U.$('[data-reset]', this.el).addEventListener('click', () => this.animateTo(50));
      U.$('[data-dl]', this.el).addEventListener('click', () => {
        if (this.out) U.download(this.out, `multimedia-lab_${this.view}_${this.fileKey || 'result'}.png`);
      });
      new ResizeObserver(() => this.redraw()).observe(this.stage);
    }

    setSplit(p) {
      this.split = U.clamp(p, 0, 100);
      this.stage.style.setProperty('--split', this.split + '%');
      this.handle.setAttribute('aria-valuenow', Math.round(this.split));
    }

    animateTo(target) {
      const start = this.split, t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - t0) / 380), e = 1 - Math.pow(1 - k, 3);
        this.setSplit(start + (target - start) * e);
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }

    setOriginal(img) { this.orig = img; this.redraw(); }

    setOutput(img, { label, engine, ms, key, shape } = {}) {
      this.out = img;
      if (label) { U.$('[data-out]', this.el).textContent = label; U.$('[data-rlabel]', this.el).textContent = label; }
      if (key) this.fileKey = key;
      U.$('[data-shape]', this.el).textContent = shape ? 'shape ' + U.shape(shape) : img ? `${img.w}×${img.h}` : '';
      if (engine) {
        const pill = U.$('[data-pill]', this.el);
        pill.className = 'engine-pill' + (engine === 'python' ? ' py' : '');
        pill.textContent = engine === 'python' ? 'Python · OpenCV' : 'JS preview';
        pill.title = engine === 'python' ? 'Computed by the Python script logic running in Pyodide' : 'Computed by the JS mirror engine (Python still loading)';
      }
      U.$('[data-ms]', this.el).textContent = ms != null ? ms.toFixed(1) + ' ms' : '';
      this.redraw();
    }

    busy(on, text = 'Processing…') { this.stage.classList.toggle('is-busy', on); U.$('[data-busy]', this.el).textContent = text; }

    redraw() {
      U.drawFit(this.cOrig, this.orig, { pad: 10 });
      U.drawFit(this.cProc, this.out, { pad: 10 });
    }
  }

  /* ---------------- Simple fitted image canvas ---------------- */
  class ImageView {
    constructor(frame, { onHover, onClick, onLeave, lens = false } = {}) {
      this.frame = frame;
      this.canvas = frame.querySelector('canvas') || frame.appendChild(document.createElement('canvas'));
      this.img = null;
      new ResizeObserver(() => this.redraw()).observe(frame);
      if (onHover || lens) {
        const hover = U.rafThrottle((e) => {
          const p = U.eventToPixel(this.canvas, e, this.img);
          if (lens) this.updateLens(e, p);
          if (onHover) onHover(p, e);
        });
        this.canvas.addEventListener('pointermove', hover);
        this.canvas.addEventListener('pointerleave', () => { if (this.lens) this.lens.classList.remove('show'); onLeave && onLeave(); });
      }
      if (onClick) this.canvas.addEventListener('click', (e) => { const p = U.eventToPixel(this.canvas, e, this.img); if (p) onClick(p, e); });
      if (lens) {
        this.lens = document.createElement('canvas');
        this.lens.className = 'lens'; this.lens.width = 96; this.lens.height = 96;
        frame.appendChild(this.lens);
      }
    }
    set(img) { this.img = img; this.redraw(); }
    redraw() { this.fit = U.drawFit(this.canvas, this.img, { pad: 6 }); if (this.after) this.after(this.fit); }
    /** Convert image pixel → CSS position inside the frame */
    toFrame(x, y) { const f = this.fit; return f ? { left: f.x + (x + 0.5) * f.scale, top: f.y + (y + 0.5) * f.scale } : null; }
    updateLens(e, p) {
      if (!p) { this.lens.classList.remove('show'); return; }
      const r = this.frame.getBoundingClientRect();
      const lx = e.clientX - r.left, ly = e.clientY - r.top;
      this.lens.style.left = U.clamp(lx + 16, 0, r.width - 100) + 'px';
      this.lens.style.top = U.clamp(ly - 112, 0, r.height - 100) + 'px';
      const ctx = this.lens.getContext('2d'); ctx.imageSmoothingEnabled = false;
      const z = 8, s = 96 / z;
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 96, 96);
      ctx.drawImage(U.bitmap(this.img), p.x - s / 2 + 0.5, p.y - s / 2 + 0.5, s, s, 0, 0, 96, 96);
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.5; ctx.strokeRect(48 - z / 2, 48 - z / 2, z, z);
      this.lens.classList.add('show');
    }
  }

  /* ---------------- Matplotlib figure button ---------------- */
  function mplButton(label, fn, argsFn = () => []) {
    const btn = U.html(`<button class="btn sm" data-mpl disabled title="Render this figure with real Matplotlib (loads in background)">
      <svg viewBox="0 0 24 24"><path d="M3 3v18h18M7 15l4-5 3 3 5-7"/></svg><span>${label}</span></button>`);
    const sync = () => {
      btn.disabled = !ML.py.mplReady;
      btn.title = ML.py.mplReady ? 'Render with Matplotlib (Python)' : ML.py.error ? 'Matplotlib unavailable (Python failed to load)' : 'Matplotlib is loading in the background…';
    };
    ML.py.on(sync);
    btn.addEventListener('click', async () => {
      btn.disabled = true; const span = btn.querySelector('span'); const orig = span.textContent; span.textContent = 'Rendering…';
      await new Promise((r) => setTimeout(r, 30));
      try {
        const t0 = performance.now();
        const url = ML.engine.figure(fn, ...argsFn());
        const ms = performance.now() - t0;
        const body = U.html(`<div><img alt="Matplotlib figure" src="${url}"><div class="row between">
          <span class="faint mono">matplotlib · Agg backend · mpl_figures.${fn}() · ${ms.toFixed(0)} ms</span>
          <a class="btn sm primary" download="multimedia-lab_${fn}.png" href="${url}">Download PNG</a></div></div>`);
        ML.modal.open(label + ' — Matplotlib', body);
      } catch (e) { ML.toast(e.message || String(e), 'err'); }
      span.textContent = orig; sync();
    });
    return btn;
  }

  /** Card factory: consistent header markup. */
  function card({ num, title, sub, cls = '', badge = 'on stage' }) {
    return U.html(`<article class="card spot reveal ${cls}">
      <div class="card-head"><div><h3><span class="card-num">${num}</span>${title}</h3>${sub ? `<p class="card-sub">${sub}</p>` : ''}</div>
      <span class="card-badge">${badge}</span></div><div class="card-body stack"></div></article>`);
  }

  ML.CompareStage = CompareStage;
  ML.ImageView = ImageView;
  ML.mplButton = mplButton;
  ML.card = card;
})();
