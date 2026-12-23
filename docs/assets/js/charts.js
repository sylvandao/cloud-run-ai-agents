/* Tiny dependency-free SVG charts with hover tooltips.
 * Colours come from CSS custom properties so light/dark themes swap in one place.
 */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  function el(tag, attrs = {}, parent) {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  }
  function text(parent, x, y, str, attrs = {}) {
    const t = el('text', { x, y, ...attrs }, parent);
    t.textContent = str;
    return t;
  }
  function tooltip(container) {
    let tip = container.querySelector('.tooltip');
    if (!tip) { tip = document.createElement('div'); tip.className = 'tooltip'; container.appendChild(tip); }
    return {
      show(lines, px, py) {
        tip.replaceChildren();
        lines.forEach(([label, value], i) => {
          const row = document.createElement('div');
          if (i === 0) { const b = document.createElement('b'); b.textContent = label; row.appendChild(b); }
          else { row.textContent = value === undefined ? label : `${label}: ${value}`; }
          tip.appendChild(row);
        });
        const w = container.clientWidth;
        tip.classList.add('on');
        const tw = tip.offsetWidth;
        tip.style.left = Math.min(Math.max(px + 12, 0), w - tw) + 'px';
        tip.style.top = Math.max(py - 10 - tip.offsetHeight, 0) + 'px';
      },
      hide() { tip.classList.remove('on'); },
    };
  }
  function svgPoint(svg, evt) {
    const r = svg.getBoundingClientRect();
    const vb = svg.viewBox.baseVal;
    return { x: (evt.clientX - r.left) * (vb.width / r.width), y: (evt.clientY - r.top) * (vb.height / r.height),
             px: evt.clientX - r.left, py: evt.clientY - r.top };
  }

  /* ---------- line chart (one y-axis, n series sharing x) ---------- */
  function line(container, opts) {
    const { xs, series, yMax, threshold, unit = '', xFmt = (v) => v, marks = [] } = opts;
    container.replaceChildren();
    const W = Math.max(300, Math.min(container.clientWidth || 560, 640)), H = W < 420 ? 220 : 250, m = { t: 14, r: 52, b: 28, l: 30 };
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': opts.label || '' }, container);
    const x = (i) => m.l + (i / (xs.length - 1)) * (W - m.l - m.r);
    const y = (v) => H - m.b - (v / yMax) * (H - m.t - m.b);
    const ax = el('g', { class: 'axis' }, svg);
    const ticks = opts.yTicks || [0, yMax / 2, yMax];
    ticks.forEach((t) => {
      el('line', { x1: m.l, x2: W - m.r, y1: y(t), y2: y(t), 'stroke-width': 1 }, ax);
      text(ax, m.l - 6, y(t) + 4, String(t), { 'text-anchor': 'end' });
    });
    const step = W < 420 ? 4 : 2;
    xs.forEach((v, i) => { if (i % step === 0) text(ax, x(i), H - 8, xFmt(v), { 'text-anchor': 'middle' }); });
    if (threshold !== undefined) {
      el('line', { x1: m.l, x2: W - m.r, y1: y(threshold), y2: y(threshold), stroke: css('--text-secondary'),
                   'stroke-width': 1, 'stroke-dasharray': '4 4' }, svg);
    }
    series.forEach((s) => {
      const d = s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
      el('path', { d, fill: 'none', stroke: css(s.color), 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
    });
    // direct labels at line ends, nudged apart so they never collide
    const last = xs.length - 1;
    const ends = series.map((s) => ({ name: s.name, y: y(s.values[last]) + 4 })).sort((a, b) => a.y - b.y);
    for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 13) ends[i].y = ends[i - 1].y + 13;
    ends.forEach((e) => text(svg, x(last) + 8, e.y, e.name, { class: 'lbl' }));
    // selective value labels on marked points (e.g. bottlenecks); when two share an x, the lower one labels below
    marks.forEach((mk) => {
      const s = series[mk.series], cx = x(mk.index), v = s.values[mk.index], cy = y(v);
      const twin = marks.find((o) => o !== mk && o.index === mk.index);
      const below = twin && series[twin.series].values[twin.index] > v;
      el('circle', { cx, cy, r: 5, fill: css(s.color), stroke: css('--surface-1'), 'stroke-width': 2 }, svg);
      text(svg, below ? cx + 10 : cx, below ? cy + 4 : cy - 10, mk.label, { class: 'value', 'text-anchor': below ? 'start' : 'middle' });
    });
    // hover layer: crosshair + tooltip
    const cross = el('line', { y1: m.t, y2: H - m.b, stroke: css('--text-secondary'), 'stroke-width': 1, opacity: 0 }, svg);
    const dots = series.map((s) => el('circle', { r: 4.5, fill: css(s.color), stroke: css('--surface-1'), 'stroke-width': 2, opacity: 0 }, svg));
    const hit = el('rect', { x: m.l, y: m.t, width: W - m.l - m.r, height: H - m.t - m.b, fill: 'transparent' }, svg);
    const tip = tooltip(container);
    hit.addEventListener('pointermove', (e) => {
      const p = svgPoint(svg, e);
      const i = Math.max(0, Math.min(xs.length - 1, Math.round(((p.x - m.l) / (W - m.l - m.r)) * (xs.length - 1))));
      cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('opacity', 0.5);
      dots.forEach((d, si) => { d.setAttribute('cx', x(i)); d.setAttribute('cy', y(series[si].values[i])); d.setAttribute('opacity', 1); });
      tip.show([[xFmt(xs[i])], ...series.map((s) => [s.name, `${s.values[i]} ${unit}`]), ...(opts.extra ? opts.extra(i) : [])], p.px, p.py);
    });
    hit.addEventListener('pointerleave', () => { cross.setAttribute('opacity', 0); dots.forEach((d) => d.setAttribute('opacity', 0)); tip.hide(); });
  }

  /* ---------- horizontal bar chart (ranked) ---------- */
  function hbar(container, items, opts = {}) {
    container.replaceChildren();
    const W = Math.max(300, Math.min(container.clientWidth || 520, 600)), rowH = 30, m = { l: W < 420 ? 130 : 168, r: W < 420 ? 46 : 70 };
    const H = items.length * rowH + 6;
    const max = Math.max(opts.max || 1, ...items.map((d) => d.value));
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': opts.label || '' }, container);
    const tip = tooltip(container);
    items.forEach((d, i) => {
      const yy = i * rowH + 8, bw = d.excluded ? 0 : Math.max(2, (d.value / max) * (W - m.l - m.r));
      const g = el('g', {}, svg);
      text(g, m.l - 10, yy + 11, d.label, { class: 'lbl', 'text-anchor': 'end', ...(d.excluded ? { 'text-decoration': 'line-through' } : {}) });
      el('rect', { x: m.l, y: yy + 2, width: W - m.l - m.r, height: 12, rx: 4, fill: css('--surface-2') }, g);
      if (!d.excluded) el('rect', { x: m.l, y: yy + 2, width: bw, height: 12, rx: 4, fill: css(d.highlight ? '--series-1' : '--seq-2') }, g);
      if (d.note) text(g, m.l + 6, yy + 12, d.note, { class: 'lbl' });
      if (d.highlight) text(g, m.l + bw + 6, yy + 12, d.valueLabel, { class: 'value' });
      const hit = el('rect', { x: 0, y: yy - 2, width: W, height: rowH, fill: 'transparent' }, g);
      hit.addEventListener('pointermove', (e) => { const p = svgPoint(svg, e); tip.show(d.tip, p.px, p.py); });
      hit.addEventListener('pointerleave', () => tip.hide());
    });
  }

  /* ---------- station map (scatter on projected lon/lat) ---------- */
  function map(container, stations, opts) {
    container.replaceChildren();
    const W = 520, H = 560, pad = 8;
    const lats = stations.map((s) => s.lat), lons = stations.map((s) => s.lon);
    const [la0, la1, lo0, lo1] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
    const k = Math.cos(((la0 + la1) / 2) * Math.PI / 180);
    const sx = (W - 2 * pad) / ((lo1 - lo0) * k), sy = (H - 2 * pad) / (la1 - la0), s = Math.min(sx, sy);
    const px = (lon) => pad + (lon - lo0) * k * s, py = (lat) => H - pad - (lat - la0) * s;
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': opts.label || '' }, container);
    const bins = opts.bins; // [{max, color}]
    const colorFor = (cap) => css((bins.find((b) => cap <= b.max) || bins[bins.length - 1]).color);
    const g = el('g', {}, svg);
    stations.forEach((st) => el('circle', { cx: px(st.lon).toFixed(1), cy: py(st.lat).toFixed(1), r: 2.1, fill: colorFor(st.cap) }, g));
    // Numbered markers; names are listed under the map (nearby stations would collide).
    opts.top.forEach((st, i) => {
      const cx = px(st.lon) + (i % 2 ? 9 : -9), cy = py(st.lat) - 9 - i * 4;
      el('line', { x1: px(st.lon), y1: py(st.lat), x2: cx, y2: cy, stroke: css('--text-primary'), 'stroke-width': 1 }, svg);
      el('circle', { cx, cy, r: 8, fill: css('--series-2'), stroke: css('--surface-1'), 'stroke-width': 2 }, svg);
      text(svg, cx, cy + 3.5, String(i + 1), { 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 700, fill: '#fff' });
    });
    const tip = tooltip(container);
    let raf = 0;
    svg.addEventListener('pointermove', (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const p = svgPoint(svg, e);
        let best = null, bd = 144; // within 12 svg units
        for (const st of stations) {
          const d = (px(st.lon) - p.x) ** 2 + (py(st.lat) - p.y) ** 2;
          if (d < bd) { bd = d; best = st; }
        }
        if (best) tip.show(opts.tip(best), p.px, p.py); else tip.hide();
      });
    });
    svg.addEventListener('pointerleave', () => tip.hide());
  }

  window.Charts = { line, hbar, map };
})();
