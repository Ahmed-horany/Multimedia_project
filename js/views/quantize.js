/* ==========================================================================
   Feature 4 — Bit-Depth Quantizer (session07_image_quantization.py)
   ========================================================================== */
(function () {
  'use strict';
  const ML = (window.ML = window.ML || {});
  const U = ML.U;
  const GRID_BITS = [8, 5, 4, 3, 2, 1];

  const V = {
    id: 'quantize',
    title: 'Bit-Depth Quantizer',
    eyebrow: 'Laboratory 03 · np.linspace & np.digitize',
    st: { bits: 3, sel: 3 },
  };

  V.mount = function (sec) {
    this.stage = new ML.CompareStage(sec, { view: 'quantize', outLabel: '3-bit' });
    const grid = U.html('<div class="grid grid-3"></div>');
    sec.appendChild(grid);

    /* ---- Card 1: Interactive bit-depth ---- */
    const c1 = ML.card({ num: '01', title: 'Interactive Bit-Depth Reduction', sub: 'Quantization reduces each channel to 2<sup>bits</sup> evenly spaced levels between 0 and image.max().', cls: 'span-3' });
    U.$('.card-body', c1).appendChild(U.html(`<div class="grid grid-2" style="gap:18px">
      <div class="stack">
        <div class="slider-row"><input type="range" class="range" min="1" max="8" step="1" value="3" data-bits aria-label="Bit depth"><span class="big-value" data-bv>3-bit</span></div>
        <div class="bit-presets" data-presets>${[8, 5, 4, 3, 2, 1].map((b) => `<button class="btn ${b === 3 ? 'active' : ''}" data-b="${b}">${b}-bit<small>${2 ** b} levels</small></button>`).join('')}</div>
        <div><div class="faint" style="margin-bottom:6px">Available intensity levels (bin edges)</div><div class="levels-strip" data-strip></div></div>
        <div class="stat-grid">
          <div class="stat"><div class="k">Levels 2^bits</div><div class="v amber" data-lv>8</div></div>
          <div class="stat"><div class="k">Unique colors</div><div class="v mint" data-uc>—</div></div>
          <div class="stat"><div class="k">Raw size</div><div class="v" data-sz>—</div></div>
          <div class="stat"><div class="k">Reduction</div><div class="v mint" data-rd>—</div></div>
        </div>
      </div>
      <div class="stack">
        <pre class="code" data-qcode></pre>
        <div class="faint">bins = np.linspace(0, <span data-max>255</span>, <span data-n>8</span>)</div>
        <div class="row" data-bins style="gap:5px"></div>
      </div></div>`));
    grid.appendChild(c1);

    /* ---- Card 2: Comparison grid ---- */
    const c2 = ML.card({ num: '02', title: 'Multi-Level Comparison Grid &amp; Compression Stats', sub: 'All depths side-by-side. Hover any tile — the probe is synchronized across every tile. Click to send to stage.', cls: 'span-3', badge: 'on stage' });
    U.$('.card-body', c2).appendChild(U.html(`<div class="stack">
      <div class="q-grid" data-grid>${GRID_BITS.map((b) => `
        <div class="q-tile" data-t="${b}">
          <div class="hd"><b>${b === 8 ? 'Original · 8-bit' : b + '-bit'}</b><span>${2 ** b} levels</span></div>
          <div class="frame"><canvas></canvas><div class="sync-cross"></div></div>
          <div class="meta"><span>unique <b data-u>—</b></span><span>size <b data-s>—</b></span><span>bits/px <b>${b * 3}</b></span><span>probe <b data-pv>—</b></span></div>
          <div class="sizebar"><i style="width:${(b / 8) * 100}%"></i></div>
        </div>`).join('')}</div>
      <div class="row between"><span class="faint" data-gfoot></span><span data-mpl-slot></span></div></div>`));
    grid.appendChild(c2);
    U.$('[data-mpl-slot]', c2).appendChild(ML.mplButton('Figure: 2×3 quantization grid', 'fig_quant'));

    this.cards = { c1, c2 };
    this.tiles = {};
    U.$$('[data-t]', c2).forEach((t) => {
      const b = +t.dataset.t;
      this.tiles[b] = { el: t, view: new ML.ImageView(U.$('.frame', t)) };
      const cv = this.tiles[b].view.canvas;
      cv.addEventListener('pointermove', U.rafThrottle((e) => this.syncProbe(U.eventToPixel(cv, e, this.tiles[b].view.img))));
      cv.addEventListener('pointerleave', () => this.syncProbe(null));
      t.addEventListener('click', () => this.setBits(b));
    });
    this.bind();
  };

  V.bind = function () {
    const { c1 } = this.cards;
    const sl = U.$('[data-bits]', c1);
    const run = U.rafThrottle(() => this.compute());
    sl.addEventListener('input', () => { this.st.bits = +sl.value; this.syncUI(); run(); });
    U.$$('[data-b]', c1).forEach((b) => b.addEventListener('click', () => this.setBits(+b.dataset.b)));
  };

  V.setBits = function (b) {
    this.st.bits = b; U.$('[data-bits]', this.cards.c1).value = b; this.syncUI(); this.compute();
  };

  V.syncUI = function () {
    const c1 = this.cards.c1, b = this.st.bits;
    U.$('[data-bv]', c1).textContent = b + '-bit';
    U.rangeFill(U.$('[data-bits]', c1));
    U.$$('[data-b]', c1).forEach((x) => x.classList.toggle('active', +x.dataset.b === b));
    U.$$('[data-t]', this.cards.c2).forEach((t) => t.classList.toggle('sel', +t.dataset.t === b));
  };

  V.compute = function () {
    if (!ML.engine.src) return;
    const b = this.st.bits, c1 = this.cards.c1;
    const r = ML.engine.run('quantization', 'quantize', b), q = r.res;
    U.$('[data-lv]', c1).textContent = q.levels;
    U.$('[data-uc]', c1).textContent = U.fmt(q.unique_colors);
    U.$('[data-sz]', c1).textContent = U.bytes(q.size_bytes);
    U.$('[data-rd]', c1).textContent = q.reduction.toFixed(1) + '%';
    U.$('[data-max]', c1).textContent = q.max;
    U.$('[data-n]', c1).textContent = `2**${b}`;
    const strip = U.$('[data-strip]', c1);
    strip.innerHTML = q.bins.length > 64
      ? '<i style="background:linear-gradient(90deg,#000,#fff)"></i>'
      : q.bins.map((v) => `<i style="background:rgb(${Math.trunc(v)},${Math.trunc(v)},${Math.trunc(v)})" title="${Math.trunc(v)}"></i>`).join('');
    const shown = q.bins.length > 12 ? [...q.bins.slice(0, 5), null, ...q.bins.slice(-4)] : q.bins;
    U.$('[data-bins]', c1).innerHTML = shown.map((v) => (v === null ? '<span class="faint">…</span>' : `<span class="chip"><b>${+v.toFixed(2)}</b></span>`)).join('');
    U.$('[data-qcode]', c1).innerHTML = U.hl(`# --- ${b}-bit Quantization (${2 ** b} levels) ---\nbins = np.linspace(0, image.max(), 2**${b})\nimg_q = np.digitize(image, bins)\nimg_q = (np.vectorize(bins.tolist().__getitem__)(img_q - 1).astype(int))`);
    this.cards.c1.classList.add('active-output'); this.cards.c2.classList.remove('active-output');
    this.stage.setOutput(q, { label: `${b}-bit · ${q.levels} levels`, engine: r.engine, ms: r.ms, key: `${b}bit`, shape: [q.h, q.w, 3] });
  };

  V.computeGrid = function () {
    const r = ML.engine.run('quantization', 'grid', GRID_BITS);
    r.res.forEach((t, i) => {
      const tile = this.tiles[GRID_BITS[i]];
      tile.view.set(t);
      U.$('[data-u]', tile.el).textContent = U.fmt(t.unique_colors);
      U.$('[data-s]', tile.el).textContent = U.bytes(t.size_bytes);
    });
    const s = ML.engine.src;
    U.$('[data-gfoot]', this.cards.c2).textContent = `${s.w}×${s.h}×3 channels · raw size = H·W·3·bits / 8 · computed in ${r.ms.toFixed(0)} ms (${r.engine === 'python' ? 'Python' : 'JS'})`;
  };

  V.syncProbe = function (p) {
    Object.values(this.tiles).forEach((t) => {
      const cross = U.$('.sync-cross', t.el);
      if (!p || !t.view.img) { cross.style.display = 'none'; U.$('[data-pv]', t.el).textContent = '—'; return; }
      const pos = t.view.toFrame(p.x, p.y);
      cross.style.display = 'block'; cross.style.left = pos.left + 'px'; cross.style.top = pos.top + 'px';
      const i = (p.y * t.view.img.w + p.x) * 4, d = t.view.img.rgba;
      U.$('[data-pv]', t.el).textContent = `${d[i]},${d[i + 1]},${d[i + 2]}`;
    });
  };

  V.refresh = function () {
    const s = ML.engine.src; if (!s) return;
    this.stage.setOriginal(s);
    this.syncUI();
    this.compute();
    this.computeGrid();
  };

  ML.views = ML.views || {};
  ML.views.quantize = V;
})();
