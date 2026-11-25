/* ==========================================================================
   Multimedia Lab — shared utilities (namespace: window.ML)
   ========================================================================== */
(function () {
  'use strict';
  const ML = (window.ML = window.ML || {});

  const U = {
    $: (sel, root = document) => root.querySelector(sel),
    $$: (sel, root = document) => Array.from(root.querySelectorAll(sel)),

    /** Build DOM from an HTML string; returns first element (or fragment). */
    html(str) {
      const t = document.createElement('template');
      t.innerHTML = str.trim();
      return t.content.childElementCount === 1 ? t.content.firstElementChild : t.content;
    },

    clamp: (v, a, b) => Math.min(b, Math.max(a, v)),
    fmt: (n, d = 0) => Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }),
    shape: (arr) => '(' + arr.join(', ') + ')',
    pct: (a, b) => (b ? (100 * a) / b : 0),

    bytes(n) {
      if (n < 1024) return n.toFixed(0) + ' B';
      if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
      return (n / 1048576).toFixed(2) + ' MB';
    },

    /** Coalesce calls into one per animation frame (latest args win). */
    rafThrottle(fn) {
      let queued = false, lastArgs = null;
      return (...args) => {
        lastArgs = args;
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => { queued = false; fn(...lastArgs); });
      };
    },

    debounce(fn, ms = 120) {
      let t;
      return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
    },

    /**
     * "Latest-wins" async runner: while a job is running, newer requests replace
     * any queued one, so sliders stay responsive and never pile up work.
     */
    latest(fn) {
      let running = false, pending = null;
      const run = async (args) => {
        running = true;
        try { await fn(...args); } catch (e) { console.warn('[ML]', e); ML.toast?.(String(e.message || e), 'err'); }
        running = false;
        if (pending) { const a = pending; pending = null; run(a); }
      };
      return (...args) => { if (running) pending = args; else run(args); };
    },

    /** Convert {w,h,rgba} into an ImageData */
    toImageData(img) {
      if (img instanceof ImageData) return img;
      const data = img.rgba instanceof Uint8ClampedArray ? img.rgba : new Uint8ClampedArray(img.rgba.buffer, img.rgba.byteOffset, img.rgba.byteLength);
      return new ImageData(data, img.w, img.h);
    },

    /** Off-screen canvas holding the image at native size (cached on the object). */
    bitmap(img) {
      if (img._canvas) return img._canvas;
      const c = document.createElement('canvas');
      c.width = img.w; c.height = img.h;
      c.getContext('2d').putImageData(U.toImageData(img), 0, 0);
      Object.defineProperty(img, '_canvas', { value: c, enumerable: false, writable: true });
      return c;
    },

    /**
     * Draw an image into a canvas element using "contain" fit; returns the
     * placement rect {x,y,w,h,scale} in CSS pixels (useful for hit-testing).
     */
    drawFit(canvas, img, opts = {}) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth || canvas.parentElement.clientWidth;
      const ch = canvas.clientHeight || canvas.parentElement.clientHeight;
      if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
        canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
      }
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      if (!img) return null;
      const pad = opts.pad ?? 0;
      const scale = Math.min((cw - pad * 2) / img.w, (ch - pad * 2) / img.h, opts.maxScale ?? Infinity);
      const w = img.w * scale, h = img.h * scale;
      const x = (cw - w) / 2, y = (ch - h) / 2;
      ctx.imageSmoothingEnabled = scale < 1.5;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(U.bitmap(img), x, y, w, h);
      const rect = { x, y, w, h, scale, cw, ch };
      canvas._fit = rect;
      return rect;
    },

    /** Map a pointer event on a fitted canvas to image pixel coordinates. */
    eventToPixel(canvas, e, img) {
      const r = canvas.getBoundingClientRect();
      const fit = canvas._fit;
      if (!fit || !img) return null;
      const px = (e.clientX - r.left - fit.x) / fit.scale;
      const py = (e.clientY - r.top - fit.y) / fit.scale;
      if (px < 0 || py < 0 || px >= img.w || py >= img.h) return null;
      return { x: Math.floor(px), y: Math.floor(py) };
    },

    download(img, filename) {
      U.bitmap(img).toBlob((blob) => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = filename;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      }, 'image/png');
    },

    /** Python-ish syntax highlighting for small code snippets. */
    hl(code) {
      const esc = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return esc
        .replace(/(#.*)$/gm, '<span class="cm">$1</span>')
        .replace(/('[^']*')/g, '<span class="str">$1</span>')
        .replace(/\b(import|for|in|def|return|if|else|as|None|True|False)\b/g, '<span class="kw">$1</span>')
        .replace(/\b(cv2|np|plt)\.(\w+)/g, '$1.<span class="fn">$2</span>')
        .replace(/(?<![\w#.])(\d+\.?\d*(?:e-?\d+)?)/g, '<span class="num">$1</span>');
    },

    rangeFill(input) {
      const p = ((input.value - input.min) / (input.max - input.min)) * 100;
      input.style.setProperty('--p', p + '%');
    },
  };

  /* ---------------- Toasts ---------------- */
  ML.toast = function (msg, kind = '') {
    const wrap = document.getElementById('toasts');
    if (!wrap) return;
    const t = U.html(`<div class="toast ${kind}"></div>`);
    t.textContent = msg;
    wrap.appendChild(t);
    setTimeout(() => { t.style.transition = 'opacity .4s'; t.style.opacity = '0'; }, 3200);
    setTimeout(() => t.remove(), 3700);
  };

  /* ---------------- Modal ---------------- */
  ML.modal = {
    open(title, bodyNode) {
      const m = document.getElementById('modal');
      U.$('#modal-title').textContent = title;
      const body = U.$('#modal-body');
      body.innerHTML = '';
      body.appendChild(bodyNode);
      m.hidden = false;
    },
    close() { document.getElementById('modal').hidden = true; },
  };

  /* ---------------- Spotlight + magnetic hover ---------------- */
  ML.initPointerFX = function () {
    const glow = document.querySelector('.cursor-glow');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let magnet = null;
    document.addEventListener('pointermove', U.rafThrottle((e) => {
      if (glow) { glow.style.setProperty('--gx', e.clientX + 'px'); glow.style.setProperty('--gy', e.clientY + 'px'); }
      const target = e.target.closest && e.target.closest('.spot, .btn');
      if (target) {
        const r = target.getBoundingClientRect();
        target.style.setProperty('--mx', e.clientX - r.left + 'px');
        target.style.setProperty('--my', e.clientY - r.top + 'px');
      }
      // Magnetic pull for elements tagged .magnetic
      const m = !reduce && e.target.closest && e.target.closest('.magnetic');
      if (magnet && magnet !== m) { magnet.style.transform = ''; magnet = null; }
      if (m) {
        const r = m.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
        const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        m.style.transform = `translate(${dx * 6}px, ${dy * 5}px)`;
        magnet = m;
      }
    }), { passive: true });
  };

  ML.U = U;
})();
