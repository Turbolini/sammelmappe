/* Sammelmappe – Dokument im Foto erkennen, zuschneiden und entzerren (läuft komplett auf dem Gerät)
   Verfahren: Graustufen → Weichzeichnen → (A) helles Blatt per Otsu-Schwelle bzw. (B) geschlossene Kanten
   → größte Fläche → konvexe Hülle → Viereck → perspektivische Entzerrung (Homographie). */
'use strict';

function scanGray(img) {
  const { data, width: w, height: h } = img; const g = new Uint8Array(w * h);
  for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = (data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29) >> 8;
  return g;
}
function scanBlur(src, w, h, r) {
  const tmp = new Uint8Array(src.length), out = new Uint8Array(src.length); const n = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    let acc = 0; const o = y * w;
    for (let x = -r; x <= r; x++) acc += src[o + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) { tmp[o + x] = acc / n; acc += src[o + Math.min(w - 1, x + r + 1)] - src[o + Math.max(0, x - r)]; }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) { out[y * w + x] = acc / n; acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; }
  }
  return out;
}
function scanOtsu(g) {
  const hist = new Float64Array(256); for (let i = 0; i < g.length; i++) hist[g[i]]++;
  const N = g.length; let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sB = 0, wB = 0, best = 0, t = 127;
  for (let i = 0; i < 256; i++) {
    wB += hist[i]; if (!wB) continue; const wF = N - wB; if (!wF) break;
    sB += i * hist[i]; const mB = sB / wB, mF = (sum - sB) / wF; const v = wB * wF * (mB - mF) * (mB - mF);
    if (v > best) { best = v; t = i; }
  }
  return t;
}
/* größte zusammenhängende Fläche (4er-Nachbarschaft) */
function scanLargest(mask, w, h) {
  const lab = new Int32Array(w * h); const q = new Int32Array(w * h); let cur = 0, best = null;
  for (let s = 0; s < mask.length; s++) {
    if (!mask[s] || lab[s]) continue; cur++; let qh = 0, qt = 0; q[qt++] = s; lab[s] = cur; let area = 0;
    while (qh < qt) {
      const p = q[qh++]; area++; const x = p % w, y = (p - x) / w;
      if (x > 0 && mask[p - 1] && !lab[p - 1]) { lab[p - 1] = cur; q[qt++] = p - 1; }
      if (x < w - 1 && mask[p + 1] && !lab[p + 1]) { lab[p + 1] = cur; q[qt++] = p + 1; }
      if (y > 0 && mask[p - w] && !lab[p - w]) { lab[p - w] = cur; q[qt++] = p - w; }
      if (y < h - 1 && mask[p + w] && !lab[p + w]) { lab[p + w] = cur; q[qt++] = p + w; }
    }
    if (!best || area > best.area) best = { id: cur, area };
  }
  if (!best) return null;
  const pts = [];
  for (let y = 0; y < h; y++) {
    let l = -1, r = -1; const o = y * w;
    for (let x = 0; x < w; x++) if (lab[o + x] === best.id) { if (l < 0) l = x; r = x; }
    if (l >= 0) { pts.push([l, y], [r + 1, y]); }
  }
  return { area: best.area, pts };
}
function scanHull(pts) {
  pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  up.pop(); lo.pop(); return lo.concat(up);
}
const scanArea = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % p.length]; a += x1 * y2 - x2 * y1; } return Math.abs(a) / 2; };
function scanQuadFromHull(hull) {
  const p = hull.slice();
  const tri = (a, b, c) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
  while (p.length > 4) {
    let mi = 0, mv = Infinity;
    for (let i = 0; i < p.length; i++) { const v = tri(p[(i - 1 + p.length) % p.length], p[i], p[(i + 1) % p.length]); if (v < mv) { mv = v; mi = i; } }
    p.splice(mi, 1);
  }
  return p.length === 4 ? scanOrder(p) : null;
}
function scanOrder(q) { // oben links, oben rechts, unten rechts, unten links
  const s = q.map((p) => p[0] + p[1]), d = q.map((p) => p[0] - p[1]);
  const tl = q[s.indexOf(Math.min(...s))], br = q[s.indexOf(Math.max(...s))], tr = q[d.indexOf(Math.max(...d))], bl = q[d.indexOf(Math.min(...d))];
  return new Set([tl, tr, br, bl]).size === 4 ? [tl, tr, br, bl] : null;
}
function scanValid(q, w, h) {
  if (!q) return false;
  const A = scanArea(q) / (w * h); if (A < 0.12 || A > 0.985) return false;
  const near = (p, x, y) => Math.abs(p[0] - x) < w * 0.03 && Math.abs(p[1] - y) < h * 0.03;
  if (near(q[0], 0, 0) && near(q[1], w, 0) && near(q[2], w, h) && near(q[3], 0, h)) return false; // ganzes Bild
  for (let i = 0; i < 4; i++) {
    const a = q[(i + 3) % 4], b = q[i], c = q[(i + 1) % 4];
    const v1 = [a[0] - b[0], a[1] - b[1]], v2 = [c[0] - b[0], c[1] - b[1]];
    const ang = Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2) || 1)))) * 180 / Math.PI;
    if (ang < 50 || ang > 130) return false;
  }
  const L = (i) => Math.hypot(q[(i + 1) % 4][0] - q[i][0], q[(i + 1) % 4][1] - q[i][1]);
  if (Math.min(L(0), L(2)) / Math.max(L(0), L(2)) < 0.5 || Math.min(L(1), L(3)) / Math.max(L(1), L(3)) < 0.5) return false;
  return true;
}
/* Erkennung auf einem kleinen Bild (ImageData) → Viereck in dessen Koordinaten */
function scanDetect(img) {
  const w = img.width, h = img.height; const g = scanBlur(scanBlur(scanGray(img), w, h, 2), w, h, 2);
  const cands = [];
  // (A) helles Blatt vor dunklerem Hintergrund
  const t = scanOtsu(g); let sa = 0, na = 0, sb = 0, nb = 0;
  const mask = new Uint8Array(g.length); for (let i = 0; i < g.length; i++) { if (g[i] > t) { mask[i] = 1; sa += g[i]; na++; } else { sb += g[i]; nb++; } }
  if (na && nb && sa / na - sb / nb >= 28) {
    const c = scanLargest(mask, w, h);
    if (c) { const q = scanQuadFromHull(scanHull(c.pts)); if (scanValid(q, w, h)) { const fill = c.area / scanArea(q); if (fill > 0.72) cands.push({ q, score: scanArea(q) / (w * h) * Math.min(1, fill), m: 'A' }); } }
  }
  // (B) geschlossene Kante um das Blatt
  const mag = new Uint8Array(g.length); const hist = new Uint32Array(256);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    const gx = -g[i - w - 1] - 2 * g[i - 1] - g[i + w - 1] + g[i - w + 1] + 2 * g[i + 1] + g[i + w + 1];
    const gy = -g[i - w - 1] - 2 * g[i - w] - g[i - w + 1] + g[i + w - 1] + 2 * g[i + w] + g[i + w + 1];
    const v = Math.min(255, (Math.abs(gx) + Math.abs(gy)) >> 2); mag[i] = v; hist[v]++;
  }
  let acc = 0, et = 255; const lim = g.length * 0.9; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= lim) { et = v; break; } }
  et = Math.max(14, et);
  const edge = new Uint8Array(g.length);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (mag[i] >= et) { edge[i] = 1; edge[i - 1] = 1; edge[i + 1] = 1; edge[i - w] = 1; edge[i + w] = 1; } }
  const out = new Uint8Array(g.length); const qq = new Int32Array(g.length); let qh = 0, qt = 0;
  const seed = (i) => { if (!edge[i] && !out[i]) { out[i] = 1; qq[qt++] = i; } };
  for (let x = 0; x < w; x++) { seed(x); seed((h - 1) * w + x); } for (let y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1); }
  while (qh < qt) { const p = qq[qh++]; const x = p % w, y = (p - x) / w; if (x > 0) seed(p - 1); if (x < w - 1) seed(p + 1); if (y > 0) seed(p - w); if (y < h - 1) seed(p + w); }
  const inside = new Uint8Array(g.length); for (let i = 0; i < g.length; i++) inside[i] = out[i] ? 0 : 1;
  const c2 = scanLargest(inside, w, h);
  if (c2) { const q = scanQuadFromHull(scanHull(c2.pts)); if (scanValid(q, w, h)) { const A = scanArea(q) / (w * h); const fill = c2.area / scanArea(q); if (A <= 0.95 && fill > 0.8) cands.push({ q, score: A * Math.min(1, fill) * 0.98, m: 'B' }); } }
  if (!cands.length) return null;
  cands.sort((a, b) => b.score - a.score);
  const q = cands[0].q; const cx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4;
  return q.map(([x, y]) => [x + (cx - x) * 0.012, y + (cy - y) * 0.012]); // Randstreifen vom Hintergrund wegschneiden
}
/* Homographie: bildet das Ausgaberechteck auf das Viereck im Foto ab */
function scanHomography(dst, src) {
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = dst[i], [u, v] = src[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
  }
  for (let c = 0; c < 8; c++) { // Gauß-Elimination
    let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    for (let r = 0; r < 8; r++) { if (r === c) continue; const f = A[r][c] / A[c][c]; for (let k = c; k < 8; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c]; }
  }
  return b.map((v, i) => v / A[i][i]);
}
function scanWarp(src, quad, W, H) {
  const hm = scanHomography([[0, 0], [W, 0], [W, H], [0, H]], quad);
  const sd = src.data, sw = src.width, sh = src.height; const out = new ImageData(W, H); const od = out.data;
  for (let y = 0; y < H; y++) {
    let nx = hm[1] * y + hm[2], ny = hm[4] * y + hm[5], dz = hm[7] * y + 1; let o = y * W * 4;
    for (let x = 0; x < W; x++, o += 4) {
      const z = dz + hm[6] * x; let fx = (nx + hm[0] * x) / z, fy = (ny + hm[3] * x) / z;
      if (fx < 0) fx = 0; else if (fx > sw - 1.001) fx = sw - 1.001; if (fy < 0) fy = 0; else if (fy > sh - 1.001) fy = sh - 1.001;
      const x0 = fx | 0, y0 = fy | 0, ax = fx - x0, ay = fy - y0; const i0 = (y0 * sw + x0) * 4, i1 = i0 + sw * 4;
      for (let k = 0; k < 3; k++) {
        const top = sd[i0 + k] + (sd[i0 + 4 + k] - sd[i0 + k]) * ax, bot = sd[i1 + k] + (sd[i1 + 4 + k] - sd[i1 + k]) * ax;
        od[o + k] = top + (bot - top) * ay;
      }
      od[o + 3] = 255;
    }
  }
  return out;
}
/* Erkennung für ein ganzes Foto: liefert das Viereck normiert (0–1) */
async function scanDetectBlob(blob, frame) {
  const bmp = await createImageBitmap(blob); const W = bmp.width, H = bmp.height;
  try {
    const sc = Math.min(1, 560 / Math.max(W, H)); const w = Math.max(8, Math.round(W * sc)), h = Math.max(8, Math.round(H * sc));
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bmp, 0, 0, w, h);
    const q = scanDetect(x.getImageData(0, 0, w, h));
    if (q) {
      const nq = q.map(([a, b]) => [a / w, b / h]);
      if (frame) { const cx = (nq[0][0] + nq[2][0]) / 2, cy = (nq[0][1] + nq[2][1]) / 2; if (cx < frame.x || cx > frame.x + frame.w || cy < frame.y || cy > frame.y + frame.h) return { mode: 'frame', rect: frame }; }
      return { mode: 'doc', quad: nq };
    }
    return frame ? { mode: 'frame', rect: frame } : null;
  } finally { if (bmp.close) bmp.close(); }
}
/* Foto laden und zuschneiden/entzerren → Canvas (max. 2200 px) */
async function scanRender(src, crop, maxOut = 3000) {
  const bmp = await createImageBitmap(src); const BW = bmp.width, BH = bmp.height;
  try {
    if (crop && crop.quad) {
      const sc = Math.min(1, 3000 / Math.max(BW, BH)); const sw = Math.round(BW * sc), sh = Math.round(BH * sc);
      const c0 = document.createElement('canvas'); c0.width = sw; c0.height = sh; const x0 = c0.getContext('2d', { willReadFrequently: true }); x0.imageSmoothingQuality = 'high'; x0.drawImage(bmp, 0, 0, sw, sh);
      const q = crop.quad.map(([a, b]) => [a * sw, b * sh]);
      const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      let W = Math.max(d(q[0], q[1]), d(q[3], q[2])), H = Math.max(d(q[0], q[3]), d(q[1], q[2]));
      const k = Math.min(1, maxOut / Math.max(W, H)); W = Math.max(16, Math.round(W * k)); H = Math.max(16, Math.round(H * k));
      const out = scanWarp(x0.getImageData(0, 0, sw, sh), q, W, H);
      const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(out, 0, 0); return c;
    }
    let sx = 0, sy = 0, sw = BW, sh = BH;
    if (crop && crop.rect) { sx = Math.max(0, crop.rect.x * BW); sy = Math.max(0, crop.rect.y * BH); sw = Math.min(BW - sx, crop.rect.w * BW); sh = Math.min(BH - sy, crop.rect.h * BH); }
    const k = Math.min(1, maxOut / Math.max(sw, sh)); const W = Math.round(sw * k), H = Math.round(sh * k);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, sx, sy, sw, sh, 0, 0, W, H); return c;
  } finally { if (bmp.close) bmp.close(); }
}
/* Live-Erkennung im Kamerabild (kleines Bild) */
const scanLiveCanvas = document.createElement('canvas');
function scanLive(video) {
  const vw = video.videoWidth, vh = video.videoHeight; if (!vw) return null;
  const sc = 300 / Math.max(vw, vh); const w = Math.round(vw * sc), h = Math.round(vh * sc);
  scanLiveCanvas.width = w; scanLiveCanvas.height = h; const x = scanLiveCanvas.getContext('2d', { willReadFrequently: true }); x.drawImage(video, 0, 0, w, h);
  const q = scanDetect(x.getImageData(0, 0, w, h));
  return q ? q.map(([a, b]) => [a / w, b / h]) : null;
}
/* Zuschneiden von Hand: vier Ecken verschieben */
function openCropper(blob, quad) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob); let q = (quad || [[0.04, 0.04], [0.96, 0.04], [0.96, 0.96], [0.04, 0.96]]).map((p) => p.slice());
    const v = document.createElement('div'); v.className = 'crop';
    v.innerHTML = `<div class="crop-top"><button class="cbtn" data-k="x" aria-label="Abbrechen">${icon('x')}</button><b>Zuschneiden</b><span class="small">Ecken an das Blatt ziehen</span></div>
      <div class="crop-stage"><img alt=""><svg><polygon></polygon></svg>${[0, 1, 2, 3].map((i) => `<div class="h" data-i="${i}"></div>`).join('')}<div class="loupe"></div></div>
      <div class="crop-bot"><button data-k="full">Ganzes Bild</button><button data-k="auto">${icon('sparkle')}Automatisch</button><button class="ok" data-k="ok">${icon('check')}Übernehmen</button></div>`;
    document.body.appendChild(v);
    const stage = v.querySelector('.crop-stage'), img = v.querySelector('img'), poly = v.querySelector('polygon'), hs = [...v.querySelectorAll('.h')], loupe = v.querySelector('.loupe');
    let R = null;
    const layout = () => {
      const sr = stage.getBoundingClientRect(); const iw = img.naturalWidth, ih = img.naturalHeight; if (!iw) return;
      const k = Math.min(sr.width / iw, sr.height / ih); const w = iw * k, h = ih * k; R = { x: (sr.width - w) / 2, y: (sr.height - h) / 2, w, h };
      Object.assign(img.style, { left: R.x + 'px', top: R.y + 'px', width: w + 'px', height: h + 'px' }); draw();
    };
    const draw = () => {
      if (!R) return; const pts = q.map(([a, b]) => [R.x + a * R.w, R.y + b * R.h]);
      poly.setAttribute('points', pts.map((p) => p.join(',')).join(' '));
      hs.forEach((el, i) => { el.style.left = pts[i][0] + 'px'; el.style.top = pts[i][1] + 'px'; });
    };
    img.onload = layout; img.src = url; window.addEventListener('resize', layout);
    let drag = -1;
    stage.addEventListener('pointerdown', (e) => {
      if (!R) return; const sr = stage.getBoundingClientRect(); const px = e.clientX - sr.left, py = e.clientY - sr.top;
      let bi = -1, bd = 60; q.forEach(([a, b], i) => { const dd = Math.hypot(R.x + a * R.w - px, R.y + b * R.h - py); if (dd < bd) { bd = dd; bi = i; } });
      if (bi < 0) return; drag = bi; stage.setPointerCapture(e.pointerId); e.preventDefault(); move(e);
    });
    const move = (e) => {
      if (drag < 0) return; const sr = stage.getBoundingClientRect();
      q[drag] = [Math.max(0, Math.min(1, (e.clientX - sr.left - R.x) / R.w)), Math.max(0, Math.min(1, (e.clientY - sr.top - R.y) / R.h))]; draw();
      loupe.style.display = 'block'; const lx = e.clientX - sr.left, ly = e.clientY - sr.top;
      Object.assign(loupe.style, { left: (lx - 50) + 'px', top: (ly - 140) + 'px', backgroundImage: `url(${url})`, backgroundSize: `${R.w * 2.5}px ${R.h * 2.5}px`, backgroundPosition: `${-(q[drag][0] * R.w * 2.5 - 50)}px ${-(q[drag][1] * R.h * 2.5 - 50)}px` });
    };
    stage.addEventListener('pointermove', move);
    const up = () => { drag = -1; loupe.style.display = 'none'; };
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    const close = (val) => { window.removeEventListener('resize', layout); window.removeEventListener('popstate', onPop); v.remove(); URL.revokeObjectURL(url); resolve(val); };
    const onPop = () => close(null);
    history.pushState({ crop: 1 }, ''); window.addEventListener('popstate', onPop);
    v.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k;
      if (k === 'x') history.back();
      else if (k === 'full') { q = [[0, 0], [1, 0], [1, 1], [0, 1]]; draw(); }
      else if (k === 'auto') { const r = await scanDetectBlob(blob); if (r && r.quad) { q = r.quad; draw(); } else toast('Kein Blatt erkannt – bitte Ecken von Hand setzen'); }
      else if (k === 'ok') { const full = q.every(([a, b], i) => Math.abs(a - [0, 1, 1, 0][i]) < 0.005 && Math.abs(b - [0, 0, 1, 1][i]) < 0.005); window.removeEventListener('popstate', onPop); history.back(); setTimeout(() => close(full ? { full: true } : { quad: scanOrder(q.map((p) => p.slice())) || q }), 0); }
    });
  });
}
