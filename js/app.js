/* ==========================================================================
   Multimedia Lab — application shell: routing, image workspace, runtime UI
   ========================================================================== */
(function () {
  'use strict';
  const ML = window.ML;
  const U = ML.U;
  const MAX_SIDE = 1024; // working resolution cap for smooth interactivity
  const ACCEPT = ['image/jpeg', 'image/png', 'image/webp'];

  const app = { current: null, mounted: {}, dirty: {} };

  /* ---------------- Image workspace ---------------- */
  function loadCanvasSource(canvas, name, sampleId = null) {
    const ow = canvas.width, oh = canvas.height;
    const scale = Math.min(1, MAX_SIDE / Math.max(ow, oh));
    const w = Math.max(1, Math.round(ow * scale)), h = Math.max(1, Math.round(oh * scale));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); // cv2.imread ignores alpha
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(canvas, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    for (let i = 3; i < data.length; i += 4) data[i] = 255;
    ML.engine.setSource({ name, w, h, rgba: data, origW: ow, origH: oh, sampleId });

    U.$('#meta-name').textContent = name;
    U.$('#meta-name').title = name;
    U.$('#meta-shape').textContent = `img.shape = (${h}, ${w}, 3)`;
    let note = U.$('#ws-meta .meta-note');
    if (!note) { note = U.html('<span class="meta-note"></span>'); U.$('#ws-meta').appendChild(note); }
    note.textContent = scale < 1 ? `working copy · original ${ow}×${oh}` : 'full resolution';
    U.$$('.sample').forEach((s) => s.classList.toggle('active', s.dataset.id === sampleId));

    Object.keys(app.mounted).forEach((k) => (app.dirty[k] = true));
    refreshCurrent();
  }

  async function loadFile(file) {
    if (!file) return;
    if (!ACCEPT.includes(file.type) && !/\.(jpe?g|png|webp)$/i.test(file.name)) {
      ML.toast(`Unsupported file type: ${file.type || file.name}. Use JPG, PNG or WEBP.`, 'err');
      return;
    }
    try {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.decoding = 'async';
      await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('Could not decode image')); img.src = url; });
      const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
      c.getContext('2d').drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      loadCanvasSource(c, file.name);
      ML.toast(`Loaded ${file.name} (${img.naturalWidth}×${img.naturalHeight})`, 'ok');
      if (app.current === 'home') location.hash = '#basics';
    } catch (e) {
      ML.toast(e.message || String(e), 'err');
    }
  }

  function buildSamples() {
    const wrap = U.$('#samples');
    ML.samples.forEach((s) => {
      const canvas = s.make();
      s.canvas = canvas;
      const b = U.html(`<button class="sample" data-id="${s.id}" data-label="${s.label}" aria-label="Load sample: ${s.label}"></button>`);
      const thumb = document.createElement('canvas'); thumb.width = 92; thumb.height = 92;
      const tc = thumb.getContext('2d'), sc = Math.max(92 / canvas.width, 92 / canvas.height);
      tc.drawImage(canvas, (92 - canvas.width * sc) / 2, (92 - canvas.height * sc) / 2, canvas.width * sc, canvas.height * sc);
      b.appendChild(thumb);
      b.addEventListener('click', () => loadCanvasSource(canvas, `sample · ${s.label}`, s.id));
      wrap.appendChild(b);
    });
  }

  function bindUpload() {
    const input = U.$('#file-input'), dz = U.$('#dropzone'), gd = U.$('#global-drop');
    input.addEventListener('change', () => { loadFile(input.files[0]); input.value = ''; });
    dz.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
    let depth = 0;
    const hasFiles = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
    window.addEventListener('dragenter', (e) => { if (!hasFiles(e)) return; e.preventDefault(); depth++; gd.classList.add('show'); dz.classList.add('over'); });
    window.addEventListener('dragover', (e) => { if (hasFiles(e)) e.preventDefault(); });
    window.addEventListener('dragleave', () => { depth = Math.max(0, depth - 1); if (!depth) { gd.classList.remove('show'); dz.classList.remove('over'); } });
    window.addEventListener('drop', (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault(); depth = 0; gd.classList.remove('show'); dz.classList.remove('over');
      loadFile(e.dataTransfer.files[0]);
    });
    // Paste an image from the clipboard
    window.addEventListener('paste', (e) => {
      const item = Array.from(e.clipboardData?.items || []).find((i) => i.type.startsWith('image/'));
      if (item) loadFile(new File([item.getAsFile()], 'pasted-image.png', { type: item.type }));
    });
  }

  /* ---------------- Routing ---------------- */
  const reveal = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); reveal.unobserve(en.target); } });
  }, { threshold: 0.06 });

  function route() {
    const id = (location.hash || '#home').slice(1);
    const view = ML.views[id] ? id : 'home';
    app.current = view;
    U.$$('.view').forEach((s) => (s.hidden = s.dataset.view !== view));
    U.$$('.nav-item').forEach((n) => n.classList.toggle('active', n.dataset.nav === view));
    const V = ML.views[view];
    const ws = U.$('#workspace');
    ws.hidden = view === 'home';
    if (view !== 'home') { U.$('#ws-heading').textContent = V.title; U.$('#ws-eyebrow').textContent = V.eyebrow; }
    document.title = (view === 'home' ? 'Multimedia Lab' : V.title + ' · Multimedia Lab') + ' — Image Processing Studio';
    const sec = U.$(`#view-${view}`);
    if (!app.mounted[view]) {
      V.mount(sec);
      app.mounted[view] = true; app.dirty[view] = true;
      U.$$('.reveal', sec).forEach((el) => reveal.observe(el));
    }
    // restart entrance animation
    sec.style.animation = 'none'; void sec.offsetWidth; sec.style.animation = '';
    refreshCurrent();
    document.body.classList.remove('nav-open');
    U.$('#menu-toggle').setAttribute('aria-expanded', 'false');
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  function refreshCurrent() {
    const v = app.current;
    if (!v || !app.dirty[v] || !ML.engine.src) return;
    app.dirty[v] = false;
    try { ML.views[v].refresh(); }
    catch (e) { console.error(e); ML.toast('Error: ' + (e.message || e), 'err'); }
  }

  /* ---------------- Python runtime UI ---------------- */
  function bindRuntime() {
    const card = U.$('#engine-card');
    ML.py.on((py) => {
      U.$('#engine-progress').style.width = py.progress + '%';
      U.$('#engine-stage').textContent = py.stage === 'idle' ? 'Starting…' : py.stage;
      U.$('#engine-title').textContent = py.ready ? (py.mplReady ? 'Python runtime · ready' : 'Python runtime · live') : py.error ? 'JS engine (fallback)' : 'Loading Python…';
      card.classList.toggle('ready', py.ready);
      card.classList.toggle('error', !!py.error);
      if (py.pkg) Object.entries(py.pkg).forEach(([k, v]) => { const el = U.$(`.pkg[data-pkg="${k}"]`); if (el) el.className = 'pkg ' + v; });
      if (py.error) U.$$('.pkg').forEach((p) => { if (!p.classList.contains('done')) p.className = 'pkg'; });
      if (py.versions) U.$('#footer-versions').textContent = `Python ${py.versions.python} · NumPy ${py.versions.numpy} · OpenCV ${py.versions.cv2}${py.versions.matplotlib ? ' · Matplotlib ' + py.versions.matplotlib : ''}`;
    });
    ML.engine.on((type) => {
      if (type === 'python-ready') {
        Object.keys(app.mounted).forEach((k) => (app.dirty[k] = true));
        refreshCurrent();
        ML.toast('Python engine ready — results are now computed by NumPy + OpenCV in WebAssembly.', 'ok');
      }
      if (type === 'mpl-ready') ML.toast('Matplotlib loaded — figure renders enabled.', 'ok');
    });
  }

  /* ---------------- Boot ---------------- */
  function boot() {
    new ML.Constellation(U.$('#bg-constellation'));
    ML.initPointerFX();
    buildSamples();
    bindUpload();
    bindRuntime();

    U.$('#menu-toggle').addEventListener('click', () => {
      const open = document.body.classList.toggle('nav-open');
      U.$('#menu-toggle').setAttribute('aria-expanded', String(open));
    });
    U.$$('#modal [data-close]').forEach((el) => el.addEventListener('click', () => ML.modal.close()));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') ML.modal.close(); });

    window.addEventListener('hashchange', route);
    loadCanvasSource(ML.samples[0].canvas, `sample · ${ML.samples[0].label}`, ML.samples[0].id);
    route();

    // Start the Python runtime after first paint so the UI is immediately interactive.
    const start = () => ML.py.init();
    if ('requestIdleCallback' in window) requestIdleCallback(start, { timeout: 600 }); else setTimeout(start, 200);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  ML.app = app;
})();
