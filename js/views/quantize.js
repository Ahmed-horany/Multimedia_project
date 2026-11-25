/* ==========================================================================
   Feature 4 — Bit-Depth Quantizer (session07_image_quantization.py)
   ========================================================================== */
(function () {
  'use strict';
  const ML = (window.ML = window.ML || {});
  const U = ML.U;
  const GRID_BITS = [8, 5, 4, 3, 2, 1];
  const DEFAULT_ARR = [0, 50, 100, 150, 200, 255];
  const EXPECTED = { 2: [0, 0, 85, 85, 170, 255], 1: [0, 0, 0, 0, 0, 255] };

  const V = {
    id: 'quantize',
    title: 'Bit-Depth Quantizer',
    eyebrow: 'Laboratory 04 · np.linspace & np.digitize',
    st: { bits: 3, sel: 3, arr: DEFAULT_ARR.slice() },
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

    /* ---- Card 3: 1D array lab ---- */
    const c3 = ML.card({ num: '03', title: '1D Array Lab Verifier', sub: 'The script\'s student task on <span class="mono">np.array([[0, 50, 100, 150, 200, 255]])</span>, executed with the literal <span class="mono">np.vectorize</span> code. Edit the cells to experiment.', cls: 'span-3', badge: 'verified' });
    U.$('.card-body', c3).appendChild(U.html(`<div class="stack">
      <div class="arr-row" style="--n:6"><span class="h">test_image</span>${DEFAULT_ARR.map((v, i) => `<div class="cell"><input type="number" min="0" max="255" value="${v}" data-i="${i}" aria-label="value ${i}"></div>`).join('')}</div>
      <div class="row"><button class="btn sm" data-reset>Reset to script array</button><button class="btn sm" data-rand>Randomize</button><span class="faint" data-lab-engine></span></div>
      <div class="grid grid-2" style="gap:18px" data-labs></div>
      <pre class="code console" data-lout></pre></div>`));
    grid.appendChild(c3);

    this.cards = { c1, c2, c3 };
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
    const { c1, c3 } = this.cards;
    const sl = U.$('[data-bits]', c1);
    const run = U.rafThrottle(() => this.compute());
    sl.addEventListener('input', () => { this.st.bits = +sl.value; this.syncUI(); run(); });
    U.$$('[data-b]', c1).forEach((b) => b.addEventListener('click', () => this.setBits(+b.dataset.b)));
    U.$$('[data-i]', c3).forEach((inp) => inp.addEventListener('input', () => {
      this.st.arr[+inp.dataset.i] = U.clamp(Math.round(+inp.value || 0), 0, 255); this.lab();
    }));
    U.$('[data-reset]', c3).addEventListener('click', () => { this.st.arr = DEFAULT_ARR.slice(); this.syncArr(); this.lab(); });
    U.$('[data-rand]', c3).addEventListener('click', () => { this.st.arr = this.st.arr.map(() => Math.floor(Math.random() * 256)).sort((a, b) => a - b); this.syncArr(); this.lab(); });
  };

  V.syncArr = function () { U.$$('[data-i]', this.cards.c3).forEach((inp) => (inp.value = this.st.arr[+inp.dataset.i])); };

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

  V.lab = function () {
    const c3 = this.cards.c3, arr = this.st.arr, max = Math.max(...arr, 1);
    const isDefault = arr.every((v, i) => v === DEFAULT_ARR[i]);
    const wrap = U.$('[data-labs]', c3); wrap.innerHTML = '';
    const stdout = ['Input array:', ' ' + JSON.stringify([arr]).replace(/,/g, ' ')];
    let engine;
    [2, 1].forEach((bits) => {
      const r = ML.engine.run('quantization', 'lab_task', arr, bits); engine = r.engine;
      const q = r.res, res = q.result[0], dig = q.digitize[0];
      const ok = isDefault ? res.every((v, i) => v === EXPECTED[bits][i]) : null;
      stdout.push(`${bits}-bit result:`, ' ' + JSON.stringify(q.result).replace(/,/g, ' '));
      const panel = U.html(`<div class="stack" style="padding:14px;border-radius:14px;border:1px solid var(--line);background:rgba(2,6,23,.35)">
        <div class="row between"><b>${bits}-bit · 2**${bits} = ${2 ** bits} levels</b>
          ${ok === null ? '<span class="verdict" style="color:var(--text-dim)">custom input</span>' : `<span class="verdict ${ok ? 'ok' : 'bad'}">${ok ? '✓ matches script output' : '✗ mismatch'}</span>`}</div>
        <div class="faint mono">bins = ${JSON.stringify(q.bins.map((v) => +v.toFixed(2)))}</div>
        <div class="bins-line">
          <div class="axis"></div>
          ${q.bins.map((v) => `<div class="edge" style="left:${(v / max) * 100}%"><span>${+v.toFixed(1)}</span></div>`).join('')}
          ${arr.map((v) => `<div class="pt" style="left:${(v / max) * 100}%" title="${v}"></div>`).join('')}
        </div>
        <div class="arr-row" style="--n:6"><span class="h">np.digitize</span>${dig.map((d) => `<div class="cell idx">${d}</div>`).join('')}</div>
        <div class="arr-row" style="--n:6"><span class="h">result</span>${res.map((v) => `<div class="cell val" style="background:rgb(${v},${v},${v});color:${v > 120 ? '#0f172a' : '#e2e8f0'}">${v}</div>`).join('')}</div>
      </div>`);
      wrap.appendChild(panel);
    });
    U.$('[data-lout]', c3).textContent = stdout.join('\n');
    U.$('[data-lab-engine]', c3).textContent = engine === 'python' ? '· executed with np.vectorize in Python' : '· JS mirror (Python loading)';
  };

  V.refresh = function () {
    const s = ML.engine.src; if (!s) return;
    this.stage.setOriginal(s);
    this.syncUI();
    this.compute();
    this.computeGrid();
    this.lab();
  };

  ML.views = ML.views || {};
  ML.views.quantize = V;
})();
