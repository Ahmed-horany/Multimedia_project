/* ==========================================================================
   Feature 3 — CMY & CMYK Color Converter (session06_color_models.py)
   ========================================================================== */
(function () {
  'use strict';
  const ML = (window.ML = window.ML || {});
  const U = ML.U;
  const INK = [['C', 'Cyan', '#22d3ee'], ['M', 'Magenta', '#e879f9'], ['Y', 'Yellow', '#facc15'], ['K', 'Black (Key)', '#94a3b8']];

  const V = {
    id: 'cmyk',
    title: 'CMY & CMYK Color Converter',
    eyebrow: 'Laboratory 03 · Subtractive color models',
    st: { active: 'cmy', plate: 'c' },
  };

  V.mount = function (sec) {
    this.stage = new ML.CompareStage(sec, { view: 'cmyk', outLabel: 'CMY negative' });
    const grid = U.html('<div class="grid grid-3"></div>');
    sec.appendChild(grid);

    /* ---- Card 1: CMY ---- */
    const c1 = ML.card({ num: '01', title: 'Subtractive CMY Model', sub: 'Normalize to [0.0, 1.0] then complement each channel: ink = 1.0 − light.', cls: 'span-3' });
    U.$('.card-body', c1).appendChild(U.html(`<div class="grid grid-3" style="gap:16px">
      <div class="frame h-260"><canvas data-o></canvas><span class="tag">Original Image (RGB)</span></div>
      <div class="frame h-260" data-cmy style="cursor:pointer"><canvas></canvas><span class="tag">CMY Image (Negative of RGB)</span><span class="dims" data-cshape></span></div>
      <div class="stack">
        <div class="formula">C = 1.0 − <span class="hl">R</span> &nbsp;<span class="faint">cyan absorbs red</span></div>
        <div class="formula">M = 1.0 − <span class="hl">G</span> &nbsp;<span class="faint">magenta absorbs green</span></div>
        <div class="formula">Y = 1.0 − <span class="hl">B</span> &nbsp;<span class="faint">yellow absorbs blue</span></div>
        <div class="ink-bars" data-cmy-bars></div>
        <button class="btn" data-show-cmy>Show CMY on stage</button>
      </div></div>
      <pre class="code">${U.hl("bgr_normalized = bgr_image / 255.0\nB, G, R = cv2.split(bgr_normalized)\nC = 1.0 - R;  M = 1.0 - G;  Y = 1.0 - B\ncmy_image = cv2.merge([C, M, Y])\ncmy_uint8 = np.round(cmy_image * 255.0).astype(np.uint8)  # plt reads as RGB → negative")}</pre>`));
    grid.appendChild(c1);

    /* ---- Card 2: CMYK plates ---- */
    const c2 = ML.card({ num: '02', title: 'CMYK 4-Channel Ink Separation', sub: 'K = 1 − max(R, G, B); C, M, Y are rescaled by (1 − K) with a 1e-10 epsilon guard. Plates use inverted grayscale (gray_r): darker = more ink. Click a plate to send it to the stage.', cls: 'span-3', badge: 'on stage' });
    U.$('.card-body', c2).appendChild(U.html(`<div class="stack">
      <div class="plates" data-plates>
        ${INK.map(([k, n]) => `<div class="plate" data-p="${k.toLowerCase()}"><div class="frame"><canvas></canvas></div><div class="lbl">${n} (${k})<em data-pm="${k.toLowerCase()}">—</em></div></div>`).join('')}
        <div class="plate recon" data-p="rec"><div class="frame"><canvas></canvas></div><div class="lbl">Reconstructed RGB<em data-err>—</em></div></div>
      </div>
      <div class="grid grid-2" style="gap:16px">
        <pre class="code">${U.hl("k = 1.0 - np.maximum(np.maximum(r, g), b)\neps = 1e-10   # guard: pure black → 1 - K = 0\nc = (1.0 - r - k) / (1.0 - k + eps)\nm = (1.0 - g - k) / (1.0 - k + eps)\ny = (1.0 - b - k) / (1.0 - k + eps)\ncmyk_image = cv2.merge([c, m, y, k])        # (H, W, 4)\n# Reconstructed RGB = 255 * (1 - C) * (1 - K)")}</pre>
        <div class="stack">
          <div class="stat-grid">
            <div class="stat"><div class="k">cmyk_image.shape</div><div class="v mint" data-kshape>—</div></div>
            <div class="stat"><div class="k">Max recon. error</div><div class="v amber" data-kerr>—</div></div>
            <div class="stat"><div class="k">Mean error</div><div class="v" data-kmean>—</div></div>
          </div>
          <div class="verdict ok" data-kverdict>—</div>
          <div class="row">
            <button class="btn sm" data-trap title="What plt.imshow does with a 4-channel array">Preview trap: imshow(cmyk) as RGBA</button>
            <span data-mpl-slot></span>
          </div>
        </div>
      </div></div>`));
    grid.appendChild(c2);
    U.$('[data-mpl-slot]', c2).appendChild(ML.mplButton('Figure: ink separations', 'fig_cmyk'));

    /* ---- Card 3: Eyedropper & benchmarks ---- */
    const c3 = ML.card({ num: '03', title: 'Live Single-Pixel Eyedropper &amp; Benchmark Tester', sub: 'Hover the image to run <span class="mono">rgb_to_cmyk(r, g, b)</span> on that pixel, or test the script\'s benchmark colors.', cls: 'span-3', badge: 'live' });
    U.$('.card-body', c3).appendChild(U.html(`<div class="grid grid-3" style="gap:18px">
      <div class="frame h-300 crosshair" data-eye><canvas></canvas><span class="tag">hover · click to pin</span></div>
      <div class="stack">
        <div class="pixel-readout"><div class="swatch-big" data-sw></div>
          <div class="stack" style="gap:6px"><div class="mono faint" data-epos>—</div>
            <div class="bgr-vals"><span class="chip">R <b data-er style="color:#f87171">—</b></span><span class="chip">G <b data-eg>—</b></span><span class="chip">B <b data-eb style="color:#60a5fa">—</b></span></div></div></div>
        <div class="ink-bars" data-ink>${INK.map(([k, n, c]) => `<div class="ink" style="--c:${c}"><span>${n.split(' ')[0]} ${k}</span><div class="tr"><i data-bar="${k}"></i></div><b data-val="${k}">0.00</b></div>`).join('')}</div>
        <div class="mono formula" data-ecall>rgb_to_cmyk(—)</div>
        <label class="row faint" style="gap:8px">Custom color <input type="color" value="#10b981" data-pick style="width:44px;height:28px;border:0;background:none;cursor:pointer"></label>
      </div>
      <div class="stack">
        <div class="bench" data-bench></div>
        <table class="data"><thead><tr><th>Color</th><th>C</th><th>M</th><th>Y</th><th>K</th></tr></thead><tbody data-btable></tbody></table>
        <pre class="code console" data-bout style="font-size:10.5px"></pre>
      </div></div>`));
    grid.appendChild(c3);

    this.cards = { c1, c2, c3 };
    this.vOrig = new ML.ImageView(U.$('[data-o]', c1).parentElement);
    this.vCmy = new ML.ImageView(U.$('[data-cmy]', c1));
    this.plates = {};
    U.$$('[data-p]', c2).forEach((p) => (this.plates[p.dataset.p] = new ML.ImageView(U.$('.frame', p))));
    this.eye = new ML.ImageView(U.$('[data-eye]', c3), {
      lens: true,
      onHover: (p) => { if (p) this.probe(p.x, p.y); },
      onClick: (p) => { this.pinned = p; ML.toast(`Pinned pixel (${p.x}, ${p.y})`); },
      onLeave: () => { if (this.pinned) this.probe(this.pinned.x, this.pinned.y); },
    });
    this.bind();
  };

  V.bind = function () {
    const { c1, c2, c3 } = this.cards;
    U.$('[data-show-cmy]', c1).addEventListener('click', () => this.show('cmy'));
    U.$('[data-cmy]', c1).addEventListener('click', () => this.show('cmy'));
    U.$$('[data-p]', c2).forEach((p) => p.addEventListener('click', () => { this.st.plate = p.dataset.p; this.show('plate'); }));
    U.$('[data-trap]', c2).addEventListener('click', () => this.show('trap'));
    U.$('[data-pick]', c3).addEventListener('input', (e) => {
      const n = parseInt(e.target.value.slice(1), 16);
      this.readout([(n >> 16) & 255, (n >> 8) & 255, n & 255], 'custom color');
    });
  };

  V.readout = function (rgb, where, cmykIn, engine) {
    const c3 = this.cards.c3;
    const cmyk = cmykIn || ML.engine.run('color_models', 'rgb_to_cmyk', ...rgb).res;
    U.$('[data-sw]', c3).style.background = `rgb(${rgb.join(',')})`;
    U.$('[data-er]', c3).textContent = rgb[0]; U.$('[data-eg]', c3).textContent = rgb[1]; U.$('[data-eb]', c3).textContent = rgb[2];
    U.$('[data-epos]', c3).textContent = where;
    INK.forEach(([k], i) => {
      U.$(`[data-bar="${k}"]`, c3).style.width = U.clamp(cmyk[i], 0, 1) * 100 + '%';
      U.$(`[data-val="${k}"]`, c3).textContent = cmyk[i].toFixed(2);
    });
    U.$('[data-ecall]', c3).textContent = `rgb_to_cmyk(${rgb.join(', ')}) → (${cmyk.map((v) => v.toFixed(2)).join(', ')})${engine ? '  · ' + engine : ''}`;
  };

  V.probe = function (x, y) {
    const r = ML.engine.run('color_models', 'pixel_cmyk', x, y);
    this.readout(r.res.rgb, `pixel (x=${r.res.x}, y=${r.res.y})`, r.res.cmyk, r.engine === 'python' ? 'Python' : 'JS');
  };

  V.bench = function () {
    const c3 = this.cards.c3, { res, engine } = ML.engine.run('color_models', 'benchmarks');
    const wrap = U.$('[data-bench]', c3); wrap.innerHTML = '';
    res.rows.forEach((row, i) => {
      const b = U.html(`<button title="${row.name}"><span class="sw" style="background:rgb(${row.rgb.join(',')})"></span>${row.name.replace('Pure ', '')}</button>`);
      b.addEventListener('click', () => {
        U.$$('button', wrap).forEach((x) => x.classList.toggle('active', x === b));
        U.$$('tr', U.$('[data-btable]', c3)).forEach((tr, j) => tr.classList.toggle('hl', j === i));
        this.readout(row.rgb, `${row.name} RGB(${row.rgb.join(', ')})`, row.cmyk, engine === 'python' ? 'Python' : 'JS');
      });
      wrap.appendChild(b);
    });
    U.$('[data-btable]', c3).innerHTML = res.rows.map((r) => `<tr><td>${r.name}</td>${r.cmyk.map((v) => `<td>${v.toFixed(2)}</td>`).join('')}</tr>`).join('');
    U.$('[data-bout]', c3).textContent = res.stdout.join('\n');
  };

  V.compute = function () {
    const E = ML.engine, c1 = this.cards.c1, c2 = this.cards.c2;
    const a = E.run('color_models', 'cmy'); this.cmy = a;
    this.vCmy.set(a.res);
    U.$('[data-cshape]', c1).textContent = 'cmy_image.shape ' + U.shape(a.res.shape);
    U.$('[data-cmy-bars]', c1).innerHTML = INK.slice(0, 3).map(([k, n, c], i) => `<div class="ink" style="--c:${c}"><span>mean ${k}</span><div class="tr"><i style="width:${a.res.means[i] * 100}%"></i></div><b>${a.res.means[i].toFixed(2)}</b></div>`).join('');

    const b = E.run('color_models', 'cmyk'); this.cmyk = b;
    ['c', 'm', 'y', 'k'].forEach((k) => { this.plates[k].set(b.res.plates[k]); U.$(`[data-pm="${k}"]`, c2).textContent = 'ink ' + (b.res.plates[k].mean * 100).toFixed(0) + '%'; });
    this.plates.rec.set(b.res.reconstructed);
    U.$('[data-err]', c2).textContent = 'Δmax ' + b.res.max_err;
    U.$('[data-kshape]', c2).textContent = U.shape(b.res.shape);
    U.$('[data-kerr]', c2).textContent = b.res.max_err;
    U.$('[data-kmean]', c2).textContent = b.res.mean_err.toFixed(4);
    const v = U.$('[data-kverdict]', c2);
    v.className = 'verdict ' + (b.res.max_err <= 1 ? 'ok' : 'bad');
    v.textContent = b.res.max_err <= 1 ? '✓ Reconstructed RGB matches the original (lossless round-trip)' : `Round-trip error up to ${b.res.max_err} levels`;
  };

  V.show = function (what) {
    this.st.active = what;
    const { c1, c2 } = this.cards;
    let img, label, key, shape, r;
    if (what === 'cmy') { r = this.cmy; img = r.res; label = 'CMY negative'; key = 'cmy'; shape = r.res.shape; }
    else if (what === 'plate') {
      r = this.cmyk; const p = this.st.plate;
      img = p === 'rec' ? r.res.reconstructed : r.res.plates[p];
      label = p === 'rec' ? 'Reconstructed RGB' : { c: 'Cyan plate', m: 'Magenta plate', y: 'Yellow plate', k: 'Black (K) plate' }[p];
      key = p === 'rec' ? 'reconstructed' : 'plate_' + p; shape = p === 'rec' ? [img.h, img.w, 3] : [img.h, img.w];
    } else if (what === 'trap') {
      r = this.cmyk; const P = r.res.plates, n = P.c.w * P.c.h;
      img = { w: P.c.w, h: P.c.h, rgba: new Uint8ClampedArray(n * 4) };
      for (let i = 0; i < n * 4; i += 4) { img.rgba[i] = 255 - P.c.rgba[i]; img.rgba[i + 1] = 255 - P.m.rgba[i]; img.rgba[i + 2] = 255 - P.y.rgba[i]; img.rgba[i + 3] = 255 - P.k.rgba[i]; }
      label = 'plt.imshow(cmyk) → RGBA trap'; key = 'cmyk_as_rgba_trap'; shape = r.res.shape;
      ML.toast('This is the "preview trap": the K channel is treated as Alpha, so dark areas turn transparent.');
    }
    U.$$('[data-p]', c2).forEach((p) => p.classList.toggle('sel', what === 'plate' && p.dataset.p === this.st.plate));
    c1.classList.toggle('active-output', what === 'cmy');
    c2.classList.toggle('active-output', what !== 'cmy');
    this.stage.setOutput(img, { label, engine: r.engine, ms: r.ms, key, shape });
  };

  V.refresh = function () {
    const s = ML.engine.src; if (!s) return;
    this.stage.setOriginal(s);
    this.vOrig.set(s);
    this.eye.set(s);
    this.compute();
    this.bench();
    this.pinned = null;
    this.probe(Math.floor(s.w / 2), Math.floor(s.h / 2));
    this.show(this.st.active === 'trap' ? 'plate' : this.st.active);
  };

  ML.views = ML.views || {};
  ML.views.cmyk = V;
})();
