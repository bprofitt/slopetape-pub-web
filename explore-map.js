// Spitzingsee terrain: DGM1 © Bayerische Vermessungsverwaltung, CC BY 4.0.
// Pistes: © OpenStreetMap contributors, ODbL. Positions are local metres.
// Every track, stop, speed band and rider position below is illustrative.
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
export const views = {
  resort: [2420, 1570, 3880, 2010],
  sutten: [1600, 1705, 2260, 1030],
  stumpfling: [3250, 1450, 1950, 900],
};
const stops = [[684, 2048], [1580, 1760], [1960, 1170], [2310, 1380],
  [2530, 1532], [2787, 1654], [3181, 830], [3715, 914], [2920, 1975],
  [3369, 1345], [3791, 1472], [3448, 1990]];
const people = [
  ['You', 1734, 1528, '#48f5d6'],
  ['Mika', 2185, 1183, '#ff72bc'],
  ['Alex', 3260, 1377, '#acbfff'],
];

// The recorder stores custom meshes in the same 400 by 300 frame as DGM1,
// with all three axes scaled together. Missing samples stay transparent.
export function relief(data, factor = 1) {
  // Resample the 10 m terrain once. The contours and light use the same height
  // field as the descent. Fade into the background at the data boundary.
  const image = document.createElement('canvas');
  const w = image.width = 1200, h = image.height = 900;
  const g = image.getContext('2d'), pixels = g.createImageData(w, h);
  const bytes = ArrayBuffer.isView(data) ? null : new DataView(data);
  const z = Float32Array.from({ length: 400 * 300 }, (_, i) =>
    (bytes ? bytes.getUint16(i * 2, true) : data[i]) / 10);
  let reference = 1100;
  if (!bytes) {
    let count = 0, sum = 0;
    for (const n of z) if (Number.isFinite(n)) { sum += n; count++; }
    reference = count ? sum / count * factor : 0;
  }
  for (let y = 0; y < h; y++) {
    const v = clamp((y - 1) / 3, 0, 298.999), j = Math.floor(v), b = v - j;
    for (let x = 0; x < w; x++) {
      const u = clamp((x - 1) / 3, 0, 398.999), i = Math.floor(u), a = u - i;
      const k = i + j * 400;
      const north = z[k] * (1 - a) + z[k + 1] * a;
      const south = z[k + 400] * (1 - a) + z[k + 401] * a;
      const height = (north * (1 - b) + south * b) * factor;
      if (!Number.isFinite(height)) continue;
      const dx = (z[k + 1] - z[k]) * (1 - b) + (z[k + 401] - z[k + 400]) * b;
      const dy = south - north;
      const slope = Math.sqrt(dx * dx + dy * dy);
      const light = clamp((dx + dy + 6) / Math.sqrt(100 + slope * slope * 2), 0, 1);
      const band = Math.round(height / 30);
      const contour = Math.max(0, 1 - Math.abs(height - 30 * band) / (0.25 + 0.51 * slope));
      const shade = light * 0.85 + clamp((height - reference) / 1300, -.45, .55) + contour * (band % 5 ? .52 : .82);
      const p = (y * w + x) * 4;
      pixels.data[p] = 4 + shade * 20;
      pixels.data[p + 1] = 11 + shade * 36;
      pixels.data[p + 2] = 25 + shade * 47;
      pixels.data[p + 3] = 255 * Math.min(1, Math.min(x, w - x, y, h - y) / 60);
    }
  }
  g.putImageData(pixels, 0, 0);
  return image;
}

export function track(points, seed = 0) {
  const path = new Path2D();
  path.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1];
    const dx = points[i][0] - x, dy = points[i][1] - y, d = Math.hypot(dx, dy);
    if (!d) continue;
    // Seeded curves across each piste, preserving the mapped junctions.
    const n = seed ? Math.ceil(d / 5) : 1;
    for (let k = 1; k <= n; k++) {
      const u = k / n;
      const r = seed ? Math.sin(Math.PI * u) * (12 * Math.sin(seed * 3.2 + i + u * d / 13)
        + 7 * Math.cos(seed * 10 + k / 8)) / d : 0;
      path.lineTo(x + dx * u - dy * r, y + dy * u + dx * r);
    }
  }
  return path;
}

function dot(g, cx, cy, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(cx, cy, r, 0, 2 * Math.PI);
  g.fill();
}

