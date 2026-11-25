/* ==========================================================================
   Built-in sample images (generated procedurally — no downloads needed)
   ========================================================================== */
(function () {
  'use strict';
  const ML = (window.ML = window.ML || {});

  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  /** Vibrant geometric flower / mandala test pattern. */
  function petals() {
    const W = 640, H = 480, c = canvas(W, H), x = c.getContext('2d');
    const bg = x.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0f3d2e'); bg.addColorStop(0.5, '#123b5c'); bg.addColorStop(1, '#3b1747');
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    // leaves
    for (let i = 0; i < 14; i++) {
      x.save(); x.translate(60 + i * 45, H - 30 + Math.sin(i) * 20); x.rotate(-1.2 + Math.sin(i * 2.1) * 0.6);
      x.fillStyle = `hsl(${120 + i * 5}, 60%, ${28 + (i % 3) * 8}%)`;
      x.beginPath(); x.ellipse(0, -40, 14, 50, 0, 0, Math.PI * 2); x.fill(); x.restore();
    }
    const flowers = [[200, 210, 120, 340, 8], [450, 170, 95, 48, 10], [500, 370, 70, 280, 6], [110, 400, 55, 200, 12]];
    for (const [cx, cy, R, hue, n] of flowers) {
      for (let ring = 0; ring < 2; ring++) {
        for (let i = 0; i < n; i++) {
          x.save(); x.translate(cx, cy); x.rotate((i / n) * Math.PI * 2 + ring * Math.PI / n);
          const r = R * (ring ? 0.62 : 1);
          const g = x.createLinearGradient(0, 0, 0, -r);
          g.addColorStop(0, `hsl(${hue + ring * 25}, 95%, 70%)`); g.addColorStop(1, `hsl(${hue + ring * 25 - 20}, 90%, ${45 - ring * 5}%)`);
          x.fillStyle = g; x.beginPath(); x.ellipse(0, -r * 0.5, r * 0.26, r * 0.5, 0, 0, Math.PI * 2); x.fill(); x.restore();
        }
      }
      const core = x.createRadialGradient(cx, cy, 0, cx, cy, R * 0.25);
      core.addColorStop(0, '#fff7c2'); core.addColorStop(1, '#f59e0b');
      x.fillStyle = core; x.beginPath(); x.arc(cx, cy, R * 0.22, 0, Math.PI * 2); x.fill();
    }
    // sparkles
    for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.7})`; x.fillRect((i * 97) % W, (i * 53) % H, 2, 2); }
    return c;
  }

  /** Smooth gradient field — the synthetic image from the quantization script. */
  function gradient() {
    const N = 300, c = canvas(N, N), x = c.getContext('2d'), img = x.createImageData(N, N);
    // x = np.linspace(0, 255, 300, dtype=np.uint8); gradient = np.tile(x, (300, 1))
    // bgr = cv2.merge([gradient, gradient.T, 255 - gradient]); circle (150,150) r=60 white
    const lin = Array.from({ length: N }, (_, i) => Math.floor((i * 255) / (N - 1)));
    for (let r = 0; r < N; r++) for (let col = 0; col < N; col++) {
      const i = (r * N + col) * 4;
      const B = lin[col], G = lin[r], R = 255 - lin[col];
      img.data[i] = R; img.data[i + 1] = G; img.data[i + 2] = B; img.data[i + 3] = 255;
      if ((col - 150) ** 2 + (r - 150) ** 2 <= 60 * 60) { img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; }
    }
    x.putImageData(img, 0, 0);
    return c;
  }

  /** High-contrast RGBY quadrants + shapes — extends the CMYK script's synthetic image. */
  function shapes() {
    const N = 400, c = canvas(N, N), x = c.getContext('2d');
    const q = N / 2;
    x.fillStyle = '#ff0000'; x.fillRect(0, 0, q, q);
    x.fillStyle = '#00ff00'; x.fillRect(q, 0, q, q);
    x.fillStyle = '#0000ff'; x.fillRect(0, q, q, q);
    x.fillStyle = '#ffff00'; x.fillRect(q, q, q, q);
    x.fillStyle = '#000'; x.fillRect(24, 24, 70, 70);
    x.fillStyle = '#00ffff'; x.beginPath(); x.moveTo(q + 110, 30); x.lineTo(q + 170, 130); x.lineTo(q + 50, 130); x.fill();
    x.fillStyle = '#ff00ff'; x.beginPath(); x.arc(70, q + 130, 42, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#808080'; x.fillRect(q + 120, q + 110, 60, 60);
    x.fillStyle = '#fff'; x.beginPath(); x.arc(q, q, 60, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#111'; x.font = 'bold 34px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('RGB', q, q);
    return c;
  }

  ML.samples = [
    { id: 'petals', label: 'Flower pattern', make: petals },
    { id: 'gradient', label: 'Gradient field', make: gradient },
    { id: 'shapes', label: 'RGBY shapes', make: shapes },
  ];
})();
