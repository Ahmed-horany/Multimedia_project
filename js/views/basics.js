/* ==========================================================================
   Feature 1 — Image Basics & Transforms (session04_digital_images.py)
   ========================================================================== */
(function () {
  'use strict';
  const ML = (window.ML = window.ML || {});
  const U = ML.U;

  const V = {
    id: 'basics',
    title: 'Image Basics & Transforms',
    eyebrow: 'Laboratory 01 · NumPy arrays & OpenCV',
    st: { T: 127, rw: 300, rh: 300, lock: false, rot: 90, ch: { r: true, g: true, b: true }, px: { x: 0, y: 0 }, active: 'threshold' },
    out: {},
  };

  V.mount = function (sec) {
    this.sec = sec;
    this.stage = new ML.CompareStage(sec, { view: 'basics', outLabel: 'Binary (T=127)' });
    const grid = U.html('<div class="grid grid-3"></div>');
    sec.appendChild(grid);

    /* ---- Card 1: NumPy array & pixel inspector ---- */
    const c1 = ML.card({ num: '01', title: 'NumPy Array &amp; Pixel Inspector', sub: 'An image is a 3D NumPy array <span class="mono">(Height, Width, Channels)</span> in BGR order. Hover or click any pixel.', cls: 'span-2' });
    U.$('.card-body', c1).appendChild(U.html(`
      <div class="grid grid-2" style="gap:16px">
        <div class="frame h-300 crosshair" data-insp><canvas></canvas><span class="tag">click to inspect · hover to preview</span><div class="marker" data-marker hidden></div></div>
        <div class="stack">
          <div class="row">
            <span class="chip">img.shape = <b data-shape>—</b></span>
            <span class="chip">dtype <b>uint8</b></span>
          </div>
          <div class="stat-grid">
            <div class="stat"><div class="k">Height (rows)</div><div class="v mint" data-h>—</div></div>
            <div class="stat"><div class="k">Width (cols)</div><div class="v mint" data-w>—</div></div>
            <div class="stat"><div class="k">Channels</div><div class="v amber">3</div></div>
          </div>
          <div class="pixel-readout">
            <div class="swatch-big" data-swatch></div>
            <div class="stack" style="gap:6px">
              <div class="mono faint" data-pos>img[0][0]</div>
              <div class="bgr-vals">
                <span class="chip" style="border-color:rgba(96,165,250,.4)">B <b data-b style="color:#60a5fa">—</b></span>
                <span class="chip" style="border-color:rgba(52,211,153,.4)">G <b data-g>—</b></span>
                <span class="chip" style="border-color:rgba(248,113,113,.4)">R <b data-r style="color:#f87171">—</b></span>
              </div>
            </div>
          </div>
          <div class="row">
            <label class="field" style="width:84px">X (col)<input class="input" type="number" min="0" value="0" data-x></label>
            <label class="field" style="width:84px">Y (row)<input class="input" type="number" min="0" value="0" data-y></label>
            <button class="btn sm" data-go style="align-self:flex-end">Inspect</button>
            <button class="btn sm ghost" data-origin style="align-self:flex-end">img[0][0]</button>
          </div>
          <div>
            <div class="faint" style="margin-bottom:6px">Toggle channels (sent to stage)</div>
            <div class="row">
              <label class="chan-toggle" style="--c:#f87171"><input type="checkbox" checked data-ch="r"><span class="sw"></span>R</label>
              <label class="chan-toggle" style="--c:#34d399"><input type="checkbox" checked data-ch="g"><span class="sw"></span>G</label>
              <label class="chan-toggle" style="--c:#60a5fa"><input type="checkbox" checked data-ch="b"><span class="sw"></span>B</label>
            </div>
          </div>
        </div>
      </div>
      <pre class="code">${U.hl("img = cv2.imread(image_path)\nprint('img.shape :', img.shape)   # (H, W, 3) BGR\nprint('img[0][0] :', img[0][0])   # [B, G, R] of the top-left pixel")}</pre>`));
    grid.appendChild(c1);

    /* ---- Card 2: Grayscale ---- */
    const c2 = ML.card({ num: '02', title: 'Grayscale Conversion', sub: '3 channels collapse into one luminance channel.' });
    U.$('.card-body', c2).appendChild(U.html(`<div class="stack">
      <div class="frame h-180" data-gray><canvas></canvas><span class="tag">cmap='gray'</span></div>
      <div class="row"><span class="chip">gray.shape = <b data-gshape>—</b></span><span class="chip amber">mean <b data-gmean>—</b></span></div>
      <div class="formula">Y = <span class="hl">0.299</span>·R + <span class="hl">0.587</span>·G + <span class="hl">0.114</span>·B</div>
      <pre class="code">${U.hl('gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)\nprint(gray.shape)  # (H, W)')}</pre>
      <button class="btn" data-show-gray>Show on compare stage</button></div>`));
    grid.appendChild(c2);

    /* ---- Card 3: Binary threshold ---- */
    const c3 = ML.card({ num: '03', title: 'Binary Thresholding', sub: 'Pixels above T become 255 (white), the rest 0 (black).' });
    U.$('.card-body', c3).appendChild(U.html(`<div class="stack">
      <div class="slider-row"><input type="range" class="range" min="0" max="255" value="127" data-t aria-label="Threshold T"><span class="big-value" data-tval>127</span></div>
      <div class="row"><span class="faint">Presets</span><button class="btn sm" data-tp="100">T = 100</button><button class="btn sm active" data-tp="127">T = 127</button></div>
      <div class="frame h-180" data-bin><canvas></canvas><span class="tag" data-btag>THRESH_BINARY</span></div>
      <div class="bar-split" data-bar><div class="w" data-wp>white</div><div class="b" data-bp>black</div></div>
      <pre class="code" data-tcode></pre></div>`));
    grid.appendChild(c3);

    /* ---- Card 4: Resize ---- */
    const c4 = ML.card({ num: '04', title: 'Spatial Resizing', sub: '<span class="mono">cv2.resize</span> takes <b>(Width, Height)</b> — the result shape is (Height, Width, 3).' });
    U.$('.card-body', c4).appendChild(U.html(`<div class="stack">
      <div class="row">
        <label class="field" style="flex:1">Width<input class="input" type="number" min="1" max="4096" value="300" data-rw></label>
        <span style="align-self:flex-end;padding-bottom:8px" class="faint">×</span>
        <label class="field" style="flex:1">Height<input class="input" type="number" min="1" max="4096" value="300" data-rh></label>
      </div>
      <div class="row between">
        <label class="toggle"><input type="checkbox" data-lock><span class="track"></span>Lock aspect ratio</label>
        <div class="row"><button class="btn sm active" data-rp="300">300×300</button><button class="btn sm" data-rp="150">150×150</button></div>
      </div>
      <div class="frame h-180" data-rs><canvas></canvas><span class="tag">native pixels</span><span class="dims" data-rdims></span></div>
      <div class="row"><span class="chip">img.shape <b data-rfrom>—</b></span><span class="faint">→</span><span class="chip amber">resized.shape <b data-rto>—</b></span></div>
      <pre class="code" data-rcode></pre></div>`));
    grid.appendChild(c4);

    /* ---- Card 5: Rotation ---- */
    const c5 = ML.card({ num: '05', title: 'Orthogonal Rotation', sub: '90° and 270° rotations swap Height ↔ Width.' });
    U.$('.card-body', c5).appendChild(U.html(`<div class="stack">
      <div class="rot-btns">
        <button class="btn" data-rot="0">0°<small>original</small></button>
        <button class="btn active" data-rot="90">90° CW<small>ROTATE_90_CLOCKWISE</small></button>
        <button class="btn" data-rot="180">180°<small>ROTATE_180</small></button>
        <button class="btn" data-rot="270">270° CCW<small>…_COUNTERCLOCKWISE</small></button>
      </div>
      <div class="frame h-180" data-rot-view><canvas></canvas></div>
      <div class="row"><span class="chip">(H, W) <b data-rotfrom>—</b></span><span class="faint">→</span><span class="chip amber">rotated <b data-rotto>—</b></span></div>
      <pre class="code" data-rotcode></pre></div>`));
    grid.appendChild(c5);

    /* ---- Card 6: Student lab tasks ---- */
    const c6 = ML.card({ num: '06', title: 'Student Lab Tasks Verifier', sub: 'Runs §7 of the script: threshold at 100, resize to (150, 150), rotate 180°, then verifies every shape.', cls: 'span-3', badge: 'verified' });
    U.$('.card-body', c6).appendChild(U.html(`<div class="grid grid-3" style="gap:16px">
      <div class="stack span-2">
        <div class="row" data-task-btns>
          <button class="btn primary" data-run-all><svg viewBox="0 0 24 24"><path d="M6 4l14 8-14 8z"/></svg>Run all tasks</button>
          <button class="btn sm" data-run="0">Task 1 · T=100</button>
          <button class="btn sm" data-run="1">Task 2 · (150,150)</button>
          <button class="btn sm" data-run="2">Task 3 · 180°</button>
        </div>
        <div class="check-list" data-checks></div>
        <pre class="code console" data-stdout>Press “Run all tasks”…</pre>
      </div>
      <div class="stack">
        <div class="frame h-180" data-tb><canvas></canvas><span class="tag">binary_100</span></div>
        <div class="grid grid-2" style="gap:10px">
          <div class="frame h-180" data-tr><canvas></canvas><span class="tag">task_resized</span></div>
          <div class="frame h-180" data-tt><canvas></canvas><span class="tag">task_rotated</span></div>
        </div>
        <div class="row" data-mpl-slot></div>
      </div></div>`));
    grid.appendChild(c6);
    U.$('[data-mpl-slot]', c6).appendChild(ML.mplButton('Figure: Original · Gray · Binary', 'fig_basics', () => [this.st.T]));

    this.cards = { c1, c2, c3, c4, c5, c6 };
    this.views = {
      insp: new ML.ImageView(U.$('[data-insp]', c1), {
        lens: true,
        onHover: (p) => { if (p) this.readPixel(p.x, p.y, false); },
        onLeave: () => this.readPixel(this.st.px.x, this.st.px.y, true),
        onClick: (p) => { this.st.px = p; this.readPixel(p.x, p.y, true); },
      }),
      gray: new ML.ImageView(U.$('[data-gray]', c2)),
      bin: new ML.ImageView(U.$('[data-bin]', c3)),
      rs: new ML.ImageView(U.$('[data-rs]', c4)),
      rot: new ML.ImageView(U.$('[data-rot-view]', c5)),
      tb: new ML.ImageView(U.$('[data-tb]', c6)),
      tr: new ML.ImageView(U.$('[data-tr]', c6)),
      tt: new ML.ImageView(U.$('[data-tt]', c6)),
    };
    this.views.insp.after = () => this.placeMarker();
    this.bind();
  };

  V.bind = function () {
    const { c1, c2, c3, c4, c5, c6 } = this.cards, st = this.st;

    // Inspector
    const goXY = () => { st.px = { x: +U.$('[data-x]', c1).value || 0, y: +U.$('[data-y]', c1).value || 0 }; this.readPixel(st.px.x, st.px.y, true); };
    U.$('[data-go]', c1).addEventListener('click', goXY);
    U.$$('[data-x],[data-y]', c1).forEach((i) => i.addEventListener('keydown', (e) => e.key === 'Enter' && goXY()));
    U.$('[data-origin]', c1).addEventListener('click', () => { st.px = { x: 0, y: 0 }; this.readPixel(0, 0, true); });
    U.$$('[data-ch]', c1).forEach((cb) => cb.addEventListener('change', () => { st.ch[cb.dataset.ch] = cb.checked; this.show('channels'); }));

    // Grayscale
    U.$('[data-show-gray]', c2).addEventListener('click', () => this.show('gray'));
    U.$('[data-gray]', c2).addEventListener('click', () => this.show('gray'));

    // Threshold
    const t = U.$('[data-t]', c3);
    const runT = U.rafThrottle(() => this.compute('threshold', true));
    t.addEventListener('input', () => { st.T = +t.value; this.syncT(); runT(); });
    U.$$('[data-tp]', c3).forEach((b) => b.addEventListener('click', () => { st.T = +b.dataset.tp; t.value = st.T; this.syncT(); this.compute('threshold', true); }));

    // Resize
    const rw = U.$('[data-rw]', c4), rh = U.$('[data-rh]', c4), lock = U.$('[data-lock]', c4);
    const runR = U.debounce(() => this.compute('resize', true), 60);
    const ratio = () => (ML.engine.src ? ML.engine.src.h / ML.engine.src.w : 1);
    rw.addEventListener('input', () => { st.rw = U.clamp(+rw.value || 1, 1, 4096); if (st.lock) { st.rh = Math.max(1, Math.round(st.rw * ratio())); rh.value = st.rh; } this.syncRP(); runR(); });
    rh.addEventListener('input', () => { st.rh = U.clamp(+rh.value || 1, 1, 4096); if (st.lock) { st.rw = Math.max(1, Math.round(st.rh / ratio())); rw.value = st.rw; } this.syncRP(); runR(); });
    lock.addEventListener('change', () => { st.lock = lock.checked; if (st.lock) { st.rh = Math.max(1, Math.round(st.rw * ratio())); rh.value = st.rh; this.syncRP(); this.compute('resize', true); } });
    U.$$('[data-rp]', c4).forEach((b) => b.addEventListener('click', () => {
      st.rw = st.rh = +b.dataset.rp; rw.value = rh.value = st.rw; st.lock = false; lock.checked = false; this.syncRP(); this.compute('resize', true);
    }));

    // Rotation
    U.$$('[data-rot]', c5).forEach((b) => b.addEventListener('click', () => {
      st.rot = +b.dataset.rot; U.$$('[data-rot]', c5).forEach((x) => x.classList.toggle('active', x === b)); this.compute('rotate', true);
    }));

    // Student tasks
    U.$('[data-run-all]', c6).addEventListener('click', () => this.runTasks([0, 1, 2]));
    U.$$('[data-run]', c6).forEach((b) => b.addEventListener('click', () => this.runTasks([+b.dataset.run])));
  };

  V.syncT = function () {
    const c3 = this.cards.c3, t = U.$('[data-t]', c3);
    U.$('[data-tval]', c3).textContent = this.st.T;
    U.rangeFill(t);
    U.$$('[data-tp]', c3).forEach((b) => b.classList.toggle('active', +b.dataset.tp === this.st.T));
    U.$('[data-tcode]', c3).innerHTML = U.hl(`_, binary = cv2.threshold(gray, ${this.st.T}, 255, cv2.THRESH_BINARY)`);
  };
  V.syncRP = function () {
    U.$$('[data-rp]', this.cards.c4).forEach((b) => b.classList.toggle('active', +b.dataset.rp === this.st.rw && +b.dataset.rp === this.st.rh));
  };

  /** Pixel inspector readout (Python img[y][x] when available). */
  V.readPixel = function (x, y, commit) {
    if (!ML.engine.src) return;
    const { res } = ML.engine.run('image_basics', 'pixel', x, y);
    const c1 = this.cards.c1, [b, g, r] = res.bgr;
    U.$('[data-b]', c1).textContent = b; U.$('[data-g]', c1).textContent = g; U.$('[data-r]', c1).textContent = r;
    U.$('[data-swatch]', c1).style.background = `rgb(${r},${g},${b})`;
    U.$('[data-pos]', c1).textContent = `img[${res.y}][${res.x}]  →  [${b}, ${g}, ${r}]${commit ? '' : '  (hover)'}`;
    if (commit) {
      U.$('[data-x]', c1).value = res.x; U.$('[data-y]', c1).value = res.y;
      this.st.px = { x: res.x, y: res.y };
      this.placeMarker();
    }
  };
  V.placeMarker = function () {
    const m = U.$('[data-marker]', this.cards.c1), pos = this.views.insp.toFrame(this.st.px.x, this.st.px.y);
    if (!pos) return;
    m.hidden = false; m.style.left = pos.left + 'px'; m.style.top = pos.top + 'px';
  };

  /** Compute one operation; if `show`, also push it to the compare stage. */
  V.compute = function (op, show) {
    if (!ML.engine.src) return;
    const st = this.st, E = ML.engine;
    let r;
    if (op === 'gray') {
      r = E.run('image_basics', 'grayscale');
      this.views.gray.set(r.res);
      U.$('[data-gshape]', this.cards.c2).textContent = U.shape(r.res.shape);
      U.$('[data-gmean]', this.cards.c2).textContent = r.res.mean.toFixed(1);
      r.label = 'Grayscale'; r.key = 'grayscale';
    } else if (op === 'threshold') {
      r = E.run('image_basics', 'threshold', st.T);
      const c3 = this.cards.c3, wp = U.pct(r.res.white, r.res.total);
      this.views.bin.set(r.res);
      U.$('[data-wp]', c3).style.flexBasis = wp + '%'; U.$('[data-bp]', c3).style.flexBasis = 100 - wp + '%';
      U.$('[data-wp]', c3).textContent = `white ${wp.toFixed(1)}%`; U.$('[data-bp]', c3).textContent = `black ${(100 - wp).toFixed(1)}%`;
      U.$('[data-btag]', c3).textContent = `T=${st.T} · ${U.fmt(r.res.white)} white px`;
      r.label = `Binary (T=${st.T})`; r.key = `binary_T${st.T}`;
    } else if (op === 'resize') {
      r = E.run('image_basics', 'resize', st.rw, st.rh);
      const c4 = this.cards.c4;
      this.views.rs.set(r.res);
      U.$('[data-rto]', c4).textContent = U.shape(r.res.shape);
      U.$('[data-rdims]', c4).textContent = `${r.res.w}×${r.res.h}`;
      U.$('[data-rcode]', c4).innerHTML = U.hl(`resized = cv2.resize(img, (${st.rw}, ${st.rh}))  # (W, H)\nprint(resized.shape)  # (${st.rh}, ${st.rw}, 3)`);
      r.label = `Resized ${st.rw}×${st.rh}`; r.key = `resize_${st.rw}x${st.rh}`;
    } else if (op === 'rotate') {
      r = E.run('image_basics', 'rotate', st.rot);
      const c5 = this.cards.c5, s = E.src;
      this.views.rot.set(r.res);
      U.$('[data-rotfrom]', c5).textContent = `(${s.h}, ${s.w})`;
      U.$('[data-rotto]', c5).textContent = `(${r.res.shape[0]}, ${r.res.shape[1]})`;
      const code = { 0: '# no rotation\nrotated = img.copy()', 90: 'rotated = cv2.rotate(img, cv2.ROTATE_90_CLOCKWISE)', 180: 'rotated = cv2.rotate(img, cv2.ROTATE_180)', 270: 'rotated = cv2.rotate(img, cv2.ROTATE_90_COUNTERCLOCKWISE)' }[st.rot];
      U.$('[data-rotcode]', c5).innerHTML = U.hl(code);
      r.label = `Rotated ${st.rot}°`; r.key = `rotate_${st.rot}`;
    } else if (op === 'channels') {
      r = E.run('image_basics', 'channels', st.ch.r, st.ch.g, st.ch.b);
      const on = ['r', 'g', 'b'].filter((k) => st.ch[k]).map((k) => k.toUpperCase()).join('') || 'none';
      r.label = `Channels: ${on}`; r.key = `channels_${on}`;
      r.res.shape = [E.src.h, E.src.w, 3];
    }
    if (show) {
      st.active = op;
      const cardFor = { gray: 'c2', threshold: 'c3', resize: 'c4', rotate: 'c5', channels: 'c1' }[op];
      Object.entries(this.cards).forEach(([k, el]) => el.classList.toggle('active-output', k === cardFor));
      this.stage.setOutput(r.res, { label: r.label, engine: r.engine, ms: r.ms, key: r.key, shape: r.res.shape });
    }
    return r;
  };
  V.show = function (op) { this.compute(op, true); };

  V.runTasks = function (which) {
    if (!ML.engine.src) return;
    const c6 = this.cards.c6;
    const { res, engine, ms } = ML.engine.run('image_basics', 'student_tasks');
    const list = U.$('[data-checks]', c6);
    list.innerHTML = '';
    res.checks.forEach((c, i) => {
      const shown = which.includes(i);
      list.appendChild(U.html(`<div class="check ${shown ? (c.ok ? 'ok' : 'fail') : ''}">
        <span class="ico">${shown ? (c.ok ? '✓' : '✗') : i + 1}</span>
        <div><div class="t">${c.task}</div><div class="c">${c.code}</div></div>
        <div class="s">${shown ? U.shape(c.shape) + (c.ok ? ' ✓' : '') : '—'}</div></div>`));
    });
    U.$('[data-stdout]', c6).textContent = res.stdout.join('\n') + `\n\n# ${engine === 'python' ? 'executed in Python (Pyodide)' : 'JS mirror engine'} · ${ms.toFixed(1)} ms`;
    this.views.tb.set(res.binary); this.views.tr.set(res.resized); this.views.tt.set(res.rotated);
    const first = which[which.length - 1];
    const img = [res.binary, res.resized, res.rotated][first];
    Object.values(this.cards).forEach((el) => el.classList.toggle('active-output', el === c6));
    this.stage.setOutput(img, { label: ['binary_100', 'task_resized', 'task_rotated'][first], engine, ms, key: ['binary_100', 'task_resized', 'task_rotated'][first], shape: res.checks[first].shape });
    const ok = which.every((i) => res.checks[i].ok);
    ML.toast(ok ? `Verified ${which.length} task${which.length > 1 ? 's' : ''} ✓` : 'A task failed verification', ok ? 'ok' : 'err');
  };

  /** Called when a new image is loaded or the engine changes. */
  V.refresh = function () {
    const s = ML.engine.src; if (!s) return;
    const c1 = this.cards.c1, info = ML.engine.run('image_basics', 'info').res;
    U.$('[data-shape]', c1).textContent = U.shape(info.shape);
    U.$('[data-h]', c1).textContent = info.shape[0]; U.$('[data-w]', c1).textContent = info.shape[1];
    U.$('[data-x]', c1).max = s.w - 1; U.$('[data-y]', c1).max = s.h - 1;
    U.$('[data-rfrom]', this.cards.c4).textContent = U.shape(info.shape);
    this.st.px = { x: Math.min(this.st.px.x, s.w - 1), y: Math.min(this.st.px.y, s.h - 1) };
    this.views.insp.set(s);
    this.readPixel(this.st.px.x, this.st.px.y, true);
    this.stage.setOriginal(s);
    this.syncT();
    ['gray', 'threshold', 'resize', 'rotate'].forEach((op) => this.compute(op, false));
    this.compute(this.st.active, true);
  };

  ML.views = ML.views || {};
  ML.views.basics = V;
})();
