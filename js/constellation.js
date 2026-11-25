/* ==========================================================================
   Constellation background + Home feature node-map
   ========================================================================== */
(function () {
  'use strict';
  const ML = (window.ML = window.ML || {});
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- Full-screen particle network ---------------- */
  class Constellation {
    constructor(canvas) {
      this.c = canvas;
      this.ctx = canvas.getContext('2d');
      this.mouse = { x: -9999, y: -9999, active: false };
      this.nodes = [];
      this.running = true;
      this.resize = this.resize.bind(this);
      this.tick = this.tick.bind(this);
      window.addEventListener('resize', this.resize);
      window.addEventListener('pointermove', (e) => { this.mouse.x = e.clientX; this.mouse.y = e.clientY; this.mouse.active = true; }, { passive: true });
      document.addEventListener('pointerleave', () => { this.mouse.active = false; });
      document.addEventListener('visibilitychange', () => {
        this.running = !document.hidden;
        if (this.running) requestAnimationFrame(this.tick);
      });
      this.resize();
      requestAnimationFrame(this.tick);
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = window.innerWidth; this.h = window.innerHeight;
      this.c.width = this.w * dpr; this.c.height = this.h * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.min(150, Math.round((this.w * this.h) / 13000));
      while (this.nodes.length < target) this.nodes.push(this.spawn());
      this.nodes.length = target;
    }

    spawn() {
      const amber = Math.random() < 0.12;
      return {
        x: Math.random() * this.w, y: Math.random() * this.h,
        vx: (Math.random() - 0.5) * 0.22, vy: (Math.random() - 0.5) * 0.22,
        r: Math.random() * 1.4 + 0.5, tw: Math.random() * Math.PI * 2,
        color: amber ? '251,191,36' : '52,211,153',
      };
    }

    tick(t) {
      if (!this.running) return;
      const { ctx, w, h, nodes, mouse } = this;
      ctx.clearRect(0, 0, w, h);
      const LINK = 128, MOUSE = 190;

      for (const n of nodes) {
        if (!reduceMotion) {
          n.x += n.vx; n.y += n.vy;
          if (mouse.active) {
            const dx = mouse.x - n.x, dy = mouse.y - n.y, d = Math.hypot(dx, dy);
            if (d < MOUSE && d > 1) { const f = (1 - d / MOUSE) * 0.012; n.x += dx * f; n.y += dy * f; }
          }
          if (n.x < -20) n.x = w + 20; if (n.x > w + 20) n.x = -20;
          if (n.y < -20) n.y = h + 20; if (n.y > h + 20) n.y = -20;
        }
      }

      // links
      ctx.lineWidth = 0.7;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          if (Math.abs(dx) > LINK || Math.abs(dy) > LINK) continue;
          const d = Math.hypot(dx, dy);
          if (d < LINK) {
            ctx.strokeStyle = `rgba(52,211,153,${(1 - d / LINK) * 0.16})`;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        if (mouse.active) {
          const d = Math.hypot(a.x - mouse.x, a.y - mouse.y);
          if (d < MOUSE) {
            ctx.strokeStyle = `rgba(251,191,36,${(1 - d / MOUSE) * 0.35})`;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
          }
        }
      }
      // stars
      for (const n of nodes) {
        const tw = 0.55 + Math.sin(t * 0.0015 + n.tw) * 0.35;
        ctx.fillStyle = `rgba(${n.color},${tw})`;
        ctx.shadowColor = `rgba(${n.color},0.9)`;
        ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.shadowBlur = 0;
      if (!reduceMotion) requestAnimationFrame(this.tick);
    }
  }

  /* ---------------- Home node-map of the 4 features ---------------- */
  class FeatureMap {
    constructor(canvas, tip, features, onPick) {
      this.c = canvas; this.ctx = canvas.getContext('2d'); this.tip = tip;
      this.features = features; this.onPick = onPick;
      this.hover = -1; this.mouse = null; this.t0 = performance.now();
      this.pulses = [];
      this.tick = this.tick.bind(this);
      this.ro = new ResizeObserver(() => this.resize());
      this.ro.observe(canvas.parentElement);
      canvas.addEventListener('pointermove', (e) => {
        const r = canvas.getBoundingClientRect();
        this.mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
      });
      canvas.addEventListener('pointerleave', () => { this.mouse = null; this.hover = -1; this.tip.classList.remove('show'); });
      canvas.addEventListener('click', () => { if (this.hover >= 0) this.onPick(this.features[this.hover].id); });
      this.resize();
      requestAnimationFrame(this.tick);
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = this.c.clientWidth; this.h = this.c.clientHeight;
      this.c.width = this.w * dpr; this.c.height = this.h * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    layout(time) {
      const cx = this.w / 2, cy = this.h / 2 + 18;
      const rx = Math.min(this.w * 0.36, 380), ry = Math.min(this.h * 0.32, 130);
      return this.features.map((f, i) => {
        const a = (i / this.features.length) * Math.PI * 2 - Math.PI / 4 + (reduceMotion ? 0 : time * 0.00005);
        return { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, f };
      });
    }

    tick(now) {
      if (!this.c.isConnected) return;
      if (this.c.offsetParent === null) { requestAnimationFrame(this.tick); return; }
      const { ctx, w, h } = this;
      const time = now - this.t0;
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2 + 18;
      const pts = this.layout(time);

      // hover detection
      let hv = -1;
      if (this.mouse) pts.forEach((p, i) => { if (Math.hypot(p.x - this.mouse.x, p.y - this.mouse.y) < 34) hv = i; });
      if (hv !== this.hover) {
        this.hover = hv;
        this.c.style.cursor = hv >= 0 ? 'pointer' : 'default';
        if (hv >= 0) {
          const f = this.features[hv];
          this.tip.innerHTML = `<b>${f.title}</b>${f.blurb}<br><span class="faint">${f.ops.join(' · ')}</span>`;
          this.tip.classList.add('show');
        } else this.tip.classList.remove('show');
      }
      if (hv >= 0) {
        const p = pts[hv];
        this.tip.style.left = U_clamp(p.x + 24, 8, w - 270) + 'px';
        this.tip.style.top = U_clamp(p.y - 30, 60, h - 110) + 'px';
      }

      // orbit ellipse
      ctx.strokeStyle = 'rgba(148,163,184,0.10)'; ctx.setLineDash([3, 6]);
      ctx.beginPath(); ctx.ellipse(cx, cy, Math.min(w * 0.36, 380), Math.min(h * 0.32, 130), 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      // ring links between features
      pts.forEach((p, i) => {
        const q = pts[(i + 1) % pts.length];
        ctx.strokeStyle = 'rgba(52,211,153,0.10)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      });

      // spokes + data pulses
      pts.forEach((p, i) => {
        const active = i === hv;
        const g = ctx.createLinearGradient(cx, cy, p.x, p.y);
        g.addColorStop(0, 'rgba(251,191,36,0.55)');
        g.addColorStop(1, active ? 'rgba(52,211,153,0.9)' : 'rgba(52,211,153,0.35)');
        ctx.strokeStyle = g; ctx.lineWidth = active ? 2 : 1.2;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p.x, p.y); ctx.stroke();
        const k = ((time * 0.00035 + i * 0.25) % 1);
        for (const off of [0, 0.5]) {
          const kk = (k + off) % 1;
          ctx.fillStyle = `rgba(251,191,36,${0.9 - kk * 0.6})`;
          ctx.beginPath(); ctx.arc(cx + (p.x - cx) * kk, cy + (p.y - cy) * kk, 2.2, 0, Math.PI * 2); ctx.fill();
        }
      });

      // center node
      const pulse = 1 + Math.sin(time * 0.003) * 0.06;
      const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 60 * pulse);
      rg.addColorStop(0, 'rgba(251,191,36,0.35)'); rg.addColorStop(1, 'rgba(251,191,36,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(cx, cy, 60 * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0b1120'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fde68a'; ctx.font = '600 11px ' + getComputedStyle(document.body).fontFamily;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('img', cx, cy - 6);
      ctx.font = '10px ui-monospace, monospace'; ctx.fillStyle = '#94a3b8';
      ctx.fillText('(H,W,3)', cx, cy + 8);

      // feature nodes
      pts.forEach((p, i) => {
        const active = i === hv;
        const R = active ? 27 : 22;
        const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, R * 2.4);
        glow.addColorStop(0, active ? 'rgba(52,211,153,0.45)' : 'rgba(52,211,153,0.22)');
        glow.addColorStop(1, 'rgba(52,211,153,0)');
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(p.x, p.y, R * 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0b1120'; ctx.strokeStyle = active ? '#34d399' : 'rgba(52,211,153,0.7)'; ctx.lineWidth = active ? 2.4 : 1.6;
        ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = active ? '#ecfdf5' : '#a7f3d0';
        ctx.font = '700 12px ui-monospace, monospace';
        ctx.fillText(p.f.glyph, p.x, p.y + 1);
        ctx.font = (active ? '600 ' : '500 ') + '12.5px ' + getComputedStyle(document.body).fontFamily;
        ctx.fillStyle = active ? '#ffffff' : '#cbd5e1';
        const below = p.y > cy;
        ctx.fillText(p.f.title, p.x, p.y + (below ? R + 16 : -R - 14));
      });

      requestAnimationFrame(this.tick);
    }
  }
  function U_clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  ML.Constellation = Constellation;
  ML.FeatureMap = FeatureMap;
})();
