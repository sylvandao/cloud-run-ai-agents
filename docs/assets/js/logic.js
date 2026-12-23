/* Pure logic ported from the Python projects. No DOM access.
 * Loaded by the page (window.Logic) and by tests/parity (CommonJS),
 * so CI can prove the browser demos behave exactly like the real tools.
 */
(function (root) {
  /* ---- projects/02-rag-barista/retrieval.py ---- */
  const SYN = { iced: 'cold', ice: 'cold', chilled: 'cold', cold: 'cold', warm: 'hot', hot: 'hot', strong: 'strong', bold: 'strong',
    intense: 'strong', sweet: 'sweet', dessert: 'sweet', pastry: 'bakery', pastries: 'bakery', bakery: 'bakery', snack: 'bakery',
    food: 'bakery', vegan: 'vegan', plant: 'vegan', seasonal: 'seasonal', pumpkin: 'seasonal', savory: 'savory', savoury: 'savory', sugar: 'sugar-free' };
  const TRIGGERS = { dairy: ['dairy-free', 'dairy free', 'no dairy', 'lactose', 'vegan', 'no milk', 'without milk', 'plant-based'],
    wheat: ['gluten', 'wheat', 'celiac', 'coeliac'] };
  const STOP = new Set('a an the i me my do you have what can is are for and or something drink want would like please recommend some any with'.split(' '));
  const tokenize = (s) => (s.toLowerCase().match(/[a-z]+(?:-[a-z]+)?/g) || []).filter((w) => !STOP.has(w));
  const detect = (q) => Object.keys(TRIGGERS).filter((a) => TRIGGERS[a].some((tr) => q.toLowerCase().includes(tr)));
  function scoreItem(item, toks) {
    const tags = new Set(item.tags), txt = `${item.name} ${item.description}`.toLowerCase();
    return toks.reduce((s, tok) => s + (SYN[tok] && tags.has(SYN[tok]) ? 2 : tok.length > 2 && txt.includes(tok) ? 1 : 0), 0);
  }
  function retrieve(q, menu, limit = 3) {
    const excluded = new Set(detect(q)), toks = tokenize(q);
    const all = menu.map((it) => ({ it, score: scoreItem(it, toks), blockedBy: it.allergens.filter((a) => excluded.has(a)) }));
    const safe = all.filter((r) => !r.blockedBy.length).sort((a, b) => b.score - a.score || a.it.price - b.it.price);
    const hits = safe.filter((r) => r.score > 0);
    return { excluded: [...excluded], all, top: (hits.length ? hits : safe).slice(0, limit), matched: hits.length > 0 };
  }

  /* ---- projects/04-coffee-ops-assistant/analysis.py ---- */
  const SCHEDULE = [['Saturday', '08:30', 'College of Business'], ['Saturday', '12:30', 'College of Science and Mathematics'],
    ['Saturday', '16:30', 'College of Liberal Arts'], ['Sunday', '08:30', 'College of Agriculture'],
    ['Sunday', '12:30', 'College of Architecture'], ['Sunday', '16:30', 'College of Engineering']];
  const rushHour = (hhmm) => { const [hh, mm] = hhmm.split(':').map(Number); return Math.round((hh * 60 + mm + 90) / 60); };
  const pad2 = (n) => String(n).padStart(2, '0');
  function parsePos(csv) {
    const [head, ...lines] = csv.trim().split(/\r?\n/);
    const cols = head.split(',');
    return lines.map((l) => {
      const v = l.split(','), r = {};
      cols.forEach((c, i) => (r[c] = i < 2 ? v[i] : Number(v[i])));
      r.Hour = Number(r.Time.split(':')[0]);
      return r;
    });
  }
  function diagnose(rows) {
    const slot = new Map(rows.map((r) => [`${r.Day}-${r.Hour}`, r]));
    const out = [];
    SCHEDULE.forEach(([day, start, ceremony]) => {
      const hr = rushHour(start), r = slot.get(`${day}-${hr}`);
      if (!r || r.Wait_Time_Minutes <= 10) return;
      const drivers = [];
      if (r.Cold_Brew + r.Extra_Espresso >= 150) drivers.push('cold_brew_espresso');
      if (r.Alt_Milk_Oz >= 150) drivers.push('alt_milk');
      const win = `${day} ${pad2(hr - 1)}:30-${pad2(hr + 1)}:00`, tasks = [];
      if (r.Cashiers_Working < 2) tasks.push(['Schedule an additional cashier for ' + win, 'Staffing']);
      else if (drivers.length) tasks.push(['Schedule a Support Barista for ' + win, 'Staffing']);
      if (drivers.includes('alt_milk')) tasks.push([`Pre-stage extra alt-milk cartons before ${day} ${pad2(hr - 1)}:30`, 'Inventory']);
      if (drivers.includes('cold_brew_espresso')) tasks.push(['Double the cold-brew batch and stock extra espresso beans for ' + win, 'Inventory']);
      out.push({ day, hour: hr, ceremony, r, drivers, tasks });
    });
    return out;
  }

  /* ---- projects/04-coffee-ops-assistant/main.py ---- */
  const APPROVAL = /^\s*(yes|y|yes please|approve|approved|go ahead|confirm|confirmed|do it|ok(ay)?,? (add|go ahead)|đồng ý|ok đồng ý|có|duyệt|xác nhận)\s*[.!]*\s*$/iu;
  const isExplicitApproval = (text) => APPROVAL.test(text || '');

  const api = { SYN, tokenize, detect, retrieve, SCHEDULE, rushHour, pad2, parsePos, diagnose, isExplicitApproval };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Logic = api;
})(typeof window !== 'undefined' ? window : globalThis);
