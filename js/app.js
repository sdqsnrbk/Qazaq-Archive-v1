'use strict';
const main = document.querySelector('main');
const page = document.body.dataset.page;
const id = new URLSearchParams(location.search).get('id');
const slug = s => typeof s === 'string' && /^[a-z0-9-]+$/.test(s);
const categoryURL = key => 'category.html?id=' + encodeURIComponent(key);
const count = n => n + (n === 1 ? ' record' : ' records');

function setupTheme() {
  let saved = null;
  try { saved = localStorage.getItem('qazaq-archive-theme'); } catch {}
  const initial = saved === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = initial;
  const button = document.querySelector('.theme-toggle');
  if (!button) return;
  function update(theme) {
    document.documentElement.dataset.theme = theme;
    const light = theme === 'light';
    button.setAttribute('aria-pressed', String(light));
    button.setAttribute('aria-label', 'Switch to ' + (light ? 'dark' : 'light') + ' mode');
    button.innerHTML = light ? '◐ <span>Dark mode</span>' : '☼ <span>Light mode</span>';
  }
  update(initial);
  button.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('qazaq-archive-theme', next); } catch {}
    update(next);
  });
}
setupTheme();

// All archive text is inserted as plain text.
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function link(text, href, cls) {
  return Object.assign(el('a', text, cls), {href});
}
async function readJSON(path) {
  const response = await fetch('data/' + path + '.json', {cache:'no-cache'});
  if (!response.ok) throw Object.assign(new Error('Cannot load '+path), {status:response.status});
  return response.json();
}
function notice(title, message) {
  main.replaceChildren(el('h1',title),el('p',message),link('← Back to archive','index.html'));
}
function unavailable() {
  notice('Archive unavailable','Check the data files and reload over HTTP or HTTPS.');
}

// Fixed decorative line art. Unknown categories receive the base landscape.
function landscape(key, number) {
  const art = el('div',null,'art');
  art.setAttribute('aria-hidden','true');
  const pump = '<path d="M36 126L62 57 83 126H36L74 97H48L83 126M61 59L116 82V115M16 39L117 78 119 84 13 46ZM14 32Q-1 51 5 69L20 63 24 35Z M7 69V126"/><circle cx="116" cy="112" r="12"/>';
  const shapes = new Map([
    ['army','<path d="M140 132L169 52 197 132M164 67L190 115H148L175 67M143 52H195L190 64H148ZM149 52V30H188V52M160 30V52M176 30V52M143 30L169 17 195 30ZM169 17V0M195 71V130M189 71V130M189 80H195M189 90H195M189 100H195"/>'],
    ['qantar-2022','<path d="M0 125V98H35V86H68V112H86V69H110V97H126V81H165V112H182V93H204V105H240V84H268V113H295V92H333V101H360V135H0Z M214 108L222 42 231 108M222 42V8M216 52H228V60H216Z M219 33H225V39H219Z M92 75V90M99 75V90M105 75V90M132 87H159M132 94H159M132 101H159"/>'],
    ['janaozen-2011','<g transform="translate(56 0)">'+pump+'</g><g transform="translate(222 54) scale(.57)">'+pump+'</g>']
  ]);
  art.innerHTML = '<svg viewBox="0 0 360 144" fill="#17191b" stroke="#999897" stroke-width="1.4"><circle cx="255" cy="59" r="39" fill="#922f32" stroke="none"/><path stroke="#57585b" d="M0 96L48 68 80 84 127 54 173 86 205 76 226 84 278 55 311 74 360 50V144H0Z M0 103L69 92 90 97 151 74 200 103 232 93 275 83 312 94 360 77V144H0Z"/>'+(shapes.get(key)||'')+'<path stroke="#585959" d="M0 118L55 124 102 119 173 127 277 117 360 122V145H0Z M0 132H112M128 134H278M290 130H360"/></svg>';
  art.append(el('small',String(number).padStart(2,'0')));
  return art;
}

function home(categories, rows) {
  const hero = el('section',null,'hero');
  hero.append(el('small','Public archive','label'),el('h1',document.title),
    el('p','Preserving individual accounts and connecting them to photographs, videos and published sources.'));
  const heading = el('div',null,'line');
  heading.append(el('h2','Categories'),el('small',count(rows.length)+' total'));
  const grid = el('div',null,'grid');
  const totals = new Map();
  for (const r of rows) totals.set(r.category_id,(totals.get(r.category_id)||0)+1);
  categories.forEach((c,i) => {
    const card = link('',categoryURL(c.id),'card');
    const info = el('div',null,'line');
    info.append(el('span',count(totals.get(c.id)||0)),el('b','↗'));
    card.append(landscape(c.id,i+1),el('h3',c.title),info);
    grid.append(card);
  });
  main.replaceChildren(hero,heading,grid);
}

