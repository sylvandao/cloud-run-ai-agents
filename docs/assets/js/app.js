/* Page shell: list view <-> project detail view (hash routing), data-driven
 * SVG thumbnails, "On this page" scroll-spy and previous/next pager.
 * #p2 (or #p2-anything) opens project 2; any other hash shows the list.
 */
(function () {
  const PROJECTS = ['p1', 'p2', 'p3', 'p4', 'p5'];
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const NS = 'http://www.w3.org/2000/svg';
  const DATA = {};

  /* ---------------- routing ---------------- */
  const projectFromHash = () => {
    const h = decodeURIComponent(location.hash.slice(1));
    return PROJECTS.find((p) => h === p || h.startsWith(p + '-')) || null;
  };
  const shortTitle = (pid) => ($(`.pcard[href="#${pid}"] [data-i18n="${pid}.short"]`) || {}).textContent || pid;

  function renderPager(pid) {
    const i = PROJECTS.indexOf(pid), pager = $('#pager');
    pager.replaceChildren();
    const mk = (target, dir) => {
      const a = document.createElement('a');
      a.href = '#' + target; a.className = dir;
      const lab = document.createElement('small'); lab.textContent = window.I18N.t(dir);
      const ttl = document.createElement('span');
      ttl.textContent = dir === 'prev' ? `← ${target.slice(1).padStart(2, '0')} ${shortTitle(target)}` : `${target.slice(1).padStart(2, '0')} ${shortTitle(target)} →`;
      a.append(lab, ttl);
      return a;
    };
    pager.append(i > 0 ? mk(PROJECTS[i - 1], 'prev') : document.createElement('span'));
    if (i < PROJECTS.length - 1) pager.append(mk(PROJECTS[i + 1], 'next'));
  }

  let lastView = null;
  function route() {
    const pid = projectFromHash();
    $('#list-view').hidden = !!pid;
    $('#detail-view').hidden = !pid;
    $$('#detail-view section.project').forEach((sec) => { sec.hidden = sec.id !== pid; });
    if (pid) {
      renderPager(pid);
      document.title = `${shortTitle(pid)} · Sylvan (Tung) Dao`;
      if (lastView !== pid) window.scrollTo(0, 0);
      // charts were laid out while hidden: redraw at the real width
      requestAnimationFrame(() => document.dispatchEvent(new CustomEvent('relayout')));
    } else {
      document.title = 'Projects · Sylvan (Tung) Dao';
      const target = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (lastView && lastView !== 'list') {
        // coming back from a project: land on its category (or the hash target)
        requestAnimationFrame(() => (target ? target.scrollIntoView() : window.scrollTo(0, 0)));
      }
    }
    lastView = pid || 'list';
  }

  /* ---------------- thumbnails ---------------- */
  function svg(w = 320, h = 200) {
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', `0 0 ${w} ${h}`);
    s.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    return s;
  }
  function el(parent, tag, attrs, style) {
    const n = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
    if (style) n.setAttribute('style', style); // CSS vars in style follow the theme automatically
    parent.appendChild(n);
    return n;
  }
  const S = {
    accent: 'fill:var(--series-1)', orange: 'fill:var(--series-2)', soft: 'fill:var(--accent-soft)',
    track: 'fill:var(--line)', muted: 'fill:var(--text-secondary)', surface: 'fill:var(--surface-1)',
  };

  const THUMBS = {
    p1() { // critic -> state -> reviser pipeline
      const s = svg();
      const nodes = [[34, 'accent'], [128, 'state'], [222, 'accent']];
      el(s, 'circle', { cx: 14, cy: 100, r: 6 }, S.muted);
      el(s, 'line', { x1: 20, y1: 100, x2: 34, y2: 100 }, 'stroke:var(--text-secondary);stroke-width:2');
      nodes.forEach(([x, kind], i) => {
        el(s, 'rect', { x, y: 72, width: 64, height: 56, rx: 12 },
          kind === 'state' ? 'fill:var(--surface-1);stroke:var(--text-secondary);stroke-width:2;stroke-dasharray:5 4'
                           : 'fill:var(--accent-soft);stroke:var(--series-1);stroke-width:2.5');
        [0, 1, 2].forEach((k) => el(s, 'rect', { x: x + 12, y: 86 + k * 11, width: k === 2 ? 22 : 40, height: 5, rx: 2.5 },
          kind === 'state' ? S.track : S.accent));
        if (i < 2) {
          el(s, 'line', { x1: x + 66, y1: 100, x2: x + 90, y2: 100 }, 'stroke:var(--text-secondary);stroke-width:2');
          el(s, 'path', { d: `M${x + 86},95 L${x + 93},100 L${x + 86},105 Z` }, S.muted);
        }
      });
      el(s, 'rect', { x: 296, y: 86, width: 18, height: 28, rx: 4 }, S.orange);
      el(s, 'line', { x1: 288, y1: 100, x2: 296, y2: 100 }, 'stroke:var(--text-secondary);stroke-width:2');
      return s;
    },
    p2() { // ranked retrieval bars, excluded items struck through
      const s = svg();
      const r = window.Logic.retrieve("I'm lactose intolerant, something sweet please", DATA.menu);
      const rows = [...r.all].sort((a, b) => (a.blockedBy.length - b.blockedBy.length) || (b.score - a.score)).slice(0, 7);
      rows.forEach((x, i) => {
        const y = 26 + i * 22, max = 220;
        el(s, 'rect', { x: 34, y: y + 2, width: 44, height: 6, rx: 3 }, S.track);
        el(s, 'rect', { x: 90, y, width: max, height: 10, rx: 5 }, S.track);
        if (x.blockedBy.length) el(s, 'line', { x1: 30, y1: y + 5, x2: 82, y2: y + 5 }, 'stroke:var(--critical);stroke-width:2');
        else el(s, 'rect', { x: 90, y, width: Math.max(10, (x.score / 2) * max * 0.85), height: 10, rx: 5 }, x.score > 0 ? S.accent : 'fill:var(--seq-2)');
      });
      return s;
    },
    p3() { // real station dot map + top-3 markers
      const s = svg();
      const st = DATA.stations.stations;
      const lats = st.map((d) => d.lat), lons = st.map((d) => d.lon);
      const [la0, la1, lo0, lo1] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
      const k = Math.cos(((la0 + la1) / 2) * Math.PI / 180);
      const sc = Math.min(300 / ((lo1 - lo0) * k), 184 / (la1 - la0));
      const ox = (320 - (lo1 - lo0) * k * sc) / 2;
      const x = (lon) => ox + (lon - lo0) * k * sc, y = (lat) => 192 - (lat - la0) * sc;
      const g = el(s, 'g', {}, 'fill:var(--seq-3)');
      st.forEach((d, i) => { if (i % 2 === 0) el(g, 'circle', { cx: x(d.lon).toFixed(1), cy: y(d.lat).toFixed(1), r: 1.3 }); });
      [...st].sort((a, b) => b.cap - a.cap).slice(0, 3)
        .forEach((d) => el(s, 'circle', { cx: x(d.lon), cy: y(d.lat), r: 5.5 }, 'fill:var(--series-2);stroke:var(--surface-2);stroke-width:2'));
      return s;
    },
    p4() { // wait-time lines, threshold, bottleneck markers
      const s = svg();
      const rows = DATA.pos, sat = rows.filter((r) => r.Day === 'Saturday'), sun = rows.filter((r) => r.Day === 'Sunday');
      const X = (i) => 20 + i * (280 / (sat.length - 1)), Y = (v) => 180 - v * 8.5;
      el(s, 'line', { x1: 20, x2: 300, y1: Y(10), y2: Y(10) }, 'stroke:var(--text-secondary);stroke-width:1.5;stroke-dasharray:5 5');
      [[sat, '--series-1'], [sun, '--series-2']].forEach(([ser, c]) => {
        el(s, 'path', { d: ser.map((r, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(r.Wait_Time_Minutes).toFixed(1)}`).join('') },
          `fill:none;stroke:var(${c});stroke-width:3;stroke-linejoin:round;stroke-linecap:round`);
        ser.forEach((r, i) => { if (r.Wait_Time_Minutes > 10) el(s, 'circle', { cx: X(i), cy: Y(r.Wait_Time_Minutes), r: 5 }, `fill:var(${c});stroke:var(--surface-2);stroke-width:2`); });
      });
      return s;
    },
    p5() { // owner-bound rule checks: allow / deny
      const s = svg();
      const rows = [[true, 'var(--series-1)'], [false, 'var(--series-2)'], [false, 'var(--text-secondary)']];
      rows.forEach(([ok, who], i) => {
        const y = 42 + i * 46;
        el(s, 'circle', { cx: 46, cy: y + 12, r: 12 }, `fill:${who}`);
        el(s, 'rect', { x: 72, y: y + 6, width: 150, height: 12, rx: 6 }, S.track);
        el(s, 'rect', { x: 72, y: y + 6, width: 60, height: 12, rx: 6 }, 'fill:var(--seq-2)');
        el(s, 'rect', { x: 236, y: y - 1, width: 48, height: 26, rx: 13 }, ok ? 'fill:var(--good)' : 'fill:var(--critical)');
        el(s, 'path', { d: ok ? `M249,${y + 12} l6,6 l12,-12` : `M252,${y + 6} l12,12 M264,${y + 6} l-12,12` },
          'fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round;stroke-linejoin:round');
      });
      return s;
    },
    lora() { // W + B x A = adapted layer
      const s = svg();
      el(s, 'rect', { x: 24, y: 50, width: 96, height: 96, rx: 8 }, 'fill:var(--line)');
      el(s, 'text', { x: 72, y: 106, 'text-anchor': 'middle', 'font-size': 22, 'font-weight': 700 }, S.muted).textContent = 'W';
      el(s, 'path', { d: 'M134,98 h16 M142,90 v16' }, 'stroke:var(--text-secondary);stroke-width:3');
      el(s, 'rect', { x: 162, y: 50, width: 10, height: 96, rx: 3 }, S.accent);
      el(s, 'path', { d: 'M182,92 l12,12 M194,92 l-12,12' }, 'stroke:var(--text-secondary);stroke-width:3');
      el(s, 'rect', { x: 202, y: 94, width: 96, height: 10, rx: 3 }, S.accent);
      el(s, 'text', { x: 250, y: 132, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 600 }, 'fill:var(--series-1)').textContent = 'B · A';
      return s;
    },
  };

  function renderThumbs() {
    $$('.thumb[data-thumb]').forEach((box) => {
      const kind = box.dataset.thumb;
      const needs = { p2: 'menu', p3: 'stations', p4: 'pos' }[kind];
      if (needs && !DATA[needs]) return;
      try { box.replaceChildren(THUMBS[kind]()); } catch (e) { console.warn('thumb', kind, e); }
    });
  }

  /* ---------------- "On this page" scroll-spy ---------------- */
  function spy() {
    const links = $$('.toc a[data-cat]');
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + en.target.id));
      });
    }, { rootMargin: '-80px 0px -60% 0px' });
    $$('section.cat').forEach((sec) => obs.observe(sec));
  }

  document.addEventListener('DOMContentLoaded', async () => {
    route(); spy(); renderThumbs();
    window.addEventListener('hashchange', route);
    let rz; let lastW = innerWidth;
    window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (Math.abs(innerWidth - lastW) > 40 && projectFromHash()) { lastW = innerWidth; document.dispatchEvent(new CustomEvent('relayout')); } }, 200); });
    document.addEventListener('langchange', () => { if (projectFromHash()) route(); });
    const [menu, pos, stations] = await Promise.all([
      fetch('data/menu.json').then((r) => r.json()),
      fetch('data/pos_2025.csv').then((r) => r.text()),
      fetch('data/citibike_stations.json').then((r) => r.json()),
    ]);
    Object.assign(DATA, { menu, pos: window.Logic.parsePos(pos), stations });
    renderThumbs();
  });
})();
