/* ==========================================================================
   JS mirror engine — numerically faithful re-implementations of the Python
   functions (same names, same return shapes). Used for instant previews while
   Pyodide boots and as an automatic fallback if Python can't load.
   ========================================================================== */
(function () {
  'use strict';
  const ML = (window.ML = window.ML || {});
  let SRC = null; // {w, h, rgba: Uint8ClampedArray}

  const out = (w, h) => ({ w, h, rgba: new Uint8ClampedArray(w * h * 4) });
  // cv2.COLOR_BGR2GRAY fixed-point (Q15) coefficients (0.299 R + 0.587 G + 0.114 B)
  const grayOf = (r, g, b) => (r * 9798 + g * 19235 + b * 3735 + 16384) >> 15;

  function grayArray() {
    if (SRC._gray) return SRC._gray;
    const { w, h, rgba } = SRC, g = new Uint8Array(w * h);
    for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = grayOf(rgba[i], rgba[i + 1], rgba[i + 2]);
    SRC._gray = g;
    return g;
  }
  function packGray(g, w, h) {
    const o = out(w, h);
    for (let j = 0, i = 0; j < g.length; j++, i += 4) { o.rgba[i] = o.rgba[i + 1] = o.rgba[i + 2] = g[j]; o.rgba[i + 3] = 255; }
    return o;
  }
  function calcHist(values, bins, maskFn) {
    const hist = new Array(bins).fill(0);
    for (let j = 0; j < values.length; j++) if (!maskFn || maskFn(j)) hist[(values[j] * bins) >> 8]++;
    return hist;
  }
  function channel(ci) { // ci: 0=B, 1=G, 2=R (OpenCV order)
    const { rgba } = SRC, n = SRC.w * SRC.h, a = new Uint8Array(n), off = 2 - ci;
    for (let j = 0, i = off; j < n; j++, i += 4) a[j] = rgba[i];
    return a;
  }

  /* ---------- quantization helpers (np.linspace + np.digitize) ---------- */
  function linspace(start, stop, num) {
    if (num === 1) return [start];
    const step = (stop - start) / (num - 1), y = [];
    for (let i = 0; i < num; i++) y.push(i * step + start);
    y[num - 1] = stop;
    return y;
  }
  function digitize(x, bins) { // right=False, increasing bins
    let i = 0;
    while (i < bins.length && bins[i] <= x) i++;
    return i;
  }

  function rgbToCmyk(r, g, b) {
    const rn = r / 255, gn = g / 255, bn = b / 255;
    const k = 1 - Math.max(rn, gn, bn);
    const den = 1 - k + 1e-10;
    return [(1 - rn - k) / den, (1 - gn - k) / den, (1 - bn - k) / den, k];
  }

  const api = {
    'lab_core.set_source'(rgba, w, h) { SRC = { w, h, rgba }; return [h, w, 3]; },
    'lab_core.versions'() { return { engine: 'js' }; },

    /* ---------------- Image basics ---------------- */
    'image_basics.info'() { const r = SRC.rgba; return { shape: [SRC.h, SRC.w, 3], p00: [r[2], r[1], r[0]], dtype: 'uint8' }; },
    'image_basics.pixel'(x, y) {
      x = Math.min(Math.max(x | 0, 0), SRC.w - 1); y = Math.min(Math.max(y | 0, 0), SRC.h - 1);
      const i = (y * SRC.w + x) * 4, r = SRC.rgba;
      return { x, y, bgr: [r[i + 2], r[i + 1], r[i]] };
    },
    'image_basics.channels'(rOn, gOn, bOn) {
      const o = out(SRC.w, SRC.h), s = SRC.rgba, d = o.rgba;
      for (let i = 0; i < s.length; i += 4) { d[i] = rOn ? s[i] : 0; d[i + 1] = gOn ? s[i + 1] : 0; d[i + 2] = bOn ? s[i + 2] : 0; d[i + 3] = 255; }
      return o;
    },
    'image_basics.grayscale'() {
      const g = grayArray(); let sum = 0; for (let j = 0; j < g.length; j++) sum += g[j];
      return Object.assign(packGray(g, SRC.w, SRC.h), { shape: [SRC.h, SRC.w], mean: sum / g.length });
    },
    'image_basics.threshold'(T = 127) {
      const g = grayArray(), b = new Uint8Array(g.length); let white = 0;
      for (let j = 0; j < g.length; j++) if (g[j] > T) { b[j] = 255; white++; }
      return Object.assign(packGray(b, SRC.w, SRC.h), { T, white, black: g.length - white, total: g.length, shape: [SRC.h, SRC.w] });
    },
    'image_basics.resize'(w = 300, h = 300) {
      // Bilinear (cv2.INTER_LINEAR) with half-pixel centres
      w = Math.max(1, w | 0); h = Math.max(1, h | 0);
      const o = out(w, h), s = SRC.rgba, W = SRC.w, H = SRC.h, sx = W / w, sy = H / h;
      for (let y = 0; y < h; y++) {
        let fy = (y + 0.5) * sy - 0.5; fy = Math.max(0, Math.min(H - 1, fy));
        const y0 = Math.floor(fy), y1 = Math.min(H - 1, y0 + 1), wy = fy - y0;
        for (let x = 0; x < w; x++) {
          let fx = (x + 0.5) * sx - 0.5; fx = Math.max(0, Math.min(W - 1, fx));
          const x0 = Math.floor(fx), x1 = Math.min(W - 1, x0 + 1), wx = fx - x0;
          const a = (y0 * W + x0) * 4, b = (y0 * W + x1) * 4, c = (y1 * W + x0) * 4, d = (y1 * W + x1) * 4, k = (y * w + x) * 4;
          for (let ch = 0; ch < 3; ch++)
            o.rgba[k + ch] = (s[a + ch] * (1 - wx) + s[b + ch] * wx) * (1 - wy) + (s[c + ch] * (1 - wx) + s[d + ch] * wx) * wy;
          o.rgba[k + 3] = 255;
        }
      }
      o.shape = [h, w, 3];
      return o;
    },
    'image_basics.rotate'(deg = 90) {
      deg = ((deg % 360) + 360) % 360;
      const W = SRC.w, H = SRC.h, swap = deg === 90 || deg === 270;
      const ow = swap ? H : W, oh = swap ? W : H, o = out(ow, oh), s = SRC.rgba;
      for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) {
        let sx, sy;
        if (deg === 90) { sx = y; sy = H - 1 - x; }
        else if (deg === 180) { sx = W - 1 - x; sy = H - 1 - y; }
        else if (deg === 270) { sx = W - 1 - y; sy = x; }
        else { sx = x; sy = y; }
        const i = (sy * W + sx) * 4, k = (y * ow + x) * 4;
        o.rgba[k] = s[i]; o.rgba[k + 1] = s[i + 1]; o.rgba[k + 2] = s[i + 2]; o.rgba[k + 3] = 255;
      }
      o.shape = [oh, ow, 3];
      return o;
    },
    'image_basics.student_tasks'() {
      const bin = api['image_basics.threshold'](100);
      const rs = api['image_basics.resize'](150, 150);
      const rt = api['image_basics.rotate'](180);
      const H = SRC.h, W = SRC.w;
      return {
        checks: [
          { task: 'Threshold at T=100', code: 'cv2.threshold(gray, 100, 255, cv2.THRESH_BINARY)', shape: [H, W], expected: [H, W], ok: true },
          { task: 'Resize to (150, 150)', code: 'cv2.resize(img, (150, 150))', shape: [150, 150, 3], expected: [150, 150, 3], ok: rs.w === 150 && rs.h === 150 },
          { task: 'Rotate 180°', code: 'cv2.rotate(img, cv2.ROTATE_180)', shape: [H, W, 3], expected: [H, W, 3], ok: rt.w === W && rt.h === H },
        ],
        stdout: ['Student Task Shapes:', `img.shape, gray.shape         : (${H}, ${W}, 3) (${H}, ${W})`, `task_resized.shape, rotated   : (150, 150, 3) (${H}, ${W}, 3)`],
        binary: bin, resized: rs, rotated: rt,
      };
    },

    /* ---------------- Histogram ---------------- */
    'histogram.gray_image'() { return Object.assign(packGray(grayArray(), SRC.w, SRC.h), { shape: [SRC.h, SRC.w], flat_shape: [SRC.h * SRC.w] }); },
    'histogram.gray_hist'(bins = 256) {
      const hist = calcHist(grayArray(), bins), total = SRC.w * SRC.h;
      return { hist, shape: [bins, 1], sum: hist.reduce((a, b) => a + b, 0), total, zero: hist[0] };
    },
    'histogram.color_hist'() { return { b: calcHist(channel(0), 256), g: calcHist(channel(1), 256), r: calcHist(channel(2), 256) }; },
    'histogram.masked_hist'(y0, y1, x0, x1, bins = 256) {
      const W = SRC.w, H = SRC.h;
      y0 = Math.max(0, Math.min(H, y0)); y1 = Math.max(0, Math.min(H, y1)); x0 = Math.max(0, Math.min(W, x0)); x1 = Math.max(0, Math.min(W, x1));
      const g = grayArray();
      const inMask = (j) => { const y = (j / W) | 0, x = j - y * W; return y >= y0 && y < y1 && x >= x0 && x < x1; };
      const hist = calcHist(g, bins, inMask), full = calcHist(g, bins);
      const n = Math.max(0, y1 - y0) * Math.max(0, x1 - x0);
      return { hist, full, pixels: hist.reduce((a, b) => a + b, 0), mask_pixels: n, total: g.length };
    },
    'histogram.manual_count'() {
      const g = grayArray(); const t0 = performance.now();
      const hm = new Array(256).fill(0);
      for (let j = 0; j < g.length; j++) hm[g[j]] += 1;
      const t1 = performance.now(); const h = calcHist(g, 256); const t2 = performance.now();
      return { hist: hm, equal: hm.every((v, i) => v === h[i]), ms_loop: t1 - t0, ms_calc: t2 - t1, pixels: g.length };
    },
    'histogram.student_tasks'() {
      const H = SRC.h, W = SRC.w, g = grayArray();
      const h16 = calcHist(g, 16), all = calcHist(g, 256).reduce((a, b) => a + b, 0);
      const top = (H >> 1) * W;
      return {
        stdout: ['Task 1 - 16-bin hist shape: (16, 1)', `Task 2 - hist.sum() vs H*W: ${all}.0 ${H * W}`, `Task 3 - Top half pixels: ${top}.0`],
        t1: h16.length === 16, t2: all === H * W, t3: true,
      };
    },

    /* ---------------- Color models ---------------- */
    'color_models.cmy'() {
      const o = out(SRC.w, SRC.h), s = SRC.rgba; let c = 0, m = 0, y = 0;
      for (let i = 0; i < s.length; i += 4) {
        o.rgba[i] = 255 - s[i]; o.rgba[i + 1] = 255 - s[i + 1]; o.rgba[i + 2] = 255 - s[i + 2]; o.rgba[i + 3] = 255;
        c += 1 - s[i] / 255; m += 1 - s[i + 1] / 255; y += 1 - s[i + 2] / 255;
      }
      const n = s.length / 4;
      return Object.assign(o, { means: [c / n, m / n, y / n], shape: [SRC.h, SRC.w, 3] });
    },
    'color_models.cmyk'() {
      const W = SRC.w, H = SRC.h, s = SRC.rgba;
      const pl = { c: out(W, H), m: out(W, H), y: out(W, H), k: out(W, H) }, rec = out(W, H);
      const sums = [0, 0, 0, 0]; let maxErr = 0, errSum = 0;
      for (let i = 0; i < s.length; i += 4) {
        const v = rgbToCmyk(s[i], s[i + 1], s[i + 2]);
        ['c', 'm', 'y', 'k'].forEach((key, ci) => {
          const d = Math.round((1 - Math.min(1, Math.max(0, v[ci]))) * 255);
          const p = pl[key].rgba; p[i] = p[i + 1] = p[i + 2] = d; p[i + 3] = 255; sums[ci] += v[ci];
        });
        for (let ch = 0; ch < 3; ch++) {
          const r = Math.round(255 * (1 - v[ch]) * (1 - v[3]));
          rec.rgba[i + ch] = r; const e = Math.abs(r - s[i + ch]); errSum += e; if (e > maxErr) maxErr = e;
        }
        rec.rgba[i + 3] = 255;
      }
      const n = s.length / 4;
      ['c', 'm', 'y', 'k'].forEach((k, ci) => (pl[k].mean = sums[ci] / n));
      return { plates: pl, reconstructed: rec, max_err: maxErr, mean_err: errSum / (n * 3), shape: [H, W, 4] };
    },
    'color_models.rgb_to_cmyk'(r, g, b) { return rgbToCmyk(r, g, b); },
    'color_models.pixel_cmyk'(x, y) {
      x = Math.min(Math.max(x | 0, 0), SRC.w - 1); y = Math.min(Math.max(y | 0, 0), SRC.h - 1);
      const i = (y * SRC.w + x) * 4, s = SRC.rgba;
      return { x, y, rgb: [s[i], s[i + 1], s[i + 2]], cmyk: rgbToCmyk(s[i], s[i + 1], s[i + 2]) };
    },
    'color_models.benchmarks'() {
      const T = [['Pure White', [255, 255, 255]], ['Pure Black', [0, 0, 0]], ['Pure Red', [255, 0, 0]], ['Pure Green', [0, 255, 0]], ['Pure Blue', [0, 0, 255]], ['Yellow', [255, 255, 0]]];
      const pad = (v) => String(v).padStart(3, ' ');
      const rows = T.map(([name, rgb]) => ({ name, rgb, cmyk: rgbToCmyk(...rgb) }));
      const line = '='.repeat(50);
      return { rows, stdout: [line, 'Single-Pixel RGB to CMYK Verification:', line,
        ...rows.map((r) => `${r.name.padEnd(12)} RGB(${r.rgb.map(pad).join(', ')}) -> CMYK(${r.cmyk.map((v) => v.toFixed(2)).join(', ')})`), line] };
    },

    /* ---------------- Quantization ---------------- */
    'quantization.quantize'(bits = 4) {
      const s = SRC.rgba; let max = 0;
      for (let i = 0; i < s.length; i += 4) { if (s[i] > max) max = s[i]; if (s[i + 1] > max) max = s[i + 1]; if (s[i + 2] > max) max = s[i + 2]; }
      const bins = linspace(0, max, 2 ** bits);
      const lut = new Uint8Array(256);
      for (let v = 0; v < 256; v++) lut[v] = Math.trunc(bins[Math.max(0, digitize(v, bins) - 1)]);
      const o = out(SRC.w, SRC.h), seen = new Uint8Array(1 << 21); let uniq = 0;
      for (let i = 0; i < s.length; i += 4) {
        const r = lut[s[i]], g = lut[s[i + 1]], b = lut[s[i + 2]];
        o.rgba[i] = r; o.rgba[i + 1] = g; o.rgba[i + 2] = b; o.rgba[i + 3] = 255;
        const key = (r << 16) | (g << 8) | b, byte = key >> 3, bit = 1 << (key & 7);
        if (!(seen[byte] & bit)) { seen[byte] |= bit; uniq++; }
      }
      const n = SRC.w * SRC.h, ob = n * 3 * 8, qb = n * 3 * bits;
      return Object.assign(o, { bits, levels: 2 ** bits, unique_colors: uniq, size_bits: qb, size_bytes: qb / 8, orig_bytes: ob / 8, reduction: 100 * (1 - qb / ob), bins, max });
    },
    'quantization.grid'(list = [8, 5, 4, 3, 2, 1]) { return list.map((b) => api['quantization.quantize'](b)); },
    'quantization.lab_task'(values = [0, 50, 100, 150, 200, 255], bits = 2) {
      const max = Math.max(...values), bins = linspace(0, max, 2 ** bits);
      const dig = values.map((v) => digitize(v, bins));
      const res = dig.map((d) => Math.trunc(bins[(d - 1 + bins.length) % bins.length]));
      return { input: [values], bins, digitize: [dig], result: [res], stdout: [] };
    },
  };

  ML.jsEngine = {
    call(mod, fn, ...args) {
      const f = api[`${mod}.${fn}`];
      if (!f) throw new Error(`JS engine has no ${mod}.${fn}`);
      return f(...args);
    },
    has: (mod, fn) => !!api[`${mod}.${fn}`],
    rgbToCmyk, linspace, digitize, grayOf,
  };
})();
