'use strict';
const one = (s, root = document) => root.querySelector(s);
const many = (s, root = document) => Array.from(root.querySelectorAll(s));
const nav = one('#nav');
const menu = one('.menubtn');
const mobile = window.matchMedia('(max-width:980px)');
const options = new URLSearchParams(location.search);

// Keep the menu button immediately before the navigation on narrow screens.
function setMenu(open) {
  menu.hidden = !mobile.matches;
  menu.setAttribute('aria-expanded', String(open));
  nav.hidden = mobile.matches && !open;
}
function arrangeHeader() {
  const current = document.activeElement;
  const wasInMenu = nav.contains(current);
  if (mobile.matches) menu.after(nav);
  else one('.mark').after(nav);
  setMenu(false);
  if (wasInMenu) (mobile.matches ? menu : current).focus();
  if (!mobile.matches && current === menu) one('a[aria-current]', nav).focus();
}
arrangeHeader();
mobile.addEventListener('change', arrangeHeader);
menu.addEventListener('click', () => setMenu(nav.hidden));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mobile.matches && !nav.hidden) {
    setMenu(false);
    menu.focus();
  }
});
function dismiss(event) {
  if (mobile.matches && !nav.hidden && !event.target.closest('header')) setMenu(false);
}
document.addEventListener('click', dismiss);
document.addEventListener('focusin', dismiss);

// Allow the bibliography to download when the site is opened offline.
function prepareDownloads(files) {
  for (const link of many('a[download]')) {
    if (!Object.hasOwn(files, link.download)) continue;
    const bytes = Uint8Array.from(atob(files[link.download]), char => char.charCodeAt(0));
    link.href = URL.createObjectURL(new Blob([bytes], {type: link.type}));
  }
}
if (location.protocol === 'file:' && one('a[download]')) {
  const script = document.createElement('script');
  script.src = new URL('publications-files.js', document.currentScript.src).href;
  document.head.append(script);
}

for (const plate of many('.plate')) {
  const images = many('img', plate);
  const controls = one('.angles', plate);
  controls.hidden = false;
  let index = 0;
  function show(n) {
    index = (n + images.length) % images.length;
    images.forEach((v, i) => { v.hidden = i !== index; });
    one('.viewno', controls).textContent = (index + 1) + ' / ' + images.length;
    one('.sr', controls).textContent = images[index].dataset.angle;
  }
  for (const btn of many('button', controls)) {
    btn.addEventListener('click', () => show(index + Number(btn.dataset.move)));
  }
  if (['2', '3'].includes(options.get('view'))) show(Number(options.get('view')) - 1);
}

for (const graph of many('.trace')) {
  const leads = many('[data-lead]', graph);
  const traces = many('[data-trace]', graph);
  one('.leads', graph).hidden = false;
  function show(lead) {
    for (const b of leads) b.setAttribute('aria-pressed', String(b.dataset.lead === lead));
    for (const trace of traces) {
      const active = trace.dataset.trace === lead;
      trace.classList.toggle('off', !active);
      if (active) {
        const value = trace.dataset.reading.replace(/\s+/g,' ');
        one('.readout', graph).textContent = value;
      }
    }
  }
  for (const btn of leads) btn.addEventListener('click', () => show(btn.dataset.lead));
  show(leads.some(b => b.dataset.lead === options.get('lead')) ? options.get('lead') : 'V6');
}

