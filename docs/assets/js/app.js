/* Shared page shell for the portfolio hub and every category page.
 *
 * - List view <-> detail view by hash: #id (or #id-anything) opens
 *   <section class="project" id="id"> inside #detail-view.
 * - Thumbnails: <div class="thumb" data-thumb="key"> is drawn by
 *   window.THUMBS[key] = { load?: () => Promise, draw: () => SVGElement }.
 * - "On this page" scroll-spy over section.cat, figure lightbox,
 *   language-specific images (data-src-en / data-src-vi), prev/next pager.
 * The same file is copied into each repo so every page stays standalone.
 */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const detail = () => $('#detail-view');
  const items = () => (detail() ? $$('section.project', detail()).map((s) => s.id) : []);
  const baseTitle = document.title;

  /* ---------------- routing ---------------- */
  const itemFromHash = () => {
    const h = decodeURIComponent(location.hash.slice(1));
    return items().find((p) => h === p || h.startsWith(p + '-')) || null;
  };
  const cardPart = (id, sel) => ($(`.pcard[href="#${id}"] ${sel}`) || {}).textContent || '';
  const shortTitle = (id) => cardPart(id, '.t') || id;

  function renderPager(id) {
    const pager = $('#pager');
    if (!pager) return;
    const list = items(), i = list.indexOf(id);
    pager.replaceChildren();
    const mk = (target, dir) => {
      const a = document.createElement('a');
      a.href = '#' + target; a.className = dir;
      const lab = document.createElement('small'); lab.textContent = window.I18N.t(dir);
      const num = cardPart(target, '.num'), name = `${num ? num + ' ' : ''}${shortTitle(target)}`;
      const ttl = document.createElement('span');
      ttl.textContent = dir === 'prev' ? `← ${name}` : `${name} →`;
      a.append(lab, ttl);
      return a;
    };
    pager.append(i > 0 ? mk(list[i - 1], 'prev') : document.createElement('span'));
    if (i < list.length - 1) pager.append(mk(list[i + 1], 'next'));
  }

  let lastView = null;
  function route() {
    if (!detail()) return;
    const id = itemFromHash();
    $('#list-view').hidden = !!id;
    detail().hidden = !id;
    $$('section.project', detail()).forEach((sec) => { sec.hidden = sec.id !== id; });
    if (id) {
      renderPager(id);
      document.title = `${shortTitle(id)} · ${baseTitle}`;
      if (lastView !== id) window.scrollTo(0, 0);
      // charts drawn while hidden: let pages redraw at the real width
      requestAnimationFrame(() => document.dispatchEvent(new CustomEvent('relayout')));
    } else {
      document.title = baseTitle;
      const target = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (lastView && lastView !== 'list') requestAnimationFrame(() => (target ? target.scrollIntoView() : window.scrollTo(0, 0)));
    }
    lastView = id || 'list';
  }

  /* ---------------- thumbnails ---------------- */
  function renderThumbs() {
    const reg = window.THUMBS || {};
    $$('.thumb[data-thumb]').forEach((box) => {
      const t = reg[box.dataset.thumb];
      if (!t) return;
      Promise.resolve(t.load && t.load())
        .then(() => box.replaceChildren(t.draw()))
        .catch((e) => console.warn('thumb', box.dataset.thumb, e));
    });
  }

  /* ---------------- "On this page" scroll-spy ---------------- */
  function spy() {
    const links = $$('.toc a[data-cat]');
    if (!links.length) return;
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + en.target.id));
      });
    }, { rootMargin: '-80px 0px -60% 0px' });
    $$('section.cat').forEach((sec) => obs.observe(sec));
  }

  /* ---------------- language-specific images ---------------- */
  function swapLangImages() {
    const lang = (window.I18N && window.I18N.lang) || 'en';
    $$('[data-src-en]').forEach((el) => {
      const src = el.dataset['src' + (lang === 'vi' ? 'Vi' : 'En')] || el.dataset.srcEn;
      if (el.tagName === 'IMG') el.src = src; else el.href = src;
    });
  }

  /* ---------------- figure lightbox ---------------- */
  function lightbox() {
    const dlg = $('#lightbox');
    if (!dlg || typeof dlg.showModal !== 'function') return; // plain links still open the image
    const img = $('img', dlg), cap = $('figcaption', dlg);
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a.fig');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      img.src = a.href;
      img.alt = ($('img', a) || {}).alt || '';
      const fc = a.closest('figure') && $('figcaption', a.closest('figure'));
      cap.textContent = fc ? fc.textContent : img.alt;
      dlg.showModal();
    });
    dlg.addEventListener('click', () => dlg.close());
  }

  document.addEventListener('DOMContentLoaded', () => {
    route(); spy(); renderThumbs(); lightbox(); swapLangImages();
    window.addEventListener('hashchange', route);
    let rz, lastW = innerWidth;
    window.addEventListener('resize', () => {
      clearTimeout(rz);
      rz = setTimeout(() => {
        if (Math.abs(innerWidth - lastW) > 40 && itemFromHash()) { lastW = innerWidth; document.dispatchEvent(new CustomEvent('relayout')); }
      }, 200);
    });
    document.addEventListener('langchange', () => { swapLangImages(); if (itemFromHash()) route(); });
  });
})();
