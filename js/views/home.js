/* ==========================================================================
   Home — hero with interactive preview, feature constellation, quick launch
   ========================================================================== */
(function () {
  'use strict';
  const ML = (window.ML = window.ML || {});
  const U = ML.U;

  ML.FEATURES = [
    { id: 'basics', glyph: '▦', title: 'Image Basics & Transforms', blurb: 'Inspect the NumPy array, convert to grayscale, threshold, resize and rotate.',
      ops: ['img.shape', 'COLOR_BGR2GRAY', 'THRESH_BINARY', 'cv2.resize', 'cv2.rotate'],
      icon: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 3v18"/>' },
    { id: 'histogram', glyph: '▥', title: 'Histogram Analyzer', blurb: 'Plot gray & BGR distributions, change bin resolution and mask regions of interest.',
      ops: ['cv2.calcHist', 'np.zeros', 'bins', 'mask'],
      icon: '<path d="M4 20V10M9 20V4M14 20v-8M19 20V7M2 20h20"/>' },
    { id: 'cmyk', glyph: '◐', title: 'CMY & CMYK Converter', blurb: 'Subtractive color: CMY negatives, K-channel ink plates and a live eyedropper.',
      ops: ['C = 1 − R', 'K = 1 − max', 'eps 1e-10', 'rgb_to_cmyk'],
      icon: '<circle cx="9" cy="9" r="5.5"/><circle cx="15" cy="9" r="5.5"/><circle cx="12" cy="14.5" r="5.5"/>' },
    { id: 'quantize', glyph: '▤', title: 'Bit-Depth Quantizer', blurb: 'Reduce 8-bit color to 5, 4, 3, 2 or 1 bit and compare levels and compression.',
      ops: ['np.linspace', 'np.digitize', '2**bits', 'np.vectorize'],
      icon: '<path d="M3 20h4v-4h4v-4h4V8h4V4h2"/>' },
  ];

  /* Tiny self-contained effect kernels for the hero preview */
  const FX = {
    gray(s, d) { for (let i = 0; i < s.length; i += 4) { const g = (s[i] * 9798 + s[i + 1] * 19235 + s[i + 2] * 3735 + 16384) >> 15; d[i] = d[i + 1] = d[i + 2] = g; d[i + 3] = 255; } },
    binary(s, d) { for (let i = 0; i < s.length; i += 4) { const g = (s[i] * 9798 + s[i + 1] * 19235 + s[i + 2] * 3735 + 16384) >> 15; d[i] = d[i + 1] = d[i + 2] = g > 127 ? 255 : 0; d[i + 3] = 255; } },
    cmy(s, d) { for (let i = 0; i < s.length; i += 4) { d[i] = 255 - s[i]; d[i + 1] = 255 - s[i + 1]; d[i + 2] = 255 - s[i + 2]; d[i + 3] = 255; } },
    q2(s, d) { const lv = [0, 85, 170, 255], f = (v) => lv[Math.min(3, Math.floor(v / 85))]; for (let i = 0; i < s.length; i += 4) { d[i] = f(s[i]); d[i + 1] = f(s[i + 1]); d[i + 2] = f(s[i + 2]); d[i + 3] = 255; } },
  };
  const FX_LABELS = { gray: 'Grayscale', binary: 'Binary T=127', cmy: 'CMY negative', q2: '2-bit quantized' };

  const V = { id: 'home' };

  V.mount = function (sec) {
    sec.appendChild(U.html(`<div>
      <div class="hero">
        <div class="glass hero-copy spot card">
          <p class="eyebrow">Multimedia Systems &amp; Programming · Image Studio</p>
          <h1>Real Python image processing, <span class="grad">right in your browser.</span></h1>
          <p class="lead">Upload any image and explore pixels, histograms, subtractive color and bit-depth — every result is computed by NumPy, OpenCV and Matplotlib running on WebAssembly. No server, no install.</p>
          <div class="hero-cta">
            <a class="btn primary magnetic" href="#basics"><svg viewBox="0 0 24 24"><path d="M6 4l14 8-14 8z"/></svg>Start exploring</a>
            <button class="btn magnetic" data-upload><svg viewBox="0 0 24 24"><path d="M12 16V4M6 10l6-6 6 6M4 20h16"/></svg>Upload your image</button>
          </div>
          <div class="hero-stats">
            <div><b>4</b><span>Laboratories</span></div>
            <div><b>17</b><span>Interactive cards</span></div>
            <div><b data-py-state>…</b><span>Python engine</span></div>
          </div>
        </div>
        <div class="glass card hero-preview spot">
          <div class="row between">
            <div class="preview-tabs" data-fx>${Object.keys(FX).map((k, i) => `<button class="btn sm ${i === 0 ? 'active' : ''}" data-k="${k}">${FX_LABELS[k]}</button>`).join('')}</div>
            <span class="faint">move across the image</span>
          </div>
          <div class="frame" data-hero-frame><canvas></canvas><span class="tag">Original</span><span class="tag right" data-fx-tag>Grayscale</span></div>
        </div>
      </div>

      <div class="section-title"><h2>Feature constellation</h2><p>Every lab orbits the same NumPy array — hover a node, click to launch.</p></div>
      <div class="glass card node-map-wrap spot">
        <div class="node-map-head"><h2>img → (H, W, 3)</h2><p>One image, four laboratories</p></div>
        <canvas data-map></canvas><div class="node-tip" data-tip></div>
      </div>

      <div class="section-title"><h2>Quick launch</h2><p>Each lab ships with the script's student tasks, auto-verified.</p></div>
      <div class="launch-grid" data-launch></div>
    </div>`));

    // Quick-launch cards
    const lg = U.$('[data-launch]', sec);
    ML.FEATURES.forEach((f, i) => {
      lg.appendChild(U.html(`<a class="card spot launch reveal" href="#${f.id}">
        <div class="row between"><span class="ico"><svg viewBox="0 0 24 24">${f.icon}</svg></span><span class="card-num">0${i + 1}</span></div>
        <h3>${f.title}</h3><p>${f.blurb}</p>
        <ul>${f.ops.map((o) => `<li>${o}</li>`).join('')}</ul>
        <span class="go">Launch lab <span>→</span></span></a>`));
    });

    U.$('[data-upload]', sec).addEventListener('click', () => { location.hash = '#basics'; setTimeout(() => document.getElementById('file-input').click(), 50); });

    new ML.FeatureMap(U.$('[data-map]', sec), U.$('[data-tip]', sec), ML.FEATURES, (id) => (location.hash = '#' + id));

    this.sec = sec;
    this.initPreview();
    ML.py.on((py) => {
      const el = U.$('[data-py-state]', sec);
      el.textContent = py.ready ? (py.mplReady ? 'Ready' : 'Live') : py.error ? 'JS' : Math.round(py.progress) + '%';
      el.style.color = py.ready ? 'var(--mint)' : 'var(--amber)';
    });
  };

  V.initPreview = function () {
    const sec = this.sec, frame = U.$('[data-hero-frame]', sec), cv = U.$('canvas', frame);
    const srcCanvas = ML.samples[0].make();
    const sctx = srcCanvas.getContext('2d');
    const sd = sctx.getImageData(0, 0, srcCanvas.width, srcCanvas.height);
    const src = { w: sd.width, h: sd.height, rgba: sd.data };
    const fxImgs = {};
    Object.keys(FX).forEach((k) => { const d = new Uint8ClampedArray(sd.data.length); FX[k](sd.data, d); fxImgs[k] = { w: sd.width, h: sd.height, rgba: d }; });
    let k = 'gray', split = 0.5, target = 0.5, hovering = false, t0 = performance.now();

    const draw = () => {
      const fit = U.drawFit(cv, src);
      if (!fit) return;
      const ctx = cv.getContext('2d');
      const sx = fit.x + fit.w * split;
      ctx.save(); ctx.beginPath(); ctx.rect(sx, 0, fit.cw - sx, fit.ch); ctx.clip();
      ctx.drawImage(U.bitmap(fxImgs[k]), fit.x, fit.y, fit.w, fit.h); ctx.restore();
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2; ctx.shadowColor = '#fbbf24'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.moveTo(sx, fit.y); ctx.lineTo(sx, fit.y + fit.h); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.fillStyle = '#0b1120'; ctx.beginPath(); ctx.arc(sx, fit.y + fit.h / 2, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    };
    const loop = (t) => {
      if (!frame.isConnected) return;
      if (frame.offsetParent !== null) {
        if (!hovering) target = 0.5 + Math.sin((t - t0) * 0.0006) * 0.32;
        split += (target - split) * 0.12;
        draw();
      }
      requestAnimationFrame(loop);
    };
    frame.addEventListener('pointermove', (e) => {
      const r = frame.getBoundingClientRect(), f = cv._fit; if (!f) return;
      hovering = true; target = U.clamp((e.clientX - r.left - f.x) / f.w, 0, 1);
    });
    frame.addEventListener('pointerleave', () => { hovering = false; t0 = performance.now() - Math.asin(U.clamp((split - 0.5) / 0.32, -1, 1)) / 0.0006; });
    U.$$('[data-k]', sec).forEach((b) => b.addEventListener('click', () => {
      k = b.dataset.k; U.$$('[data-k]', sec).forEach((x) => x.classList.toggle('active', x === b));
      U.$('[data-fx-tag]', sec).textContent = FX_LABELS[k];
    }));
    // Cycle effects automatically when untouched
    let userPicked = false;
    U.$$('[data-k]', sec).forEach((b) => b.addEventListener('click', () => (userPicked = true)));
    setInterval(() => {
      if (userPicked || hovering || frame.offsetParent === null) return;
      const keys = Object.keys(FX), next = keys[(keys.indexOf(k) + 1) % keys.length];
      U.$(`[data-k="${next}"]`, sec).click(); userPicked = false;
    }, 4200);
    requestAnimationFrame(loop);
  };

  V.refresh = function () {};

  ML.views = ML.views || {};
  ML.views.home = V;
})();
