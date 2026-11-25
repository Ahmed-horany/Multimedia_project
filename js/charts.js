/* ==========================================================================
   HistChart — lightweight hi-DPI canvas histogram plot with hover tooltips
   ========================================================================== */
(function () {
  'use strict';
  const ML = (window.ML = window.ML || {});

  const kfmt = (v) => (v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(v >= 1e4 ? 0 : 1) + 'k' : Math.round(v).toString());

  class HistChart {
    constructor(wrap, opts = {}) {
      this.wrap = wrap;
      this.opts = Object.assign({ log: false, range: 256, xLabel: 'Pixel intensity', yLabel: 'Number of pixels' }, opts);
      this.series = [];
      this.hoverIdx = -1;
      this.c = document.createElement('canvas');
      this.tip = document.createElement('div'); this.tip.className = 'chart-tip';
      wrap.append(this.c, this.tip);
      this.ctx = this.c.getContext('2d');
      this.anim = 1;
      new ResizeObserver(() => this.draw()).observe(wrap);
      this.c.addEventListener('pointermove', (e) => this.onMove(e));
      this.c.addEventListener('pointerleave', () => { this.hoverIdx = -1; this.tip.classList.remove('show'); this.draw(); });
    }

    set(series, opts = {}) {
      Object.assign(this.opts, opts);
      this.series = series.filter(Boolean);
      this.draw();
    }

    geom() {
      const w = this.wrap.clientWidth, h = this.wrap.clientHeight;
      return { w, h, l: 50, r: 14, t: 14, b: 34 };
    }

    yScale(maxV) {
      const g = this.geom(), ih = g.h - g.t - g.b;
      if (this.opts.log) { const lm = Math.log10(maxV + 1) || 1; return (v) => g.h - g.b - (Math.log10(v + 1) / lm) * ih; }
      return (v) => g.h - g.b - (v / (maxV || 1)) * ih;
    }

    draw() {
      const g = this.geom();
      if (!g.w || !g.h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (this.c.width !== Math.round(g.w * dpr) || this.c.height !== Math.round(g.h * dpr)) { this.c.width = Math.round(g.w * dpr); this.c.height = Math.round(g.h * dpr); }
      const ctx = this.ctx; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, g.w, g.h);
      const iw = g.w - g.l - g.r, R = this.opts.range;
      let maxV = 0;
      for (const s of this.series) for (const v of s.data) if (v > maxV) maxV = v;
      const Y = this.yScale(maxV);
      const X = (val) => g.l + (val / R) * iw;

      // grid + y ticks
      ctx.font = '10.5px ui-monospace, monospace'; ctx.textBaseline = 'middle'; ctx.textAlign = 'right';
      for (let i = 0; i <= 4; i++) {
        const v = this.opts.log ? Math.pow(10, (Math.log10(maxV + 1) * i) / 4) - 1 : (maxV * i) / 4;
        const y = Y(v);
        ctx.strokeStyle = 'rgba(148,163,184,0.09)'; ctx.beginPath(); ctx.moveTo(g.l, y); ctx.lineTo(g.w - g.r, y); ctx.stroke();
        ctx.fillStyle = '#64748b'; ctx.fillText(kfmt(v), g.l - 8, y);
      }
      // x ticks
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (const v of [0, 32, 64, 96, 128, 160, 192, 224, 256]) {
        const x = X(v);
        ctx.strokeStyle = 'rgba(148,163,184,0.06)'; ctx.beginPath(); ctx.moveTo(x, g.t); ctx.lineTo(x, g.h - g.b); ctx.stroke();
        ctx.fillStyle = '#64748b'; ctx.fillText(String(v), x, g.h - g.b + 6);
      }
      // intensity gradient strip
      const strip = ctx.createLinearGradient(g.l, 0, g.l + iw, 0);
      strip.addColorStop(0, '#000'); strip.addColorStop(1, '#fff');
      ctx.fillStyle = strip; ctx.fillRect(g.l, g.h - g.b + 1, iw, 3);

      // series
      for (const s of this.series) {
        const n = s.data.length, bw = iw / n;
        const asBars = s.type === 'bar' || (s.type !== 'line' && n <= 64);
        ctx.globalAlpha = s.alpha ?? 1;
        if (asBars) {
          for (let i = 0; i < n; i++) {
            const x = g.l + i * bw, y = Y(s.data[i]);
            const grad = ctx.createLinearGradient(0, y, 0, g.h - g.b);
            grad.addColorStop(0, s.color); grad.addColorStop(1, hexA(s.color, 0.25));
            ctx.fillStyle = i === this.hoverIdx ? '#fbbf24' : grad;
            ctx.fillRect(x + Math.min(1.5, bw * 0.1), y, Math.max(1, bw - Math.min(3, bw * 0.2)), g.h - g.b - y);
          }
        } else {
          ctx.beginPath();
          for (let i = 0; i < n; i++) { const x = g.l + (i + 0.5) * bw, y = Y(s.data[i]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
          if (s.fill) {
            ctx.lineTo(g.l + (n - 0.5) * bw, g.h - g.b); ctx.lineTo(g.l + 0.5 * bw, g.h - g.b); ctx.closePath();
            const grad = ctx.createLinearGradient(0, g.t, 0, g.h - g.b);
            grad.addColorStop(0, hexA(s.color, 0.45)); grad.addColorStop(1, hexA(s.color, 0.02));
            ctx.fillStyle = grad; ctx.fill();
            ctx.beginPath();
            for (let i = 0; i < n; i++) { const x = g.l + (i + 0.5) * bw, y = Y(s.data[i]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
          }
          ctx.setLineDash(s.dash || []);
          ctx.strokeStyle = s.color; ctx.lineWidth = s.width || 1.6; ctx.lineJoin = 'round'; ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.globalAlpha = 1;
      }

      // hover crosshair
      if (this.hoverIdx >= 0 && this.series.length) {
        const n = this.series[0].data.length, bw = iw / n, x = g.l + (this.hoverIdx + 0.5) * bw;
        ctx.strokeStyle = 'rgba(251,191,36,0.7)'; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(x, g.t); ctx.lineTo(x, g.h - g.b); ctx.stroke(); ctx.setLineDash([]);
        for (const s of this.series) {
          if (s.data.length !== n) continue;
          ctx.fillStyle = s.color; ctx.beginPath(); ctx.arc(x, Y(s.data[this.hoverIdx]), 3.5, 0, Math.PI * 2); ctx.fill();
        }
      }
      // axis labels
      ctx.fillStyle = '#475569'; ctx.font = '10.5px ' + getComputedStyle(document.body).fontFamily;
      ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      ctx.fillText(this.opts.xLabel + (this.opts.log ? '  ·  log y' : ''), g.w - g.r, g.h - 2);
    }

    onMove(e) {
      if (!this.series.length) return;
      const g = this.geom(), r = this.c.getBoundingClientRect();
      const n = this.series[0].data.length, iw = g.w - g.l - g.r;
      const idx = Math.floor(((e.clientX - r.left - g.l) / iw) * n);
      if (idx < 0 || idx >= n) { this.hoverIdx = -1; this.tip.classList.remove('show'); this.draw(); return; }
      this.hoverIdx = idx;
      const R = this.opts.range, lo = Math.round((idx * R) / n), hi = Math.round(((idx + 1) * R) / n) - 1;
      const head = n === R ? `value ${idx}` : `bin ${idx}  [${lo}–${hi}]`;
      this.tip.innerHTML = `<div style="color:#94a3b8;margin-bottom:4px">${head}</div>` +
        this.series.filter((s) => s.data.length === n).map((s) => `<div><i style="background:${s.color}"></i>${s.label}: <b>${Math.round(s.data[idx]).toLocaleString()}</b></div>`).join('');
      this.tip.classList.add('show');
      const x = e.clientX - r.left, y = e.clientY - r.top;
      this.tip.style.left = Math.min(x + 14, g.w - this.tip.offsetWidth - 6) + 'px';
      this.tip.style.top = Math.max(6, y - this.tip.offsetHeight - 10) + 'px';
      this.draw();
    }
  }

  function hexA(hex, a) {
    if (hex.startsWith('rgb')) return hex;
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  ML.HistChart = HistChart;
})();