export function mapTrails(g, scale, lifts, pistes) {
  function stroke(path, color, width) {
    g.strokeStyle = color;
    g.lineWidth = width / scale;
    g.stroke(path);
  }
  g.setLineDash([4 / scale, 4 / scale]);
  for (const lift of lifts) stroke(lift.path, '#cad7ff92', 1);
  g.setLineDash([]);
  for (const { points } of lifts) {
    for (const [a, b] of [points[0], points.at(-1)]) {
      g.fillStyle = '#bcd0ed';
      g.fillRect(a - 2 / scale, b - 2 / scale, 4 / scale, 4 / scale);
    }
  }
  for (const { path } of pistes) stroke(path, '#9bbcde80', 1.5);
}

export function stopGlow(g, a, b, radius) {
  const halo = g.createRadialGradient(a, b, 0, a, b, radius);
  halo.addColorStop(0, '#fff0d6');
  halo.addColorStop(.15, '#ff95b7');
  halo.addColorStop(.45, '#ff378aaa');
  halo.addColorStop(1, '#ff259900');
  dot(g, a, b, radius, halo);
}

export const spitzingLabels = [
  ['Stümpfling', 2450, 1535, 16],
  ['Sutten', 1215, 1850, -19],
  ['Roßkopf', 2919, 1975, 19],
  ['Dreitannenhang', 2790, 854, -17],
  ['Nordhang', 2050, 1196, -16],
  ['Grünsee-Abfahrt', 3680, 2225, -17],
  ['Osthang', 2740, 1377, -16],
  ['Kurvenlift', 3500, 1080, -17],
  ['Suttenbahn', 1560, 1795, 20],
  ['Stümpflingbahn', 3400, 1460, 19],
];

export function mapLabels(g, w, h, markers, places, scale, barMetres) {
  const boxes = [[w - 60, 0, w, 157], [0, h - 54, 100, h], [w - 55, h - 70, w, h]];
  function available(left, top, right, bottom) {
    if (left < 4 || top < 4 || right > w - 4 || bottom > h - 20) return false;
    if (boxes.some(([l, t, r, b]) => left < r && right > l && top < b && bottom > t)) return false;
    boxes.push([left, top, right, bottom]);
    return true;
  }
  const font = '"Space Grotesk",sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (markers.length) {
    g.font = '700 12px ' + font;
    for (const [name, px, py, color, dir = 1, nudge = 0] of markers) {
      if (px < 0 || px > w || py < 0 || py > h) continue;
      const half = g.measureText(name).width / 2 + 9;
      dot(g, px, py, 18, color + '2a');
      dot(g, px, py, 8, '#10182d');
      dot(g, px, py, 5, color);
      for (const offset of [26 * dir, -26 * dir, 60 * dir, -60 * dir]) {
        const cx = clamp(px + nudge, half + 8, w - half - 8), cy = py + offset;
        if (!available(cx - half - 3, cy - 14, cx + half + 3, cy + 14)) continue;
        g.strokeStyle = color;
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(cx, cy);
        g.stroke();
        g.beginPath();
        if (g.roundRect) g.roundRect(cx - half, cy - 11, half * 2, 22, 6);
        else g.rect(cx - half, cy - 11, half * 2, 22);
        g.fillStyle = color;
        g.fill();
        g.fillStyle = '#09152b';
        g.fillText(name, cx, cy + .5);
        break;
      }
    }
  }
  for (const [label, px, py, dy] of places) {
    const lift = /bahn|lift/.test(label);
    g.font = (lift ? '400 11px ' : '700 12px ') + font;
    const half = g.measureText(label).width / 2 + 4;
    if (!available(px - half, py + dy - 10, px + half, py + dy + 10)) continue;
    g.lineWidth = 4;
    g.strokeStyle = '#071126cc';
    g.strokeText(label, px, py + dy);
    g.fillStyle = lift ? '#b9c9de' : '#f2f6ff';
    g.fillText(label, px, py + dy);
  }
  if (scale) {
    const distance = barMetres || [500, 250, 100, 50, 25, 10].find(d => d * scale < 85) || 10;
    g.fillStyle = '#d7e4f7';
    g.textAlign = 'left';
    g.font = '700 11px ' + font;
    g.fillText(distance >= 1000 ? distance / 1000 + ' km' : Number(distance.toPrecision(3)) + ' m', 15, h - 39);
    g.fillRect(15, h - 29, distance * scale, 1.5);
    for (const a of [15, 15 + distance * scale]) g.fillRect(a, h - 33, 1.5, 5);
  }
  g.font = '700 11px ' + font;
  g.textAlign = 'center';
  dot(g, w - 27, h - 46, 22, '#091327bf');
  g.fillStyle = '#d7e4f7';
  g.fillText('N', w - 27, h - 57);
  g.beginPath();
  g.moveTo(w - 27, h - 48);
  g.lineTo(w - 21, h - 30);
  g.lineTo(w - 27, h - 34);
  g.lineTo(w - 33, h - 30);
  g.fill();
}


