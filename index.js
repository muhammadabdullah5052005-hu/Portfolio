/* ==========================================================
   index.js  |  Muhammad Abdullah Portfolio
   Vanilla JavaScript. No libraries.
   Loads index.json, draws every section safely (no innerHTML),
   runs navigation, forms, and the owner editing mode.
   ========================================================== */
(function () {
  'use strict';

  // Turns on the scroll-reveal styles in index.css
  document.documentElement.classList.add('js');

  /* ---------- 1. CONSTANTS ---------- */
  const JSON_PATH = 'index.json';
  const STORAGE_KEY = 'ma-portfolio-content';
  const STORAGE_VERSION = 1;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const PHONE_RE = /^\+?\d{8,15}$/;

  const LEVELS = [
    { id: 'practical', label: 'Practical Experience' },
    { id: 'working', label: 'Working Knowledge' },
    { id: 'developing', label: 'Developing' },
    { id: 'familiarity', label: 'Familiarity' }
  ];
  const STATUSES = [
    { id: 'complete', label: 'Complete' },
    { id: 'in-progress', label: 'In progress' },
    { id: 'partial', label: 'Partially implemented' },
    { id: 'planned', label: 'Planned' }
  ];

  const state = { original: null, data: null, owner: false };
  const editState = { current: null, dirty: false };

  /* ---------- 2. SMALL HELPERS ---------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  // Builds an element using only safe DOM methods (text is never parsed as HTML)
  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach((k) => {
        const v = props[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k === 'dataset') Object.assign(el.dataset, v);
        else if (k.indexOf('on') === 0 && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else el.setAttribute(k, v === true ? '' : String(v));
      });
    }
    kids.flat().forEach((kid) => {
      if (kid === null || kid === undefined || kid === false) return;
      el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    });
    return el;
  }

  function icon(id) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(SVG_NS, 'use');
    use.setAttribute('href', '#' + id);
    svg.append(use);
    return svg;
  }

  const clear = (el) => { if (el) el.replaceChildren(); };
  const str = (v) => (typeof v === 'string' ? v : '');
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const objs = (v) => (Array.isArray(v) ? v.filter(isObj) : []);
  const strs = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim()) : []);
  const pad2 = (n) => String(n).padStart(2, '0');
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const splitParagraphs = (s) => s.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean);
  const splitCsv = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);
  const splitPipes = (s) => s.split('|').map((x) => x.trim()).filter(Boolean);
  const paras = (v) => (Array.isArray(v) ? strs(v) : splitParagraphs(str(v)));

  function slug(s) {
    return str(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  }
  function uniqueId(base, taken) {
    let id = base || 'item';
    let n = 2;
    while (taken.indexOf(id) !== -1) { id = (base || 'item') + '-' + n; n += 1; }
    return id;
  }

  // Only allows http, https, mailto, tel and plain relative paths (blocks javascript: and similar)
  function safeHref(url) {
    const v = str(url).trim();
    if (!v || v.indexOf('//') === 0) return '';
    if (/^(https?:|mailto:|tel:)/i.test(v)) return v;
    if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return '';
    return v;
  }
  function isHttpUrl(v) {
    try { const u = new URL(v); return u.protocol === 'https:' || u.protocol === 'http:'; } catch (e) { return false; }
  }

  function levelLabel(id) {
    const m = LEVELS.find((l) => l.id === id);
    return m ? m.label : str(id);
  }
  function statusLabel(id) {
    const m = STATUSES.find((s) => s.id === id);
    return m ? m.label : str(id);
  }
  function statusBadge(id) {
    return h('span', { class: 'status' }, h('span', { class: 'dot', dataset: { status: id } }), statusLabel(id));
  }
  const tagEl = (t) => h('span', { class: 'tag', text: t });

  let toastTimer = null;
  function toast(msg) {
    const t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
  }

  /* ---------- 3. DATA LOADING, VALIDATION AND STORAGE ---------- */
  function isValidData(d) {
    return isObj(d) && isObj(d.profile) && typeof d.profile.name === 'string' &&
      isObj(d.contact) && ['email', 'phone', 'github', 'cv'].every((k) => typeof d.contact[k] === 'string') &&
      isObj(d.about) && isObj(d.skills) && Array.isArray(d.skills.categories) &&
      isObj(d.projects) && Array.isArray(d.projects.items) &&
      Array.isArray(d.education) &&
      isObj(d.journey) && Array.isArray(d.journey.milestones);
  }

  async function loadOriginal() {
    const res = await fetch(JSON_PATH, { cache: 'no-cache' });
    if (!res.ok) throw new Error('Could not read ' + JSON_PATH + ' (HTTP ' + res.status + ')');
    const json = await res.json();
    if (!isValidData(json)) throw new Error(JSON_PATH + ' is missing required sections');
    return json;
  }

  function readSaved() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const o = JSON.parse(raw);
      if (o && o.v === STORAGE_VERSION && isValidData(o.data)) return o.data;
    } catch (e) { /* storage blocked or damaged: ignore */ }
    return null;
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: STORAGE_VERSION, savedAt: new Date().toISOString(), data: state.data }));
      return true;
    } catch (e) { return false; }
  }

  function showLoadError(err) {
    console.error('Portfolio content failed to load:', err);
    const box = h('div', { class: 'noscript', role: 'alert' },
      h('strong', { text: 'The portfolio content could not be loaded. ' }),
      'Browsers block reading index.json when the page is opened directly from a file. ' +
      'Start a local server in this folder (for example: python -m http.server 8000) and open http://localhost:8000. ',
      h('a', { href: 'cv.html', text: 'You can still open my CV.' })
    );
    const main = $('#main');
    if (main) main.prepend(box);
  }

  /* ---------- 4. RENDERING ---------- */
  function renderAll() {
    renderBindings();
    renderHero();
    renderAbout();
    renderSkills();
    renderProjects();
    renderEducation();
    renderJourney();
  }

  function getPath(obj, path) {
    return path.split('.').reduce((o, k) => (isObj(o) ? o[k] : undefined), obj);
  }
  const githubDisplay = (url) => str(url).replace(/^https?:\/\//i, '').replace(/\/$/, '');

  function renderBindings() {
    const d = state.data;
    const c = d.contact;

    $$('[data-bind]').forEach((el) => {
      const path = el.dataset.bind;
      const v = path === 'contact.githubDisplay' ? githubDisplay(c.github) : getPath(d, path);
      if (typeof v === 'string' && v) el.textContent = v;
    });

    const mail = EMAIL_RE.test(c.email) ? 'mailto:' + c.email : '';
    const tel = c.phone ? 'tel:' + c.phone.replace(/[^\d+]/g, '') : '';
    const gh = safeHref(c.github);
    $$('[data-link]').forEach((a) => {
      const k = a.dataset.link;
      const href = k === 'email' ? mail : k === 'phone' ? tel : k === 'github' ? gh : '';
      if (href) a.setAttribute('href', href);
    });

    const cv = safeHref(c.cv);
    $$('.js-cv-link').forEach((a) => { if (cv) a.setAttribute('href', cv); });
    $$('.channel-value.js-cv-link').forEach((a) => { a.textContent = c.cv; });
    const cvTag = $('#cv .panel-head .muted');
    if (cvTag) cvTag.textContent = c.cv;

    const intro = $('#contact-intro');
    if (intro && c.intro) intro.textContent = c.intro;
    const year = $('#footer-year');
    if (year) year.textContent = String(new Date().getFullYear());
  }

  function renderHero() {
    const p = state.data.profile;

    const kicker = $('#hero-positioning');
    const parts = strs(p.positioning);
    if (kicker && parts.length) {
      clear(kicker);
      parts.forEach((t, i) => {
        if (i) kicker.append(h('span', { 'aria-hidden': 'true', text: '|' }));
        kicker.append(document.createTextNode(t));
      });
    }

    const meta = $('#hero-meta');
    clear(meta);
    objs(p.heroMeta).forEach((r) => {
      meta.append(h('div', null, h('dt', { text: str(r.label) }), h('dd', { text: str(r.value) })));
    });

    const box = $('#hero-featured');
    clear(box);
    const items = objs(state.data.projects.items);
    const f = items.find((x) => x.featured) || items[0];
    if (!f) {
      box.append(h('p', { class: 'detail-empty', text: 'No projects added yet.' }));
      return;
    }
    box.append(h('button', {
      type: 'button', class: 'featured-link', dataset: { openProject: f.id },
      'aria-label': 'Open details for ' + str(f.title)
    },
      h('span', { class: 'featured-title', text: str(f.title) }),
      h('span', { class: 'featured-desc', text: str(f.summary) }),
      statusBadge(f.status)
    ));
  }

  function renderAbout() {
    const a = state.data.about;
    const box = $('#about-content');
    clear(box);
    objs(a.sections).forEach((s) => {
      if (str(s.heading)) box.append(h('h3', { text: s.heading }));
      paras(s.paragraphs).forEach((t) => box.append(h('p', { text: t })));
    });
    const facts = $('#about-facts');
    clear(facts);
    objs(a.facts).forEach((f) => {
      facts.append(h('div', null, h('dt', { text: str(f.label) }), h('dd', { text: str(f.value) })));
    });
  }

  function renderSkills() {
    const s = state.data.skills;
    const intro = $('#skills-intro');
    intro.textContent = str(s.intro);
    intro.hidden = !str(s.intro);

    const legend = $('#skills-legend');
    clear(legend);
    LEVELS.forEach((l) => {
      legend.append(h('li', { class: 'level-chip' }, h('span', { class: 'dot', dataset: { level: l.id } }), l.label));
    });

    const grid = $('#skills-grid');
    clear(grid);
    objs(s.categories).forEach((c, i) => {
      grid.append(h('article', { class: 'skill-card' },
        h('div', { class: 'skill-card-head' },
          h('h3', { class: 'skill-card-title', text: str(c.title) }),
          h('span', { class: 'skill-card-num mono', text: pad2(i + 1) })
        ),
        str(c.description) ? h('p', { class: 'skill-card-desc', text: c.description }) : null,
        h('ul', { class: 'skill-list' }, objs(c.items).map((it) =>
          h('li', { class: 'skill-item' },
            h('span', { class: 'skill-name', text: str(it.name) }),
            h('span', { class: 'skill-level' }, h('span', { class: 'dot', dataset: { level: it.level } }), levelLabel(it.level))
          )
        ))
      ));
    });
  }

  function projectCard(pr, i) {
    const gh = safeHref(pr.github);
    const demo = safeHref(pr.demo);
    const stack = strs(pr.stack);
    const shown = stack.slice(0, 6).map(tagEl);
    if (stack.length > 6) shown.push(tagEl('+' + (stack.length - 6)));

    return h('article', { class: 'project-card' },
      h('div', { class: 'project-top' },
        h('span', { class: 'project-num mono', text: 'PRJ / ' + pad2(i + 1) }),
        h('span', { class: 'project-cat mono', text: str(pr.category) })
      ),
      h('h3', { class: 'project-title', text: str(pr.title) }),
      h('p', { class: 'project-desc', text: str(pr.summary) }),
      h('div', { class: 'project-tags tag-row' }, shown),
      h('div', { class: 'project-foot' },
        statusBadge(pr.status),
        h('div', { class: 'project-actions' },
          h('button', { type: 'button', class: 'btn btn-small', dataset: { openProject: pr.id } }, 'Details', icon('i-arrow')),
          gh ? h('a', { class: 'btn btn-small', href: gh, target: '_blank', rel: 'noopener noreferrer', 'aria-label': str(pr.title) + ' on GitHub' }, 'GitHub', icon('i-github')) : null,
          demo ? h('a', { class: 'btn btn-small', href: demo, target: '_blank', rel: 'noopener noreferrer', 'aria-label': str(pr.title) + ' live demo' }, 'Live demo', icon('i-arrow')) : null,
          h('button', { type: 'button', class: 'edit-btn', dataset: { editProject: pr.id }, 'aria-label': 'Edit ' + str(pr.title) }, icon('i-pencil'))
        )
      )
    );
  }

  function renderProjects() {
    const p = state.data.projects;
    const intro = $('#projects-intro');
    intro.textContent = str(p.intro);
    intro.hidden = !str(p.intro);
    const grid = $('#projects-grid');
    clear(grid);
    const items = objs(p.items);
    if (!items.length) grid.append(h('p', { class: 'detail-empty', text: 'No projects added yet.' }));
    items.forEach((pr, i) => grid.append(projectCard(pr, i)));
  }

  function detailSection(title, children) {
    return h('section', { class: 'detail-section' }, h('h3', { text: title }), children);
  }

  function openProject(id) {
    if (!state.data) return;
    const items = objs(state.data.projects.items);
    const idx = items.findIndex((p) => p.id === id);
    if (idx < 0) return;
    const pr = items[idx];

    $('#project-dialog-ref').textContent = 'Project ' + pad2(idx + 1) + ' / ' + str(pr.category);
    const body = $('#project-detail');
    clear(body);
    body.append(
      h('h2', { class: 'detail-title', id: 'project-dialog-title', text: str(pr.title) }),
      h('div', { class: 'detail-meta' }, statusBadge(pr.status), h('span', { class: 'mono muted', text: str(pr.category) })),
      h('p', { class: 'detail-lead', text: str(pr.summary) })
    );

    const overview = paras(pr.description);
    if (overview.length) {
      body.append(detailSection('Overview', overview.map((t, i) => h('p', { text: t, style: i ? 'margin-top:0.8rem' : null }))));
    }
    const stack = strs(pr.stack);
    if (stack.length) body.append(detailSection('Technology stack', h('div', { class: 'tag-row' }, stack.map(tagEl))));

    const features = objs(pr.features);
    if (features.length) {
      body.append(detailSection('Features and status', h('ul', { class: 'detail-list' }, features.map((f) =>
        h('li', null, h('span', { text: str(f.text) }), statusBadge(f.status))
      ))));
    }
    if (str(pr.notes)) body.append(detailSection('Notes', h('p', { text: pr.notes })));

    const gh = safeHref(pr.github);
    const demo = safeHref(pr.demo);
    body.append(detailSection('Links', h('div', { class: 'detail-links' },
      gh ? h('a', { class: 'btn btn-small', href: gh, target: '_blank', rel: 'noopener noreferrer' }, 'GitHub repository', icon('i-github'))
         : h('p', { class: 'detail-empty', text: 'GitHub repository: not linked yet.' }),
      demo ? h('a', { class: 'btn btn-small', href: demo, target: '_blank', rel: 'noopener noreferrer' }, 'Live demo', icon('i-arrow'))
           : h('p', { class: 'detail-empty', text: 'Live demo: not available.' })
    )));

    openDialog(dlg.project);
    const scroller = $('#project-dialog .dialog-body');
    if (scroller) scroller.scrollTop = 0;
  }

  function renderEducation() {
    const box = $('#education-panel');
    clear(box);
    objs(state.data.education).forEach((e) => {
      const rows = [];
      const addRow = (label, value, placeholder) => {
        if (str(value)) rows.push(h('div', null, h('dt', { text: label }), h('dd', { text: value })));
        else if (state.owner) rows.push(h('div', null, h('dt', { text: label }), h('dd', { class: 'placeholder-value', text: placeholder })));
      };
      addRow('Period', e.period, 'Not set yet');
      addRow('CGPA', e.cgpa, 'Not set yet');
      addRow('Notes', e.notes, 'Not set yet');
      box.append(h('article', { class: 'edu-item' },
        h('h3', { class: 'edu-degree', text: str(e.degree) }),
        h('p', { class: 'edu-school', text: str(e.institution) }),
        rows.length ? h('dl', { class: 'meta-list' }, rows) : null
      ));
    });
  }

  function renderJourney() {
    const j = state.data.journey;
    const intro = $('#journey-intro');
    intro.textContent = str(j.intro);
    intro.hidden = !str(j.intro);
    const ol = $('#journey-timeline');
    clear(ol);
    objs(j.milestones).forEach((m) => {
      const tags = strs(m.tags);
      let dateEl = null;
      if (str(m.date)) dateEl = h('span', { class: 'tl-date mono', text: m.date });
      else if (state.owner) dateEl = h('span', { class: 'tl-date mono placeholder-value', text: 'Date not set' });

      ol.append(h('li', { class: 'tl-item', dataset: { status: str(m.status) } },
        dateEl,
        h('h3', { class: 'tl-title', text: str(m.title) }),
        h('p', { class: 'tl-text', text: str(m.text) }),
        tags.length ? h('div', { class: 'tag-row' }, tags.map(tagEl)) : null,
        h('div', { class: 'edit-actions' },
          h('button', { type: 'button', class: 'edit-btn', dataset: { editMilestone: m.id }, 'aria-label': 'Edit milestone ' + str(m.title) }, icon('i-pencil'))
        )
      ));
    });
  }

  /* ---------- 5. NAVIGATION, REVEAL, COPY, CV, CONTACT FORM ---------- */
  function setupNav() {
    const header = $('#site-header');
    const nav = $('#primary-nav');
    const toggle = $('#nav-toggle');
    const links = $$('.nav-link');
    const sections = links.map((l) => document.getElementById(l.dataset.section)).filter(Boolean);

    function setOpen(open) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    }
    toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
    });
    document.addEventListener('click', (e) => {
      if (nav.classList.contains('is-open') && !nav.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
    });
    const wide = window.matchMedia('(min-width: 961px)');
    wide.addEventListener('change', (ev) => { if (ev.matches) setOpen(false); });

    let ticking = false;
    function update() {
      ticking = false;
      header.classList.toggle('is-scrolled', window.scrollY > 8);
      const line = header.offsetHeight + 120;
      let current = sections.length ? sections[0].id : '';
      sections.forEach((s) => { if (s.getBoundingClientRect().top <= line) current = s.id; });
      if (sections.length && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = sections[sections.length - 1].id;
      }
      links.forEach((l) => {
        const on = l.dataset.section === current;
        l.classList.toggle('is-active', on);
        if (on) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
      });
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  function setupReveal() {
    const els = $$('.reveal');
    if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('is-visible')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
      });
    }, { threshold: 0.05, rootMargin: '0px 0px -5% 0px' });
    els.forEach((e) => io.observe(e));
  }

  async function copyText(t) {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(t); return true; }
    } catch (e) { /* fall through to the older method */ }
    try {
      const ta = h('textarea', { readonly: true, 'aria-hidden': 'true', style: 'position:fixed;top:-1000px;opacity:0' });
      ta.value = t;
      document.body.append(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  function getEmail() {
    const a = $('#contact [data-link="email"]');
    return a ? (a.getAttribute('href') || '').replace(/^mailto:/i, '') : '';
  }

  function setupCopy() {
    const btn = $('#copy-email');
    if (!btn) return;
    btn.addEventListener('click', async () => {
      const ok = await copyText(getEmail());
      toast(ok ? 'Email address copied.' : 'Copy failed. Please select the address and copy it by hand.');
    });
  }

  function setupCv() {
    const btn = $('#cv-preview-toggle');
    const box = $('#cv-preview');
    const frame = $('#cv-frame');
    btn.addEventListener('click', () => {
      const show = box.hidden;
      if (show) {
        const link = $('.js-cv-link');
        const href = link ? link.getAttribute('href') : 'cv.html';
        if (href && frame.dataset.src !== href) { frame.src = href; frame.dataset.src = href; }
      }
      box.hidden = !show;
      btn.setAttribute('aria-expanded', String(show));
      btn.textContent = show ? 'Hide preview' : 'Show preview';
    });
  }

  function setupContactForm() {
    const form = $('#contact-form');
    const status = $('#form-status');
    const rules = {
      name: (v) => (v ? '' : 'Please enter your name.'),
      email: (v) => (!v ? 'Please enter your email address.' : EMAIL_RE.test(v) ? '' : 'Please enter a valid email address.'),
      subject: (v) => (v ? '' : 'Please enter a subject.'),
      message: (v) => (!v ? 'Please write a message.' : v.length < 10 ? 'Please write at least 10 characters.' : '')
    };
    const input = (n) => form.elements.namedItem(n);

    function check(n) {
      const el = input(n);
      const msg = rules[n](el.value.trim());
      $('#cf-' + n + '-err').textContent = msg;
      el.closest('.field').classList.toggle('has-error', !!msg);
      el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      return !msg;
    }

    form.addEventListener('input', (e) => {
      const n = e.target.name;
      if (n && rules[n] && e.target.closest('.field').classList.contains('has-error')) check(n);
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      status.textContent = '';
      const names = Object.keys(rules);
      const results = names.map(check);
      if (results.indexOf(false) !== -1) {
        status.textContent = 'Please fix the highlighted fields and try again.';
        input(names[results.indexOf(false)]).focus();
        return;
      }
      const to = getEmail();
      if (!to) { status.textContent = 'The contact address is not available. Please try again later.'; return; }
      const subject = input('subject').value.trim().replace(/[\r\n]+/g, ' ');
      const body = input('message').value.trim() + '\r\n\r\n--\r\nFrom: ' + input('name').value.trim() + ' <' + input('email').value.trim() + '>';
      window.location.href = 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      status.textContent = 'Your email app should open with the message ready to send. If nothing opens, copy my address and email me directly.';
    });
  }

  /* ---------- 6. DIALOGS ---------- */
  const dlg = {
    project: $('#project-dialog'),
    edit: $('#edit-dialog'),
    confirm: $('#confirm-dialog')
  };
  function openDialog(d) { if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', ''); }
  function closeDialog(d) { if (typeof d.close === 'function') d.close(); else d.removeAttribute('open'); }

  function confirmAction(message, yesLabel) {
    return new Promise((resolve) => {
      const d = dlg.confirm;
      const yes = $('#confirm-yes');
      const no = $('#confirm-no');
      $('#confirm-message').textContent = message;
      yes.textContent = yesLabel || 'Confirm';
      const cleanup = () => {
        yes.removeEventListener('click', onYes);
        no.removeEventListener('click', onNo);
        d.removeEventListener('cancel', onCancel);
      };
      const finish = (v) => { cleanup(); closeDialog(d); resolve(v); };
      const onYes = () => finish(true);
      const onNo = () => finish(false);
      const onCancel = (e) => { e.preventDefault(); finish(false); };
      yes.addEventListener('click', onYes);
      no.addEventListener('click', onNo);
      d.addEventListener('cancel', onCancel);
      openDialog(d);
      no.focus();
    });
  }

  function setupDialogs() {
    // Project details dialog
    let downOnBackdrop = false;
    dlg.project.addEventListener('pointerdown', (e) => { downOnBackdrop = e.target === dlg.project; });
    dlg.project.addEventListener('click', (e) => {
      if (e.target.closest('[data-close-dialog]') || (downOnBackdrop && e.target === dlg.project)) closeDialog(dlg.project);
    });

    // Edit dialog: protect against accidental loss of edits
    const form = $('#edit-form');
    form.addEventListener('input', markDirty);
    form.addEventListener('change', markDirty);
    $('#edit-close').addEventListener('click', requestCloseEditor);
    $('#edit-cancel').addEventListener('click', requestCloseEditor);
    dlg.edit.addEventListener('cancel', (e) => { e.preventDefault(); requestCloseEditor(); });
    form.addEventListener('submit', onEditSubmit);
    window.addEventListener('beforeunload', (e) => {
      if (editState.dirty) { e.preventDefault(); e.returnValue = ''; }
    });
  }

  /* ---------- 7. EDITOR ENGINE ---------- */
  function markDirty() { editState.dirty = true; }

  function openEditor(cfg) {
    const fields = $('#edit-fields');
    clear(fields);
    $('#edit-title').textContent = cfg.title;
    $('#edit-status').textContent = '';
    const ctl = cfg.build(fields);
    editState.current = { ctl, apply: cfg.apply };
    editState.dirty = false;
    openDialog(dlg.edit);
    fields.scrollTop = 0;
    const first = fields.querySelector('input, textarea, select');
    if (first) first.focus();
  }

  function finishEditor() {
    editState.current = null;
    editState.dirty = false;
    closeDialog(dlg.edit);
  }

  async function requestCloseEditor() {
    if (editState.dirty) {
      const ok = await confirmAction('You have unsaved changes. Discard them?', 'Discard changes');
      if (!ok) return;
    }
    finishEditor();
  }

  function onEditSubmit(e) {
    e.preventDefault();
    const cur = editState.current;
    if (!cur) return;
    const status = $('#edit-status');
    const result = cur.ctl.collect();
    if (result === null) {
      status.textContent = 'Some fields need attention. Please fix the highlighted fields.';
      const bad = $('#edit-fields .has-error input, #edit-fields .has-error textarea, #edit-fields .has-error select');
      if (bad) bad.focus();
      return;
    }
    cur.apply(result);
    const saved = persist();
    renderAll();
    finishEditor();
    toast(saved ? 'Changes saved in this browser.' : 'Changes applied, but this browser blocked local saving.');
  }

  /* ----- form building blocks ----- */
  let uidN = 0;
  const uid = (p) => p + '-' + (++uidN);

  function makeField(o) {
    const type = o.type || 'text';
    const id = uid('ef');
    const errId = id + '-err';
    const hintId = id + '-hint';
    const wrap = h('div', { class: 'edit-field' });
    let input;

    if (type === 'checkbox') {
      input = h('input', { type: 'checkbox', id });
      input.checked = !!o.value;
      wrap.append(h('label', { for: id }, input, ' ' + o.label));
    } else {
      wrap.append(h('label', { for: id, text: o.label }));
      if (type === 'textarea') input = h('textarea', { id, rows: o.rows || 4 });
      else if (type === 'select') input = h('select', { id }, o.options.map((op) => h('option', { value: op.value, text: op.label })));
      else input = h('input', { id, type });
      if (o.maxlength) input.setAttribute('maxlength', String(o.maxlength));
      if (o.placeholder) input.setAttribute('placeholder', o.placeholder);
      input.value = o.value === null || o.value === undefined ? '' : o.value;
      wrap.append(input);
    }
    if (o.hint) wrap.append(h('p', { class: 'edit-hint', id: hintId, text: o.hint }));
    const err = h('p', { class: 'field-error', id: errId, role: 'alert' });
    wrap.append(err);
    input.setAttribute('aria-describedby', [o.hint ? hintId : '', errId].filter(Boolean).join(' '));

    function get() {
      if (type === 'checkbox') return input.checked;
      return input.value.replace(/\r\n/g, '\n').trim();
    }
    function validate() {
      let msg = '';
      if (type !== 'checkbox') {
        const v = get();
        if (o.required && !v) msg = 'This field is required.';
        else if (v) {
          if (type === 'email' && !EMAIL_RE.test(v)) msg = 'Enter a valid email address.';
          else if (type === 'url' && !isHttpUrl(v)) msg = 'Enter a full link starting with https:// or http://';
          else if (type === 'tel' && !PHONE_RE.test(v.replace(/[\s-]/g, ''))) msg = 'Enter a valid phone number, for example +923448880854.';
          else if (o.validator) msg = o.validator(v) || '';
        }
      }
      err.textContent = msg;
      wrap.classList.toggle('has-error', !!msg);
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      return !msg;
    }
    input.addEventListener('input', () => { if (wrap.classList.contains('has-error')) validate(); });
    return { el: wrap, input, get, validate };
  }

  function allValid(fields) {
    let ok = true;
    fields.forEach((f) => { if (!f.validate()) ok = false; });
    return ok;
  }

  function group(title, ...kids) {
    return h('div', { class: 'edit-group' }, h('div', { class: 'edit-group-title', text: title }), ...kids);
  }

  function matcher(list) {
    return (v) => {
      const k = v.trim().toLowerCase();
      const m = list.find((x) => x.id === k || x.label.toLowerCase() === k);
      return m ? m.id : null;
    };
  }
  const normLevel = matcher(LEVELS);
  const normStatus = matcher(STATUSES);

  // A textarea where each line is "A | B". Used for skills, features, quick facts.
  function pairsField(o) {
    let parsed = [];
    const f = makeField({
      label: o.label, type: 'textarea', rows: o.rows || 5, required: o.required, hint: o.hint, maxlength: 3000,
      value: (o.pairs || []).map((p) => p[0] + ' | ' + p[1]).join('\n'),
      validator: (v) => {
        parsed = [];
        const lines = v.split('\n');
        for (let i = 0; i < lines.length; i += 1) {
          const line = lines[i].trim();
          if (!line) continue;
          const cut = o.normalizeB ? line.lastIndexOf('|') : line.indexOf('|');
          if (cut < 1) return 'Line ' + (i + 1) + ': use the format  ' + (o.format || 'Text | Value');
          const a = line.slice(0, cut).trim();
          let b = line.slice(cut + 1).trim();
          if (!a || !b) return 'Line ' + (i + 1) + ': both parts are required.';
          if (o.normalizeB) {
            const nb = o.normalizeB(b);
            if (nb === null) return 'Line ' + (i + 1) + ': ' + o.bError;
            b = nb;
          }
          parsed.push([a, b]);
        }
        return '';
      }
    });
    return { el: f.el, validate: f.validate, get: () => (f.get() ? parsed : []) };
  }

  // A list of editable rows with Move up / Move down / Remove buttons
  function repeater(o) {
    const wrap = h('div', { class: 'edit-repeater' });
    const listEl = h('div');
    wrap.append(listEl);
    const rows = [];

    function move(row, dir) {
      const i = rows.indexOf(row);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= rows.length) return;
      const active = document.activeElement;
      rows.splice(i, 1);
      rows.splice(j, 0, row);
      listEl.replaceChildren(...rows.map((r) => r.el));
      if (active && active.focus) active.focus();
      markDirty();
    }
    function remove(row) {
      const i = rows.indexOf(row);
      if (i < 0) return;
      rows.splice(i, 1);
      row.el.remove();
      markDirty();
    }
    function addRow(item) {
      const row = o.createRow(item);
      const mk = (label, fn) => h('button', { type: 'button', class: 'btn btn-small', text: label, onclick: fn });
      row.el.append(h('div', { class: 'edit-actions' },
        mk('Move up', () => move(row, -1)),
        mk('Move down', () => move(row, 1)),
        mk('Remove', () => remove(row))
      ));
      rows.push(row);
      listEl.append(row.el);
    }

    o.items.forEach(addRow);
    if (o.addLabel) {
      wrap.append(h('div', { class: 'edit-actions' },
        h('button', {
          type: 'button', class: 'btn btn-small',
          onclick: () => {
            addRow(o.blank());
            markDirty();
            const last = rows[rows.length - 1];
            const first = last.el.querySelector('input, textarea, select');
            if (first) first.focus();
          }
        }, icon('i-plus'), ' ' + o.addLabel)
      ));
    }
    return {
      el: wrap,
      collect() {
        const out = [];
        let ok = true;
        rows.forEach((r) => {
          const v = r.collect();
          if (v === null) ok = false; else out.push(v);
        });
        return ok ? out : null;
      }
    };
  }

  // Reorder / remove existing items without editing their content
  function orderList(items, titleOf, noun) {
    return repeater({
      items,
      createRow: (item) => ({ el: group(noun, h('p', { text: titleOf(item) })), collect: () => item })
    });
  }

  const statusOptions = STATUSES.map((s) => ({ value: s.id, label: s.label }));

  /* ----- the editors ----- */
  function editAbout() {
    openEditor({
      title: 'Edit profile and About',
      build(root) {
        const d = state.data;
        const name = makeField({ label: 'Full name', value: d.profile.name, required: true, maxlength: 80 });
        const headline = makeField({ label: 'Headline', value: d.profile.headline, required: true, maxlength: 120 });
        const intro = makeField({ label: 'Hero introduction', type: 'textarea', rows: 3, value: d.profile.intro, required: true, maxlength: 400 });
        const positioning = makeField({ label: 'Positioning line', value: strs(d.profile.positioning).join(' | '), maxlength: 160, hint: 'Separate the parts with the | symbol.' });
        const heroMeta = pairsField({ label: 'Hero panel rows', hint: 'One row per line: Label | Value', rows: 5, pairs: objs(d.profile.heroMeta).map((r) => [str(r.label), str(r.value)]), format: 'Label | Value' });
        const sections = repeater({
          items: objs(d.about.sections),
          addLabel: 'Add About section',
          blank: () => ({ heading: '', paragraphs: [] }),
          createRow(item) {
            const heading = makeField({ label: 'Heading', value: str(item.heading), required: true, maxlength: 60 });
            const body = makeField({ label: 'Paragraphs', type: 'textarea', rows: 6, value: paras(item.paragraphs).join('\n\n'), required: true, maxlength: 2500, hint: 'Leave a blank line between paragraphs.' });
            return {
              el: group('About section', heading.el, body.el),
              collect() {
                return allValid([heading, body]) ? { heading: heading.get(), paragraphs: splitParagraphs(body.get()) } : null;
              }
            };
          }
        });
        const facts = pairsField({ label: 'Quick facts', hint: 'One per line: Label | Value', rows: 6, pairs: objs(d.about.facts).map((f) => [str(f.label), str(f.value)]), format: 'Label | Value' });

        root.append(
          group('Profile (shown in the hero)', name.el, headline.el, intro.el, positioning.el, heroMeta.el),
          group('About sections', sections.el),
          group('Quick facts', facts.el)
        );
        return {
          collect() {
            const secs = sections.collect();
            const ok = allValid([name, headline, intro, positioning, heroMeta, facts]);
            if (!ok || secs === null) return null;
            return {
              name: name.get(), headline: headline.get(), intro: intro.get(),
              positioning: splitPipes(positioning.get()),
              heroMeta: heroMeta.get().map((p) => ({ label: p[0], value: p[1] })),
              sections: secs,
              facts: facts.get().map((p) => ({ label: p[0], value: p[1] }))
            };
          }
        };
      },
      apply(r) {
        const d = state.data;
        Object.assign(d.profile, { name: r.name, headline: r.headline, intro: r.intro, positioning: r.positioning, heroMeta: r.heroMeta });
        d.about.sections = r.sections;
        d.about.facts = r.facts;
      }
    });
  }

  function editSkills() {
    openEditor({
      title: 'Edit skills',
      build(root) {
        const s = state.data.skills;
        const intro = makeField({ label: 'Section introduction', type: 'textarea', rows: 3, value: str(s.intro), maxlength: 500 });
        const levelHelp = 'One per line: Name | Level.  Levels: ' + LEVELS.map((l) => l.label).join(', ') + '.';
        const cats = repeater({
          items: objs(s.categories),
          addLabel: 'Add category',
          blank: () => ({ title: '', description: '', items: [] }),
          createRow(item) {
            const title = makeField({ label: 'Category title', value: str(item.title), required: true, maxlength: 60 });
            const desc = makeField({ label: 'Short description', value: str(item.description), maxlength: 160 });
            const items = pairsField({
              label: 'Skills', rows: 6, required: true, hint: levelHelp, format: 'Name | Level',
              pairs: objs(item.items).map((i) => [str(i.name), levelLabel(i.level)]),
              normalizeB: normLevel, bError: 'level must be one of: ' + LEVELS.map((l) => l.label).join(', ') + '.'
            });
            return {
              el: group('Category', title.el, desc.el, items.el),
              collect() {
                return allValid([title, desc, items])
                  ? { title: title.get(), description: desc.get(), items: items.get().map((p) => ({ name: p[0], level: p[1] })) }
                  : null;
              }
            };
          }
        });
        root.append(group('Introduction', intro.el), group('Categories', cats.el));
        return {
          collect() {
            const list = cats.collect();
            const ok = allValid([intro]);
            return ok && list !== null ? { intro: intro.get(), categories: list } : null;
          }
        };
      },
      apply(r) { state.data.skills.intro = r.intro; state.data.skills.categories = r.categories; }
    });
  }

  function editProject(id) {
    const items = state.data.projects.items;
    const existing = id ? items.find((p) => p.id === id) : null;
    const p = existing || { title: '', category: '', status: 'in-progress', summary: '', description: [], stack: [], features: [], github: '', demo: '', notes: '', featured: false };

    openEditor({
      title: existing ? 'Edit project: ' + str(existing.title) : 'Add project',
      build(root) {
        const title = makeField({ label: 'Project title', value: str(p.title), required: true, maxlength: 80 });
        const category = makeField({ label: 'Category', value: str(p.category), required: true, maxlength: 60, hint: 'Example: Android Application' });
        const status = makeField({ label: 'Current status', type: 'select', options: statusOptions, value: str(p.status) || 'in-progress' });
        const summary = makeField({ label: 'Short summary (shown on the card)', type: 'textarea', rows: 3, value: str(p.summary), required: true, maxlength: 240 });
        const description = makeField({ label: 'Detailed description', type: 'textarea', rows: 7, value: paras(p.description).join('\n\n'), maxlength: 3000, hint: 'Leave a blank line between paragraphs. Describe only what is real.' });
        const stack = makeField({ label: 'Technology stack', value: strs(p.stack).join(', '), required: true, maxlength: 300, hint: 'Separate with commas.' });
        const features = pairsField({
          label: 'Features and their status', rows: 7, format: 'Feature | Status',
          hint: 'One per line: Feature | Status.  Status: ' + STATUSES.map((s) => s.label).join(', ') + '. Only mark "Complete" what is implemented and verified.',
          pairs: objs(p.features).map((f) => [str(f.text), statusLabel(f.status)]),
          normalizeB: normStatus, bError: 'status must be one of: ' + STATUSES.map((s) => s.label).join(', ') + '.'
        });
        const notes = makeField({ label: 'Notes (optional)', type: 'textarea', rows: 3, value: str(p.notes), maxlength: 600 });
        const github = makeField({ label: 'GitHub repository link', type: 'url', value: str(p.github), maxlength: 200, hint: 'Leave empty if there is no repository link yet.' });
        const demo = makeField({ label: 'Live demo link', type: 'url', value: str(p.demo), maxlength: 200, hint: 'Leave empty if there is no live demo.' });
        const featured = makeField({ label: 'Show as the featured project in the hero', type: 'checkbox', value: !!p.featured });

        root.append(
          group('Basics', title.el, h('div', { class: 'edit-row' }, category.el, status.el), summary.el),
          group('Details', description.el, stack.el, features.el, notes.el),
          group('Links', github.el, demo.el, featured.el)
        );
        return {
          collect() {
            if (!allValid([title, category, status, summary, description, stack, features, notes, github, demo])) return null;
            return {
              title: title.get(), category: category.get(), status: status.get(), summary: summary.get(),
              description: splitParagraphs(description.get()), stack: splitCsv(stack.get()),
              features: features.get().map((x) => ({ text: x[0], status: x[1] })),
              notes: notes.get(), github: github.get(), demo: demo.get(), featured: featured.get()
            };
          }
        };
      },
      apply(r) {
        const list = state.data.projects.items;
        if (r.featured) list.forEach((x) => { x.featured = false; });
        if (existing) Object.assign(existing, r);
        else {
          r.id = uniqueId(slug(r.title) || 'project', list.map((x) => x.id));
          list.push(r);
        }
      }
    });
  }

  function editProjectsSection() {
    openEditor({
      title: 'Edit Projects section',
      build(root) {
        const pj = state.data.projects;
        const intro = makeField({ label: 'Section introduction', type: 'textarea', rows: 3, value: str(pj.intro), maxlength: 500 });
        const order = orderList(objs(pj.items), (x) => str(x.title), 'Project');
        root.append(
          group('Introduction', intro.el),
          group('Order of projects', h('p', { class: 'edit-hint', text: 'Use Move up / Move down to reorder. Remove deletes the project when you save. To edit one project, use the pencil on its card.' }), order.el)
        );
        return {
          collect() {
            const items = order.collect();
            return allValid([intro]) && items !== null ? { intro: intro.get(), items } : null;
          }
        };
      },
      apply(r) { state.data.projects.intro = r.intro; state.data.projects.items = r.items; }
    });
  }

  function editEducation() {
    openEditor({
      title: 'Edit education',
      build(root) {
        const list = repeater({
          items: objs(state.data.education),
          addLabel: 'Add education entry',
          blank: () => ({ degree: '', institution: '', period: '', cgpa: '', notes: '' }),
          createRow(item) {
            const degree = makeField({ label: 'Degree', value: str(item.degree), required: true, maxlength: 120 });
            const inst = makeField({ label: 'Institution', value: str(item.institution), required: true, maxlength: 120 });
            const period = makeField({ label: 'Period', value: str(item.period), maxlength: 60, hint: 'Leave empty if unknown.' });
            const cgpa = makeField({ label: 'CGPA', value: str(item.cgpa), maxlength: 20, hint: 'Leave empty until you want to show it.' });
            const notes = makeField({ label: 'Notes', type: 'textarea', rows: 3, value: str(item.notes), maxlength: 400 });
            return {
              el: group('Education entry', degree.el, inst.el, h('div', { class: 'edit-row' }, period.el, cgpa.el), notes.el),
              collect() {
                return allValid([degree, inst, period, cgpa, notes])
                  ? { degree: degree.get(), institution: inst.get(), period: period.get(), cgpa: cgpa.get(), notes: notes.get() }
                  : null;
              }
            };
          }
        });
        root.append(list.el);
        return { collect: () => list.collect() };
      },
      apply(r) { state.data.education = r; }
    });
  }

  function editMilestone(id) {
    const items = state.data.journey.milestones;
    const existing = id ? items.find((m) => m.id === id) : null;
    const m = existing || { date: '', title: '', text: '', status: 'in-progress', tags: [] };

    openEditor({
      title: existing ? 'Edit milestone' : 'Add milestone',
      build(root) {
        const date = makeField({ label: 'Date or period', value: str(m.date), maxlength: 40, hint: 'Use a real date only. Leave empty if you do not know it.' });
        const title = makeField({ label: 'Title', value: str(m.title), required: true, maxlength: 80 });
        const text = makeField({ label: 'Description', type: 'textarea', rows: 4, value: str(m.text), required: true, maxlength: 500 });
        const status = makeField({ label: 'Status', type: 'select', options: statusOptions, value: str(m.status) || 'in-progress' });
        const tags = makeField({ label: 'Tags', value: strs(m.tags).join(', '), maxlength: 200, hint: 'Separate with commas.' });
        root.append(group('Milestone', date.el, title.el, text.el, h('div', { class: 'edit-row' }, status.el, tags.el)));
        return {
          collect() {
            if (!allValid([date, title, text, status, tags])) return null;
            return { date: date.get(), title: title.get(), text: text.get(), status: status.get(), tags: splitCsv(tags.get()) };
          }
        };
      },
      apply(r) {
        if (existing) Object.assign(existing, r);
        else {
          r.id = uniqueId(slug(r.title) || 'milestone', items.map((x) => x.id));
          items.push(r);
        }
      }
    });
  }

  function editJourney() {
    openEditor({
      title: 'Edit Development Journey',
      build(root) {
        const j = state.data.journey;
        const intro = makeField({ label: 'Section introduction', type: 'textarea', rows: 3, value: str(j.intro), maxlength: 500 });
        const order = orderList(objs(j.milestones), (x) => (str(x.date) ? x.date + ' - ' : '') + str(x.title), 'Milestone');
        root.append(
          group('Introduction', intro.el),
          group('Order of milestones', h('p', { class: 'edit-hint', text: 'Use Move up / Move down to reorder. Remove deletes the milestone when you save. To edit one milestone, use the pencil beside it.' }), order.el)
        );
        return {
          collect() {
            const items = order.collect();
            return allValid([intro]) && items !== null ? { intro: intro.get(), items } : null;
          }
        };
      },
      apply(r) { state.data.journey.intro = r.intro; state.data.journey.milestones = r.items; }
    });
  }

  function editContact() {
    openEditor({
      title: 'Edit contact details',
      build(root) {
        const c = state.data.contact;
        const intro = makeField({ label: 'Contact introduction', type: 'textarea', rows: 2, value: str(c.intro), maxlength: 300 });
        const email = makeField({ label: 'Gmail address', type: 'email', value: c.email, required: true, maxlength: 120 });
        const phone = makeField({ label: 'Phone number (used for the call link)', type: 'tel', value: c.phone, required: true, maxlength: 20, hint: 'Digits with country code, for example +923448880854.' });
        const phoneDisplay = makeField({ label: 'Phone number (how it is shown)', value: str(c.phoneDisplay), required: true, maxlength: 30 });
        const github = makeField({ label: 'GitHub profile link', type: 'url', value: c.github, required: true, maxlength: 200 });
        const cv = makeField({
          label: 'CV file name', value: c.cv, required: true, maxlength: 80,
          hint: 'The file must be in the same folder as index.html.',
          validator: (v) => (/^[\w\-./]+\.(html?|pdf)$/i.test(v) && v.indexOf('..') === -1 ? '' : 'Use a file name like cv.html')
        });
        root.append(group('Contact details', intro.el, email.el, phone.el, phoneDisplay.el, github.el, cv.el));
        return {
          collect() {
            if (!allValid([intro, email, phone, phoneDisplay, github, cv])) return null;
            return {
              intro: intro.get(), email: email.get(), phone: phone.get().replace(/[\s-]/g, ''),
              phoneDisplay: phoneDisplay.get(), github: github.get(), cv: cv.get()
            };
          }
        };
      },
      apply(r) { Object.assign(state.data.contact, r); }
    });
  }

  const EDITORS = {
    about: editAbout, skills: editSkills, projects: editProjectsSection,
    education: editEducation, journey: editJourney, contact: editContact
  };

  /* ---------- 8. OWNER MODE ---------- */
  function setOwner(on) {
    state.owner = on;
    document.body.classList.toggle('owner-mode', on);
    $('#owner-bar').hidden = !on;
    $$('.edit-only').forEach((e) => { e.hidden = !on; });
    $('#owner-toggle').textContent = on ? 'Exit owner mode' : 'Owner mode';
    if (state.data) renderAll();
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(state.data, null, 2) + '\n'], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = h('a', { href: url, download: 'index.json' });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function resetAll() {
    const ok = await confirmAction('Reset all content to the original index.json? Your saved edits in this browser will be deleted.', 'Reset all');
    if (!ok) return;
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
    state.data = clone(state.original);
    renderAll();
    toast('Content reset to the original.');
  }

  function setupOwner() {
    $('#owner-toggle').addEventListener('click', () => {
      if (!state.data) { toast('The content is not loaded yet.'); return; }
      const next = !state.owner;
      setOwner(next);
      if (next) toast('Owner mode on. Edits are saved in this browser only.');
    });
    $('#owner-exit').addEventListener('click', () => setOwner(false));
    $('#owner-export').addEventListener('click', exportJson);
    $('#owner-reset').addEventListener('click', resetAll);
    $('#add-project').addEventListener('click', () => editProject(null));
    $('#add-milestone').addEventListener('click', () => editMilestone(null));

    // One click listener for every button that is created by renderAll()
    document.addEventListener('click', (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      const open = t.closest('[data-open-project]');
      if (open) { openProject(open.dataset.openProject); return; }
      if (!state.data || !state.owner) return;
      const sec = t.closest('[data-edit]');
      if (sec) { const fn = EDITORS[sec.dataset.edit]; if (fn) fn(); return; }
      const ep = t.closest('[data-edit-project]');
      if (ep) { editProject(ep.dataset.editProject); return; }
      const em = t.closest('[data-edit-milestone]');
      if (em) editMilestone(em.dataset.editMilestone);
    });
  }

  /* ---------- 9. START ---------- */
  async function init() {
    setupNav();
    setupReveal();
    setupCopy();
    setupCv();
    setupContactForm();
    setupDialogs();
    setupOwner();

    try {
      state.original = await loadOriginal();
      state.data = readSaved() || clone(state.original);
      renderAll();
      if (location.hash.length > 1) {
        const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
        if (target) target.scrollIntoView();
      }
    } catch (err) {
      showLoadError(err);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();