function category(c, rows) {
  document.title = c.title;
  const input = el('input');
  input.type = 'search';
  input.placeholder = 'Search by name, headline, location or date';
  input.setAttribute('aria-label',input.placeholder);
  const results = el('section');
  main.replaceChildren(link('← All categories','index.html'),el('h1',c.title),
    el('small',c.year),el('p',c.description),input,results);
  function filter() {
    const q = input.value.trim().toLowerCase();
    const matches = rows.filter(r => [r.full_name,r.headline,r.location,r.date]
      .some(value => value.toLowerCase().includes(q)));
    results.replaceChildren(el('small',count(matches.length)));
    for (const r of matches) {
      const card = link('','person.html?id='+encodeURIComponent(r.id),'row');
      card.append(el('small',r.date+' · '+r.location),el('h3',r.full_name+' ↗'),el('p',r.headline));
      results.append(card);
    }
    if (!matches.length) results.append(el('p',q ? 'No matching records.' : 'No records in this category yet.'));
  }
  input.oninput = filter;
  filter();
}

// Only absolute HTTP(S) links may reach an external connector.
function web(value) {
  try {
    const u = new URL(value);
    return ['https:','http:'].includes(u.protocol) ? u : null;
  } catch { return null; }
}
function outbound(title,url) {
  if (!web(url)) return el('span','Source unavailable');
  return Object.assign(link(title+' ↗',url),{target:'_blank',rel:'noopener noreferrer'});
}
function youtube(url) {
  const u = web(url);
  if (!u) return null;
  const host = u.hostname.replace(/^(www|m|music)\./,'');
  const [,kind,code] = u.pathname.split('/');
  let video;
  if (host === 'youtu.be') video = kind;
  if (['youtube.com','youtube-nocookie.com'].includes(host)) {
    if (kind === 'watch') video = u.searchParams.get('v');
    if (['embed','shorts'].includes(kind)) video = code;
  }
  return video && /^[\w-]{11}$/.test(video) ? video : null;
}
function videoCard(v) {
  const box = el('article',null,'row');
  const code = youtube(v.url);
  if (v.source_type === 'self_hosted' && web(v.url)) {
    box.append(Object.assign(el('video'),{controls:true,preload:'none',src:v.url}));
  } else if (code) {
    box.append(Object.assign(el('iframe'),{title:v.title,loading:'lazy',allowFullscreen:true,
      src:'https://www.youtube-nocookie.com/embed/'+code}));
  }
  box.append(el('h3',v.title),el('small',v.date),el('p',v.note),outbound('Open video',v.url));
  return box;
}
function photoCard(p) {
  const box = el('figure',null,'row');
  if (web(p.url)) {
    const image = Object.assign(el('img'),{loading:'lazy',referrerPolicy:'no-referrer',alt:p.caption,src:p.url});
    const button = el('button',null,'photo');
    button.setAttribute('aria-label','Enlarge '+p.caption);
    button.append(image);
    button.onclick = () => {
      const dialog = el('dialog');
      const close = el('button','Close ×');
      close.onclick = () => dialog.close();
      dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
      dialog.onclose = () => dialog.remove();
      dialog.append(close,image.cloneNode(),el('p',p.caption));
      document.body.append(dialog);
      dialog.showModal();
      close.focus();
    };
    box.append(button);
  }
  box.append(el('figcaption',p.caption),el('small',p.date),outbound('Original source',p.source_url));
  return box;
}
function articleCard(a) {
  const box = el('article',null,'row');
  box.append(el('small',[a.publisher,a.date].filter(Boolean).join(' · ')),outbound(a.title,a.url));
  return box;
}
function person(r) {
  document.title = r.full_name;
  main.className = 'narrow';
  // Derive the badge from the slug to keep case views to one JSON request.
  const title = r.category_id.replaceAll('-',' ').replace(/\b[a-z]/g,s => s.toUpperCase());
  main.replaceChildren(link('← '+title,categoryURL(r.category_id),'badge'),el('h1',r.full_name),
    el('h2',r.headline),el('small',r.date+' · '+r.location),el('p',r.summary,'summary'));
  for (const [name,items,render] of [['Videos',r.videos,videoCard],['Photos',r.photos,photoCard],['Articles',r.articles,articleCard]]) {
    if (items.length) main.append(el('h2',name),...items.map(render));
  }
}

async function start() {
  const missing = () => notice('404 · Not found','This archive entry could not be found.');
  if (page !== 'index' && !slug(id)) return missing();
  try {
    if (page === 'person') {
      const rows = await readJSON('index');
      const row = rows.find(item => item.id === id);
      if (!row || !slug(row.category_id)) return missing();
      const record = await readJSON('records/'+row.category_id+'/'+id);
      return record.id === id && record.category_id === row.category_id ? person(record) : missing();
    }
    const [categories,rows] = await Promise.all(['categories','index'].map(readJSON));
    if (page === 'index') return home(categories,rows);
    const c = categories.find(item => item.id === id);
    return c ? category(c,rows.filter(r => r.category_id === id)) : missing();
  } catch (error) {
    if (page === 'person' && error.status === 404) return missing();
    unavailable();
  }
}
if (page !== 'admin') start();