export async function createMap(canvas) {
  const load = async (path, method) => {
    const response = await fetch(new URL('./mountain/' + path, import.meta.url));
    if (!response.ok) throw Error('Spitzingsee map unavailable.');
    return response[method]();
  };
  const [lines, data] = await Promise.all([load('trails.json', 'json'), load('height.bin', 'arrayBuffer')]);
  const terrain = relief(data);
  const g = canvas.getContext('2d');
  const routes = lines.map(([name, type, points], index) => {
    const highlight = name === 'Sutten-Talabfahrt' || name === 'Stümpfling-Talabfahrt';
    return { name, type, points, path: track(points), intensity: highlight ? 1 :
      (name ? .65 : .26) + Math.sin(index * 3.1) * .17 };
  });
  const lifts = routes.filter(r => r.type === 'lift');
  const pistes = routes.filter(r => !['lift', 'piste'].includes(r.type));
  const rides = ['Sutten-Talabfahrt', 'Stümpfling-Talabfahrt'].map(name =>
    pistes.filter(r => r.name === name).sort((a, b) => b.points.length - a.points.length)[0]);
  for (const route of pistes) {
    route.threads = Array.from({ length: 5 }, (_, i) => track(route.points, i + 1));
  }

  let state = { mode: 'heatmap', layer: 'traffic', focus: 'resort', line: false, friends: true, pin: true };
  let w, h, x, y, scale, dpr, zoom = 1, frame;
  const project = ([a, b]) => [w / 2 + (a - x) * scale, h / 2 + (b - y) * scale];
  function stroke(path, color, width) {
    g.strokeStyle = color;
    g.lineWidth = width / scale;
    g.stroke(path);
  }
  function trails() {
    // All paths here are in metres. Clamp widths in display pixels.
    const width = clamp(scale * 14, 2, 7);
    mapTrails(g, scale, lifts, pistes);
    // A single illustrative descent uses the same piste as the sample line.
    const run = rides[state.focus === 'stumpfling' ? 1 : 0];
    const solo = state.source === 'run';
    if (state.mode === 'heatmap' && state.layer !== 'stops') {
      const traffic = state.layer === 'traffic';
      for (const route of solo ? [run] : pistes) {
        const {intensity, threads, points} = route;
        const path = solo ? threads[2] : route.path;
        const gradient = g.createLinearGradient(...points[0], ...points.at(-1));
        const colors = traffic
          ? ['#ffbe31', '#fff8a0', '#ffbb2a', '#fff390', '#ff921d']
          : ['#68c4ff', '#64ffe0', '#ffda54', '#75f0d7', '#7299ff'];
        colors.forEach((value, i) => gradient.addColorStop(i / 4, value));
        g.globalAlpha = intensity;
        const halo = traffic ? '#ff820b' : '#22b8fc';
        stroke(path, halo + '11', width * 8);
        stroke(path, halo + '27', width * 4);
        stroke(path, halo + '51', width * 2);
        stroke(path, gradient, width * .62);
        g.globalAlpha = .46 * intensity;
        if (!solo) for (const thread of threads) stroke(thread, gradient, .92);
      }
      g.globalAlpha = 1;
    }
    if (state.mode === 'heatmap' && state.layer === 'stops') {
      const pauses = [.26,.72].map(t=>run.points[Math.floor((run.points.length-1)*t)]);
      for (const [a, b] of solo ? pauses : stops) {
        const radius = (8 + 14 * Math.abs(Math.sin(a * .13))) * Math.sqrt(zoom) / scale;
        stopGlow(g, a, b, radius);
      }
    }
    if (state.mode === 'ghost' && state.ghost) {
      const path = track(state.ghost);
      stroke(path, '#0f273c', 7);
      stroke(path, '#4cffe5', 3);
      for (const [a,b] of [state.ghost[0],state.ghost.at(-1)]) {
        dot(g, a,b,7/scale,'#0f273c');
        dot(g, a,b,4/scale,'#4cffe5');
      }
    }
    if (state.line) {
      const line = run;
      stroke(line.threads[2], '#0a2941', 4.8);
      stroke(line.threads[2], '#4cffe5', 2.4);
      for (const [a, b] of [line.points[0], line.points.at(-1)]) {
        dot(g, a, b, 6 / scale, '#102137');
        dot(g, a, b, 4 / scale, '#4cffe5');
      }
    }
  }

  function labels() {
    const markers = [];
    if (state.mode === 'friends') {
      for (const [name, a, b, color] of people.slice(0, state.friends ? 3 : 1)) {
        markers.push([name, ...project([a, b]), color, name === 'You' ? 1 : -1]);
      }
      if (state.pin) markers.push(['Meet here', ...project([2505, 1544]), '#ffd965', 1,
        clamp(74 - (2505 - 1734) * scale, 0, 25)]);
    }
    const places = spitzingLabels.map(([name, a, b, dy]) => [name, ...project([a, b]), dy]);
    mapLabels(g, w, h, markers, places, scale);
  }

  function render() {
    frame = null;
    if (!w || !h) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#071225';
    g.fillRect(0, 0, w, h);
    g.lineJoin = g.lineCap = 'round';
    g.save();
    g.translate(w / 2, h / 2);
    g.scale(scale, scale);
    g.translate(-x, -y);
    g.drawImage(terrain, 0, 0, 4000, 3000);
    trails();
    g.restore();
    labels();
  }
  function redraw() {
    x = clamp(x, 500, 4140);
    y = clamp(y, 620, 2500);
    frame ??= requestAnimationFrame(render);
  }
  function fit() {
    const [, , width, height] = views[state.focus];
    scale = zoom * Math.min(w / width, h / height);
    redraw();
  }
  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (canvas.width !== pw) canvas.width = pw;
    if (canvas.height !== ph) canvas.height = ph;
    fit();
  }
  function reset() {
    [x, y] = views[state.focus];
    zoom = 1;
    fit();
  }
  function magnify(factor, px = w / 2, py = h / 2) {
    if (!scale) return;
    const before = scale;
    zoom = clamp(zoom * factor, .8, 7);
    fit();
    x += (px - w / 2) * (1 / before - 1 / scale);
    y += (py - h / 2) * (1 / before - 1 / scale);
    redraw();
  }
  function set(options) {
    const previous = state.focus;
    state = { ...state, ...options };
    if (state.focus !== previous) reset();
    else redraw();
  }

  canvas.tabIndex = 0;
  canvas.style.touchAction = 'none';
  canvas.style.cursor = 'grab';
  if (!canvas.hasAttribute('aria-label')) canvas.setAttribute('aria-label', 'Spitzingsee demo map');
  canvas.setAttribute('aria-description', 'Drag or use arrow keys to pan, plus and minus to zoom, Home to reset.');
  const pointers = new Map();
  const gesture = () => {
    const [a, b = a] = pointers.values();
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])];
  };
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0 || pointers.size >= 2) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId) || !scale) return;
    const [a, b, d] = gesture();
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    const [nx, ny, nd] = gesture();
    x -= (nx - a) / scale;
    y -= (ny - b) / scale;
    if (d > 1 && nd > 1) {
      const rect = canvas.getBoundingClientRect();
      magnify(nd / d, nx - rect.left, ny - rect.top);
    } else redraw();
  });
  canvas.addEventListener('lostpointercapture', e => {
    pointers.delete(e.pointerId);
    if (!pointers.size) canvas.style.cursor = 'grab';
  });
  canvas.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !scale) return;
    switch (e.key) {
      case 'ArrowLeft': x -= 42 / scale; break;
      case 'ArrowRight': x += 42 / scale; break;
      case 'ArrowUp': y -= 42 / scale; break;
      case 'ArrowDown': y += 42 / scale; break;
      case '+': case '=': magnify(1.3); break;
      case '-': magnify(1 / 1.3); break;
      case 'Home': reset(); break;
      default: return;
    }
    e.preventDefault();
    redraw();
  });
  resize();
  reset();
  new ResizeObserver(resize).observe(canvas);
  document.fonts.ready.then(redraw);
  return { set, zoom: magnify, reset, resize };
}