// The whole table stays in the document. Only a table that really scrolls
// receives a keyboard stop at high magnification.
for (const panel of many('.table-wrap')) {
  const update = () => {
    if (panel.scrollWidth > panel.clientWidth + 1) panel.tabIndex = 0;
    else panel.removeAttribute('tabindex');
  };
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(update);
    observer.observe(panel);
    observer.observe(one('table', panel));
  } else panel.tabIndex = 0;
}
const browser = one('.browser');
let restore = () => {};
if (browser) {
  const input = one('input', browser);
  const topic = one('#topic', browser);
  const filters = many('[data-kind]', browser);
  const jump = one('.skip-results', browser);
  const sections = many('.category');
  const norm = text => text.toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/https?:\/\/(dx\.)?doi\.org\//g, '')
    .replace(/\bdoi:\s*/g,'').replace(/[‐‑‒–—]/g,'-').replace(/\s+/g, ' ').trim();
  const refs = many('article.ref').map(r => {
    const main = [r.id, ...many('time,h3,.author,.journal,.links',r).map(el => el.textContent)].join(' ');
    const earlier = many('.before', r).map(el => el.id + ' ' + el.textContent).join(' ');
    return {r, main:norm(main), kind:r.parentElement.id, versions:one('details', r), text:norm(main + ' ' + earlier)};
  });
  if (Array.from(topic.options).some(o => o.value === options.get('topic'))) {
    topic.value = options.get('topic');
  }
  let kind = filters.some(f => f.dataset.kind === options.get('type')) ? options.get('type') : 'all';
  input.value = options.get('q') || '';
  function apply() {
    const query = norm(input.value);
    const terms = query.split(' ');
    for (const filter of filters) filter.setAttribute('aria-pressed', String(kind === filter.dataset.kind));
    let n = 0;
    for (const item of refs) {
      const onTopic = topic.value === 'all' || item.r.dataset.topics.split(' ').includes(topic.value);
      const match = onTopic && (kind === 'all' || kind === item.kind) && terms.every(t => item.text.includes(t));
      item.r.hidden = !match;
      if (match) n++;
      if (item.versions) item.versions.open = match && query !== '' && !terms.every(t => item.main.includes(t));
    }
    for (const section of sections) section.hidden = !one('article:not([hidden])', section);
    const first = refs.find(entry => !entry.r.hidden);
    jump.hidden = !first;
    if (first) jump.setAttribute('href', '#' + first.r.id);
    one('.count').textContent = n ?
      n + ' of ' + refs.length + ' records' :
      'No matches. Try another term or reset the filters.';
  }
  function reset() { kind = 'all'; topic.value = 'all'; input.value = ''; apply(); }
  for (const filter of filters) filter.addEventListener('click', () => {
    kind = filter.dataset.kind;
    apply();
  });
  topic.addEventListener('change', apply);
  input.addEventListener('input', apply);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing && !jump.hidden) {
      e.preventDefault();
      jump.click();
    }
  });
  one('.clear').addEventListener('click', () => { reset(); input.focus(); });
  browser.hidden = false;
  apply();
  restore = target => {
    if (!target || !target.closest('.category')) return;
    if (target.closest('[hidden]')) reset();
    const history = target.closest('details');
    if (history) history.open = true;
    // Actual focus follows the destination after the browser updates the hash.
  };
}

// Activate the destination before moving focus. A filtered reference may be
// hidden inside a collapsed history and the same link may be followed twice.
function follow(id) {
  const target = document.getElementById(id);
  if (!target) return;
  restore(target);
  const search = id === 'browse' && browser && one('input',browser);
  const focus = search || target;
  if (!focus.hasAttribute('tabindex') && !focus.matches('a,button,input,summary')) {
    focus.tabIndex = -1;
  }
  focus.focus({preventScroll:true});
  if (id === 'top') window.scrollTo(0,0);
  else target.scrollIntoView({block:'start'});
}
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
  const id = link.hash.slice(1);
  // Capture before reset() reassigns the first result.
  if (link.hash === location.hash) {
    event.preventDefault();
    follow(id);
  } else restore(document.getElementById(id));
});
function sync() {
  // A native fragment can already have received focus. If the reader pressed
  // Tab immediately afterwards, a delayed hashchange must not pull them back.
  const id = location.hash.slice(1);
  const target = document.getElementById(id);
  const native = target && target.contains(document.activeElement);
  if (id !== 'content' && (!native || id === 'browse' || id === 'top')) follow(id);
  else if (target) restore(target);
}
window.addEventListener('hashchange', sync);
window.addEventListener('pageshow', event => {
  if (!event.persisted) sync();
});
