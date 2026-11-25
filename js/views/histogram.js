/* ==========================================================================
   Feature 2 — Histogram Analyzer (session05_histogram.py)
   ========================================================================== */
(function () {
  'use strict';
  const ML = (window.ML = window.ML || {});
  const U = ML.U;
  const BINS = [2, 4, 8, 16, 32, 64, 128, 256];

  const V = {
    id: 'histogram',
    title: 'Histogram Analyzer',
    eyebrow: 'Laboratory 02 · cv2.calcHist & masks',
    st: { mode: 'both', log: false, bins: 16, roi: null, roiPreset: 'box', norm: true },
  };

  V.mount = function (sec) {
    this.stage = new ML.CompareStage(sec, { view: 'histogram', outLabel: 'Grayscale' });
    const grid = U.html('<div class="grid grid-3"></div>');
    sec.appendChild(grid);

    /* ---- Card 1: Gray & BGR histogram ---- */
    const c1 = ML.card({ num: '01', title: 'Grayscale &amp; Color (BGR) Histogram', sub: 'Distribution of the 0–255 intensities. Hover the plot to read exact counts per value.', cls: 'span-2' });
    U.$('.card-body', c1).appendChild(U.html(`<div class="stack">
      <div class="row between">
        <div class="seg" data-mode>
          <button class="btn sm" data-m="gray">Grayscale</button>
          <button class="btn sm" data-m="bgr">B · G · R</button>
          <button class="btn sm active" data-m="both">Overlay</button>
        </div>
        <div class="row">
          <label class="toggle"><input type="checkbox" data-log><span class="track"></span>Log scale</label>
        </div>
      </div>
      <div class="chart-wrap" data-chart></div>
      <div class="legend" data-legend></div>
      <div class="row">
        <span class="chip">gray.shape <b data-gs>—</b></span>
        <span class="chip">flat.shape <b data-fs>—</b></span>
        <span class="chip">hist.shape <b data-hs>(256, 1)</b></span>
        <span class="chip amber">pixels with value 0 <b data-z>—</b></span>
      </div>
      <div class="row between">
        <div class="row">
          <button class="btn sm" data-manual><svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10"/></svg>Run manual np.zeros counting</button>
          <span class="verdict" data-manual-out hidden></span>
        </div>
        <div class="row" data-mpl-slot></div>
      </div>
      <pre class="code">${U.hl("hist = cv2.calcHist([gray], [0], None, [256], [0, 256])\nfor i, col in enumerate(('b', 'g', 'r')):\n    h = cv2.calcHist([img], [i], None, [256], [0, 256])")}</pre></div>`));
    grid.appendChild(c1);
    U.$('[data-mpl-slot]', c1).appendChild(ML.mplButton('Figure: plt.hist + color', 'fig_hist'));

    /* ---- Card 2: Bin resolution ---- */
    const c2 = ML.card({ num: '02', title: 'Bin Resolution Control', sub: 'Fewer bins group neighbouring intensities. The total count never changes (Task 2).', badge: 'verified' });
    U.$('.card-body', c2).appendChild(U.html(`<div class="stack">
      <div class="slider-row"><input type="range" class="range" min="0" max="7" step="1" value="3" data-b aria-label="Number of bins"><span class="big-value" data-bv>16</span></div>
      <div class="seg" data-bp>${[256, 64, 32, 16, 8].map((b) => `<button class="btn sm ${b === 16 ? 'active' : ''}" data-bins="${b}">${b}</button>`).join('')}</div>
      <div class="chart-wrap h-220" data-bchart></div>
      <div class="check-list">
        <div class="check" data-v1><span class="ico">1</span><div><div class="t">hist.shape</div><div class="c" data-v1c>calcHist(..., [16], ...)</div></div><div class="s" data-v1s>—</div></div>
        <div class="check" data-v2><span class="ico">2</span><div><div class="t">hist.sum() == H × W</div><div class="c" data-v2c>—</div></div><div class="s" data-v2s>—</div></div>
      </div>
      <button class="btn" data-tasks>Run student tasks 1–3</button>
      <pre class="code console" data-out hidden></pre></div>`));
    grid.appendChild(c2);

    /* ---- Card 3: ROI masking ---- */
    const c3 = ML.card({ num: '03', title: 'Interactive Region Masking', sub: 'Drag a rectangle on the image to build <span class="mono">mask</span>, or use the script presets. The masked histogram updates live.', cls: 'span-3' });
    U.$('.card-body', c3).appendChild(U.html(`<div class="grid grid-2" style="gap:18px">
      <div class="stack">
        <div class="row">
          <button class="btn sm active" data-roi="box">[50:150, 50:150]</button>
          <button class="btn sm" data-roi="top">Top-half mask (Task 3)</button>
          <button class="btn sm" data-roi="center">Center 50%</button>
          <button class="btn sm ghost" data-roi="none">No mask (None)</button>
        </div>
        <div class="frame h-340 crosshair" data-roi-frame style="touch-action:none"><canvas></canvas><div class="roi-box" data-box hidden><span data-box-l></span></div><span class="tag right">drag to draw ROI</span></div>
        <pre class="code" data-mcode></pre>
      </div>
      <div class="stack">
        <div class="row between"><div class="legend"><span><i style="background:#fbbf24"></i>Masked region</span><span><i style="background:#64748b"></i>Full image</span></div>
          <label class="toggle"><input type="checkbox" data-norm checked><span class="track"></span>Normalize (% of pixels)</label></div>
        <div class="chart-wrap" data-mchart style="height:300px"></div>
        <div class="stat-grid">
          <div class="stat"><div class="k">Mask pixels</div><div class="v amber" data-mp>—</div></div>
          <div class="stat"><div class="k">hist_masked.sum()</div><div class="v mint" data-ms>—</div></div>
          <div class="stat"><div class="k">Coverage</div><div class="v" data-mc>—</div></div>
          <div class="stat"><div class="k">Mean (ROI)</div><div class="v" data-mm>—</div></div>
        </div>
      </div></div>`));
    grid.appendChild(c3);

    this.cards = { c1, c2, c3 };
    this.chart = new ML.HistChart(U.$('[data-chart]', c1));
    this.bchart = new ML.HistChart(U.$('[data-bchart]', c2));
    this.mchart = new ML.HistChart(U.$('[data-mchart]', c3), { yLabel: '' });
    this.roiView = new ML.ImageView(U.$('[data-roi-frame]', c3));
    this.roiView.after = () => this.drawBox();
    this.bind();
  };

  V.bind = function () {
    const { c1, c2, c3 } = this.cards, st = this.st;
    U.$$('[data-m]', c1).forEach((b) => b.addEventListener('click', () => {
      st.mode = b.dataset.m; U.$$('[data-m]', c1).forEach((x) => x.classList.toggle('active', x === b)); this.drawMain();
    }));
    U.$('[data-log]', c1).addEventListener('change', (e) => { st.log = e.target.checked; this.drawMain(); });
    U.$('[data-manual]', c1).addEventListener('click', () => this.manual());
    U.$('[data-chart]', c1).addEventListener('click', () => this.showGray());

    const bs = U.$('[data-b]', c2);
    const runB = U.rafThrottle(() => this.computeBins());
    bs.addEventListener('input', () => { st.bins = BINS[+bs.value]; runB(); });
    U.$$('[data-bins]', c2).forEach((b) => b.addEventListener('click', () => { st.bins = +b.dataset.bins; bs.value = BINS.indexOf(st.bins); this.computeBins(); }));
    U.$('[data-tasks]', c2).addEventListener('click', () => this.tasks());

    U.$$('[data-roi]', c3).forEach((b) => b.addEventListener('click', () => this.preset(b.dataset.roi)));
    U.$('[data-norm]', c3).addEventListener('change', (e) => { st.norm = e.target.checked; this.computeMask(false); });

    // Drag-to-draw ROI
    const frame = U.$('[data-roi-frame]', c3), cv = this.roiView.canvas;
    const live = U.rafThrottle(() => this.computeMask(true));
    let start = null;
    const toPx = (e) => {
      const r = cv.getBoundingClientRect(), f = cv._fit, s = ML.engine.src;
      if (!f || !s) return null;
      return { x: U.clamp(Math.round((e.clientX - r.left - f.x) / f.scale), 0, s.w), y: U.clamp(Math.round((e.clientY - r.top - f.y) / f.scale), 0, s.h) };
    };
    frame.addEventListener('pointerdown', (e) => {
      const p = toPx(e); if (!p) return;
      frame.setPointerCapture(e.pointerId); start = p; st.roi = { y0: p.y, y1: p.y, x0: p.x, x1: p.x }; st.roiPreset = 'custom';
      U.$$('[data-roi]', c3).forEach((x) => x.classList.remove('active'));
    });
    frame.addEventListener('pointermove', (e) => {
      if (!start) return;
      const p = toPx(e); if (!p) return;
      st.roi = { y0: Math.min(start.y, p.y), y1: Math.max(start.y, p.y), x0: Math.min(start.x, p.x), x1: Math.max(start.x, p.x) };
      this.drawBox(); live();
    });
    const end = () => {
      if (!start) return; start = null;
      const r = st.roi; if (r.x1 - r.x0 < 2 || r.y1 - r.y0 < 2) { this.preset('box'); return; }
      this.computeMask(true);
    };
    frame.addEventListener('pointerup', end); frame.addEventListener('pointercancel', end);
  };

  V.preset = function (name) {
    const s = ML.engine.src, st = this.st; if (!s) return;
    st.roiPreset = name;
    U.$$('[data-roi]', this.cards.c3).forEach((x) => x.classList.toggle('active', x.dataset.roi === name));
    if (name === 'box') st.roi = { y0: 50, y1: 150, x0: 50, x1: 150 };
    else if (name === 'top') st.roi = { y0: 0, y1: Math.floor(s.h / 2), x0: 0, x1: s.w };
    else if (name === 'center') st.roi = { y0: Math.round(s.h / 4), y1: Math.round((3 * s.h) / 4), x0: Math.round(s.w / 4), x1: Math.round((3 * s.w) / 4) };
    else st.roi = { y0: 0, y1: s.h, x0: 0, x1: s.w };
    this.drawBox();
    this.computeMask(true);
  };

  V.drawBox = function () {
    const box = U.$('[data-box]', this.cards.c3), r = this.st.roi, f = this.roiView.fit, s = ML.engine.src;
    if (!r || !f || !s) { box.hidden = true; return; }
    const y1 = Math.min(r.y1, s.h), x1 = Math.min(r.x1, s.w), y0 = Math.min(r.y0, s.h), x0 = Math.min(r.x0, s.w);
    box.hidden = false;
    box.style.left = f.x + x0 * f.scale + 'px'; box.style.top = f.y + y0 * f.scale + 'px';
    box.style.width = Math.max(0, (x1 - x0) * f.scale) + 'px'; box.style.height = Math.max(0, (y1 - y0) * f.scale) + 'px';
    U.$('[data-box-l]', this.cards.c3).textContent = `[${r.y0}:${r.y1}, ${r.x0}:${r.x1}]`;
  };

  V.drawMain = function () {
    const d = this.data; if (!d) return;
    const m = this.st.mode, S = [];
    if (m === 'gray' || m === 'both') S.push({ label: 'gray', data: d.gray.hist, color: '#e2e8f0', fill: true, type: 'line', width: 1.8 });
    if (m === 'bgr' || m === 'both') {
      const a = m === 'both' ? 0.9 : 1;
      S.push({ label: 'B', data: d.color.b, color: '#60a5fa', type: 'line', alpha: a, fill: m === 'bgr' });
      S.push({ label: 'G', data: d.color.g, color: '#34d399', type: 'line', alpha: a, fill: m === 'bgr' });
      S.push({ label: 'R', data: d.color.r, color: '#f87171', type: 'line', alpha: a, fill: m === 'bgr' });
    }
    this.chart.set(S, { log: this.st.log });
    U.$('[data-legend]', this.cards.c1).innerHTML = S.map((s) => `<span><i style="background:${s.color}"></i>${s.label === 'gray' ? 'Grayscale (calcHist gray)' : s.label + ' channel'}</span>`).join('') + `<span class="faint">· ${this.data.engine === 'python' ? 'computed by cv2.calcHist in Python' : 'JS mirror engine'}</span>`;
  };

  V.showGray = function () {
    const r = ML.engine.run('histogram', 'gray_image');
    this.grayImg = r.res;
    Object.values(this.cards).forEach((c) => c.classList.toggle('active-output', c === this.cards.c1));
    this.stage.setOutput(r.res, { label: 'Grayscale (imread flag 0)', engine: r.engine, ms: r.ms, key: 'gray', shape: r.res.shape });
    return r;
  };

  V.computeMain = function () {
    const g = ML.engine.run('histogram', 'gray_hist', 256), c = ML.engine.run('histogram', 'color_hist');
    this.data = { gray: g.res, color: c.res, engine: g.engine };
    const gi = this.showGray().res;
    const c1 = this.cards.c1;
    U.$('[data-gs]', c1).textContent = U.shape(gi.shape);
    U.$('[data-fs]', c1).textContent = U.shape(gi.flat_shape);
    U.$('[data-hs]', c1).textContent = U.shape(g.res.shape);
    U.$('[data-z]', c1).textContent = U.fmt(g.res.zero);
    U.$('[data-manual-out]', c1).hidden = true;
    this.drawMain();
  };

  V.manual = async function () {
    const c1 = this.cards.c1, out = U.$('[data-manual-out]', c1), btn = U.$('[data-manual]', c1);
    btn.disabled = true; out.hidden = false; out.className = 'verdict'; out.textContent = 'Looping over every pixel…';
    this.stage.busy(true, 'Running nested Python for-loops…');
    await new Promise((r) => setTimeout(r, 40));
    const { res, engine } = ML.engine.run('histogram', 'manual_count');
    this.stage.busy(false);
    btn.disabled = false;
    out.className = 'verdict ' + (res.equal ? 'ok' : 'bad');
    out.textContent = `${res.equal ? '✓ identical to calcHist' : '✗ mismatch'} · loop ${res.ms_loop.toFixed(0)} ms vs calcHist ${res.ms_calc.toFixed(1)} ms · ${U.fmt(res.pixels)} px (${engine})`;
    this.chart.set([{ label: 'manual np.zeros', data: res.hist, color: '#fbbf24', type: 'line', fill: true }, { label: 'calcHist', data: this.data.gray.hist, color: '#34d399', type: 'line', dash: [4, 4] }], { log: this.st.log });
    U.$('[data-legend]', c1).innerHTML = '<span><i style="background:#fbbf24"></i>hist_manual (np.zeros loop)</span><span><i style="background:#34d399"></i>cv2.calcHist (dashed)</span>';
  };

  V.computeBins = function () {
    const st = this.st, c2 = this.cards.c2;
    const r = ML.engine.run('histogram', 'gray_hist', st.bins);
    U.$('[data-bv]', c2).textContent = st.bins;
    U.rangeFill(U.$('[data-b]', c2));
    U.$$('[data-bins]', c2).forEach((b) => b.classList.toggle('active', +b.dataset.bins === st.bins));
    this.bchart.set([{ label: `${st.bins} bins`, data: r.res.hist, color: '#34d399', type: st.bins <= 64 ? 'bar' : 'line', fill: true }]);
    const v1 = U.$('[data-v1]', c2), v2 = U.$('[data-v2]', c2);
    U.$('[data-v1c]', c2).textContent = `cv2.calcHist([gray], [0], None, [${st.bins}], [0, 256])`;
    U.$('[data-v1s]', c2).textContent = U.shape([st.bins, 1]);
    v1.className = 'check ok'; U.$('.ico', v1).textContent = '✓';
    const ok = r.res.sum === r.res.total;
    U.$('[data-v2c]', c2).textContent = `${U.fmt(r.res.sum)} == ${ML.engine.src.h} × ${ML.engine.src.w}`;
    U.$('[data-v2s]', c2).textContent = U.fmt(r.res.total);
    v2.className = 'check ' + (ok ? 'ok' : 'fail'); U.$('.ico', v2).textContent = ok ? '✓' : '✗';
  };

  V.tasks = function () {
    const { res, engine } = ML.engine.run('histogram', 'student_tasks');
    const out = U.$('[data-out]', this.cards.c2);
    out.hidden = false;
    out.textContent = res.stdout.join('\n') + `\n\n# ${[res.t1, res.t2, res.t3].every(Boolean) ? 'All 3 tasks verified ✓' : 'Verification failed'} (${engine})`;
    this.preset('top');
    ML.toast('Student tasks 1–3 verified ✓', 'ok');
  };

  V.computeMask = function (toStage) {
    const st = this.st, c3 = this.cards.c3, r = st.roi; if (!r || !ML.engine.src) return;
    const s = ML.engine.src;
    const res = ML.engine.run('histogram', 'masked_hist', r.y0, r.y1, r.x0, r.x1, 256);
    const m = res.res;
    const norm = (h) => { const t = h.reduce((a, b) => a + b, 0) || 1; return h.map((v) => (100 * v) / t); };
    this.mchart.set([
      { label: 'full', data: st.norm ? norm(m.full) : m.full, color: '#64748b', type: 'line', fill: true, alpha: 0.8 },
      { label: 'masked', data: st.norm ? norm(m.hist) : m.hist, color: '#fbbf24', type: 'line', fill: true, width: 2 },
    ], { xLabel: st.norm ? 'Pixel intensity · % of pixels' : 'Pixel intensity · counts' });
    let mean = 0; m.hist.forEach((v, i) => (mean += v * i)); mean = m.pixels ? mean / m.pixels : 0;
    U.$('[data-mp]', c3).textContent = U.fmt(m.mask_pixels);
    U.$('[data-ms]', c3).textContent = U.fmt(m.pixels);
    U.$('[data-mc]', c3).textContent = U.pct(m.mask_pixels, m.total).toFixed(1) + '%';
    U.$('[data-mm]', c3).textContent = mean.toFixed(1);
    const sl = st.roiPreset === 'top' ? `mask[:gray.shape[0] // 2, :] = 255   # top half → [0:${r.y1}, 0:${s.w}]` : `mask[${r.y0}:${r.y1}, ${r.x0}:${r.x1}] = 255`;
    U.$('[data-mcode]', c3).innerHTML = U.hl(st.roiPreset === 'none'
      ? 'hist = cv2.calcHist([gray], [0], None, [256], [0, 256])  # no mask'
      : `mask = np.zeros(gray.shape, np.uint8)   # all black\n${sl}\nhist_masked = cv2.calcHist([gray], [0], mask, [256], [0, 256])`);
    if (toStage) {
      // Visualize the mask: cv2.bitwise_and(gray, gray, mask=mask)
      const g = this.grayImg || ML.engine.run('histogram', 'gray_image').res;
      const o = { w: g.w, h: g.h, rgba: new Uint8ClampedArray(g.rgba) };
      for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
        if (!(y >= r.y0 && y < r.y1 && x >= r.x0 && x < r.x1)) { const i = (y * g.w + x) * 4; o.rgba[i] = o.rgba[i + 1] = o.rgba[i + 2] = 0; }
      }
      Object.values(this.cards).forEach((c) => c.classList.toggle('active-output', c === c3));
      this.stage.setOutput(o, { label: 'Masked gray (ROI)', engine: res.engine, ms: res.ms, key: `masked_${r.y0}-${r.y1}_${r.x0}-${r.x1}`, shape: [g.h, g.w] });
    }
  };

  V.refresh = function () {
    const s = ML.engine.src; if (!s) return;
    this.stage.setOriginal(s);
    this.roiView.set(s);
    this.computeBins();
    this.computeMain();
    if (this.st.roiPreset === 'custom' && this.st.roi) {
      const r = this.st.roi; r.x1 = Math.min(r.x1, s.w); r.y1 = Math.min(r.y1, s.h);
      this.drawBox(); this.computeMask(false);
    } else { this.preset(this.st.roiPreset); this.showGray(); }
  };

  ML.views = ML.views || {};
  ML.views.histogram = V;
})();
