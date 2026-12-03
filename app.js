"use strict";
(function () {
/* ---------- βασικά ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const fmt = n => n == null ? '—' : Number(n).toLocaleString('el-GR');
const COL = f => `var(--f${f})`;
const HEX = { 1: '#c1121f', 2: '#0b4f8a', 3: '#127a4f', 4: '#d26a00' };
const X0 = 7000, X1 = 21500;
let toastT;
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 1800); };
const copy = async (t, ok) => { try { await navigator.clipboard.writeText(t); toast(ok || 'Αντιγράφηκε'); } catch (e) { toast('Δεν επιτράπηκε η αντιγραφή'); } };

/* ---------- εμφάνιση (config.js) ---------- */
const B = Object.assign({ name: 'Πυξίδα Σπουδών', tagline: '', logo: '', showName: true, colors: {}, fieldColors: {}, contact: {}, footerNote: '', teacherPage: true }, typeof BRAND === 'object' ? BRAND : {});
const lum = h => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!m) return null; const n = parseInt(m[1], 16), c = [n >> 16, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const LOGO = `<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><circle cx="16" cy="16" r="14" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M16 5 L20 16 L16 27 L12 16 Z" fill="var(--acc)"/><path d="M16 16 L20 16 L16 27 L12 16 Z" fill="currentColor" opacity=".85"/></svg>`;
function contactHTML() {
  const c = B.contact || {}; if (!(c.text || c.phone || c.email || c.web)) return '';
  return `<div class="contact"><h3>${esc(c.title || 'Μίλα με σύμβουλο')}</h3>${c.text ? `<p>${esc(c.text)}</p>` : ''}${c.phone ? `<span>Τηλ.: <a href="tel:${esc(c.phone.replace(/\s/g, ''))}">${esc(c.phone)}</a></span>` : ''}${c.email ? `<span>Email: <a href="mailto:${esc(c.email)}">${esc(c.email)}</a></span>` : ''}${c.web ? `<span><a href="${esc(/^https?:/.test(c.web) ? c.web : 'https://' + c.web)}">${esc(c.web.replace(/^https?:\/\//, ''))}</a></span>` : ''}</div>`;
}
function applyBrand() {
  const r = document.documentElement.style, col = B.colors || {};
  if (lum(col.primary) != null) { r.setProperty('--pri', col.primary); r.setProperty('--on-pri', lum(col.primary) > .45 ? '#141821' : '#ffffff'); }
  if (lum(col.accent) != null) r.setProperty('--acc', col.accent);
  [1, 2, 3, 4].forEach(f => { const v = (B.fieldColors || {})[f]; if (lum(v) != null) r.setProperty('--f' + f, v); });
  document.title = B.name;
  $('#brand').innerHTML = (B.logo ? `<img src="${esc(B.logo)}" alt="${esc(B.name)}">` : LOGO) + (B.showName || !B.logo ? `<span>${esc(B.name)}</span>` : '');
  $('#homeTitle').textContent = B.name;
  $('#homeTag').textContent = B.tagline || '';
  $('#homeContact').innerHTML = contactHTML();
  $('#footNote').textContent = B.footerNote || '';
  if (!B.teacherPage) { $('#tileTeach').remove(); $('#footTeach').remove(); }
}

/* ---------- δεδομένα ---------- */
const ATT = new Set(ATTICA);
const CAT = Object.fromEntries(CATS.map(c => [c[0], c]));
const catOf = n => { for (const [r, k] of CAT_OVERRIDE) if (r.test(n)) return k; for (const c of CATS) if (c[2].test(n)) return c[0]; return 'oth'; };
const D = RAW.trim().split('\n').map((l, i) => {
  const [n, u, f, b26, b25, c] = l.split('|');
  const y26 = b26 ? +b26 : null, y25 = b25 ? +b25 : null;
  return { id: i, n, u, f: [...f].map(Number), b26: y26, b25: y25, b: y26 ?? y25, est: y26 == null, c, r: ATT.has(c) ? 'Αττική' : c, k: catOf(n), pre: (PREREQ.find(p => p[0].test(n)) || [])[1] || '' };
});

/* ---------- κατάσταση ---------- */
const st = { tab: 'discover', me: 15000, field: 0, view: 'cat', cat: '', q: '', city: '', only: false, prof: '', mine: [], cmp: [], home: '', km: 0, quiz: { i: 0, a: [] }, calc: { f: 2, g: ['', '', '', ''] }, name: '' };
const KEEP = ['me', 'field', 'view', 'mine', 'cmp', 'home', 'km', 'quiz', 'calc', 'name'];
try { const s = JSON.parse(localStorage.getItem('pyx2') || '{}'); KEEP.forEach(k => { if (s[k] !== undefined) st[k] = s[k]; }); } catch (e) {}
st.mine = st.mine.filter(i => D[i]); st.cmp = st.cmp.filter(i => D[i]);
if (st.quiz.mode === undefined) st.quiz.mode = st.quiz.i ? 'quick' : null;
const qN = () => st.quiz.mode === 'full' ? QUIZ.length : Math.min(QUIZ_QUICK, QUIZ.length);
const save = () => { try { const o = {}; KEEP.forEach(k => o[k] = st[k]); localStorage.setItem('pyx2', JSON.stringify(o)); } catch (e) {} };

/* ---------- βοηθητικά ---------- */
const hav = (a, b) => { const R = 6371, t = x => x * Math.PI / 180, dl = t(b[0] - a[0]), dn = t(b[1] - a[1]); const h = Math.sin(dl / 2) ** 2 + Math.cos(t(a[0])) * Math.cos(t(b[0])) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const dist = d => { if (!st.home || !GEO[st.home] || !GEO[d.r]) return null; return Math.round(hav(GEO[st.home], GEO[d.r]) * 1.25 / 5) * 5; }; // ×1,25 ≈ οδική απόσταση
const profRe = () => (PROF.find(p => p[0] === st.prof) || [])[1];
const TIER = { dream: ['Όνειρο', 't-dream'], real: ['Ρεαλιστικό', 't-real'], safe: ['Σίγουρο', 't-safe'] };
const tier = d => d.b > st.me ? 'dream' : d.b >= st.me - 1500 ? 'real' : 'safe';
const trendTxt = d => { if (d.est) return '<small class="flat">2025</small>'; if (d.b25 == null) return ''; const x = d.b26 - d.b25; return x > 0 ? `<small class="up">▲ ${fmt(x)}</small>` : x < 0 ? `<small class="down">▼ ${fmt(-x)}</small>` : '<small class="flat">= ίδια</small>'; };
const careers = d => (CAREERS.find(c => c[0].test(d.n)) || [, CAT[d.k][5]])[1];
const dots = fs => `<span class="dots">${fs.map(f => `<i style="--c:${COL(f)}" title="${f}ο πεδίο"></i>`).join('')}</span>`;
function filt(o = {}) {
  const q = st.q.trim().toLowerCase(), pr = profRe();
  return D.filter(d => (!st.field || d.f.includes(st.field)) && (o.nc || !st.city || d.r === st.city) && (!st.only || d.b <= st.me)
    && (!q || (d.n + ' ' + d.u + ' ' + d.c + ' ' + CAT[d.k][1]).toLowerCase().includes(q)) && (!pr || pr.test(d.n))
    && (!o.cat || d.k === o.cat) && (!st.km || !st.home || (dist(d) ?? 1e9) <= st.km));
}
function row(d) {
  const pct = Math.max(4, (d.b - X0) / (X1 - X0) * 100), km = dist(d);
  return `<button class="row${d.b > st.me ? ' no' : ''}" data-open="${d.id}"><span><span class="nm">${st.mine.includes(d.id) ? '<span class="star">★</span> ' : ''}${esc(d.n)}${d.pre ? `<span class="tag pre" title="${esc(d.pre)}">ειδικά</span>` : ''}</span><br><span class="in">${dots(d.f)}${esc(d.u)} · ${esc(d.c)}${km != null ? ` · ${fmt(km)} χλμ` : ''}</span></span><span class="meter${d.est ? ' est' : ''}"><i style="width:${pct}%"></i></span><span class="b">${fmt(d.b)}${trendTxt(d)}</span></button>`;
}
const rows = (L, max = 60) => { const id = 'm' + Math.random().toString(36).slice(2, 7); return L.slice(0, max).map(row).join('') + (L.length > max ? `<div class="more"><button class="btn alt sm" data-more="${id}">Δείξε άλλα ${L.length - max}</button><template id="${id}">${L.slice(max).map(row).join('')}</template></div>` : ''); };

/* ---------- πλοήγηση ---------- */
const TABS = ['home', 'discover', 'quiz', 'map', 'calc', 'mine'].concat(B.teacherPage ? ['teacher'] : []);
function show(t, keepScroll) {
  if (!TABS.includes(t)) t = 'home';
  st.tab = t;
  TABS.forEach(x => $('#t-' + x).hidden = x !== t);
  document.querySelectorAll('[data-t]').forEach(a => a.dataset.t === t ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  ['discover', 'quiz', 'map', 'calc', 'mine', 'teacher', 'home'].forEach(x => { const el = $('#t-' + x); if (el && !TABS.includes(x)) el.hidden = true; });
  if (!keepScroll) window.scrollTo(0, 0);
  render();
  if (t === 'map') { initMap(); if (map) setTimeout(() => map.invalidateSize(), 60); }
}
const go = t => { if (location.hash === '#' + t) show(t); else location.hash = t; };
addEventListener('hashchange', () => show(location.hash.slice(1)));

/* ---------- ΑΝΑΚΑΛΥΨΗ ---------- */
const sv = $('#sv'), tip = $('#tip');
function draw() {
  const W = sv.clientWidth, H = sv.clientHeight; if (!W) return;
  const pl = W < 520 ? 30 : 140, pr = 14, top = 10, bot = 28, rh = (H - top - bot) / 4, x = v => pl + (v - X0) / (X1 - X0) * (W - pl - pr);
  const on = new Set(filt().map(d => d.id)), any = st.q || st.prof || st.city || st.only || (st.km && st.home);
  let g = '';
  for (let v = 8000; v <= 21000; v += W < 520 ? 4000 : 2000) g += `<line x1="${x(v)}" x2="${x(v)}" y1="${top}" y2="${H - bot}" stroke="var(--line)"/><text x="${x(v)}" y="${H - 8}" font-size="12" text-anchor="middle" fill="var(--mute)">${W < 520 ? v / 1000 + 'χ' : fmt(v)}</text>`;
  [1, 2, 3, 4].forEach((f, i) => {
    const y = top + rh * i + rh / 2, dim = st.field && st.field !== f;
    g += `<text x="4" y="${y + 4}" font-size="13" font-weight="700" fill="${COL(f)}" opacity="${dim ? .35 : 1}">${W < 520 ? f + 'ο' : f + 'ο · ' + FIELDS[f].short}</text>`;
    D.filter(d => d.f.includes(f)).forEach(d => {
      const j = ((d.id * 37) % 13 - 6) / 6 * rh * .34, hit = !any || on.has(d.id), op = dim ? .1 : !hit ? .07 : d.b <= st.me ? .9 : .3, r = W < 520 ? 3.4 : 4.4;
      g += d.est ? `<circle data-id="${d.id}" cx="${x(d.b)}" cy="${y + j}" r="${r - .6}" fill="var(--bg)" stroke="${COL(f)}" stroke-width="1.6" opacity="${op}" style="cursor:pointer"/>`
        : `<circle data-id="${d.id}" cx="${x(d.b)}" cy="${y + j}" r="${r}" fill="${COL(f)}" opacity="${op}" style="cursor:pointer"/>`;
    });
  });
  const mx = x(Math.min(Math.max(st.me, X0), X1));
  g += `<line x1="${mx}" x2="${mx}" y1="${top}" y2="${H - bot}" stroke="var(--me)" stroke-width="2"/><text x="${Math.min(mx + 6, W - 90)}" y="${top + 12}" font-size="12" font-weight="700" fill="var(--me)">τα μόριά σου</text>`;
  sv.innerHTML = g;
}
const ro = new ResizeObserver(draw); ro.observe(sv);
sv.addEventListener('mousemove', e => { const c = e.target.closest('circle'); if (!c) { tip.style.opacity = 0; return; } const d = D[+c.dataset.id], r = $('#fig').getBoundingClientRect(); tip.textContent = `${d.n} · ${d.u} (${d.c}) · ${fmt(d.b)}${d.est ? ' (2025)' : ''}`; tip.style.left = Math.min(e.clientX - r.left + 10, r.width - 270) + 'px'; tip.style.top = (e.clientY - r.top + 12) + 'px'; tip.style.opacity = 1; });
sv.addEventListener('mouseleave', () => tip.style.opacity = 0);
sv.addEventListener('click', e => { const c = e.target.closest('circle'); if (c) open(+c.dataset.id); });

function fieldCards() {
  $('#fields').innerHTML = [1, 2, 3, 4].map(f => { const L = D.filter(d => d.f.includes(f)), ok = L.filter(d => d.b <= st.me).length;
    return `<button class="fcard" style="--c:${COL(f)}" data-f="${f}" aria-pressed="${st.field === f}"><div class="n">${f}ο πεδίο</div><div class="t">${FIELDS[f].t}</div><div class="s">${FIELDS[f].subj.join(' · ')}</div><div class="s" style="margin-top:6px"><b style="color:var(--ink)">${ok}</b> από ${L.length} τμήματα στα ${fmt(st.me)}</div></button>`; }).join('');
}

function catCard(c, L) {
  const lo = Math.min(...L.map(d => d.b)), hi = Math.max(...L.map(d => d.b)), ok = L.filter(d => d.b <= st.me).length, p = v => (v - X0) / (X1 - X0) * 100;
  const fs = [1, 2, 3, 4].filter(f => L.some(d => d.f.includes(f)));
  return `<button class="ccard" data-cat="${c[0]}"><span class="hk">${esc(c[6])}</span><h3>${esc(c[1])}</h3>
    <span class="range" title="Βάσεις από ${fmt(lo)} έως ${fmt(hi)}"><i style="left:${p(lo)}%;width:${Math.max(1, p(hi) - p(lo))}%"></i><b style="left:${Math.min(99, Math.max(0, p(st.me)))}%"></b></span>
    <span class="meta"><span>${fmt(lo)} – ${fmt(hi)}</span><span><b style="color:var(--ink)">${ok}</b>/${L.length} πιάνεις</span></span>${dots(fs)}</button>`;
}

function renderDiscover() {
  $('#me').value = st.me; $('#meR').value = st.me;
  $('#pass').innerHTML = `Με <b>${fmt(st.me)}</b> μόρια περνάς σε <b>${D.filter(d => d.b <= st.me).length}</b> από ${D.length} τμήματα`;
  $('#profChip').innerHTML = st.prof ? `<span class="chip">Επάγγελμα: ${esc(st.prof)} <button class="x" data-clrprof style="font-size:16px;padding:0 4px" aria-label="Καθαρισμός">×</button></span>` : '';
  if (document.activeElement !== $('#prof')) $('#prof').value = st.prof;
  document.querySelectorAll('#view button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === st.view));
  $('#city').value = st.city; $('#q').value === st.q || ($('#q').value = st.q); $('#only').checked = st.only;
  fieldCards(); draw();
  const L = filt().sort((a, b) => b.b - a.b), ok = L.filter(d => d.b <= st.me).length;
  $('#cnt').textContent = `${L.length} τμήματα · ${ok} πιάνεις`;
  const nf = [st.field, st.cat, st.q, st.city, st.only, st.prof, st.km && st.home].filter(Boolean).length;
  $('#resetF').hidden = !nf; $('#resetF').textContent = `Μηδενισμός κριτηρίων (${nf})`;
  let h = '';
  if (st.view === 'cat' && st.cat) {
    const c = CAT[st.cat], LL = L.filter(d => d.k === st.cat);
    h = `<button class="back" data-cat="">← Όλες οι κατηγορίες</button><section class="grp"><header><h2>${esc(c[1])}</h2><span class="m">${LL.length} τμήματα · ${LL.filter(d => d.b <= st.me).length} πιάνεις · ${esc(c[4])}</span></header><p>${esc(c[3])}</p>${LL.length ? rows(LL, 200) : '<p class="empty">Κανένα τμήμα με τα τρέχοντα φίλτρα.</p>'}</section>`;
  } else if (st.view === 'cat' && !st.q && !st.prof) {
    const ORD = ['med', 'hlt', 'eng', 'it', 'sci', 'eco', 'law', 'psy', 'edu', 'hum', 'soc', 'agr', 'art', 'spt', 'mil', 'oth'];
    const cards = ORD.map(k => [CAT[k], L.filter(d => d.k === k)]).filter(x => x[1].length);
    h = cards.length ? `<div class="cards">${cards.map(([c, LL]) => catCard(c, LL)).join('')}</div>` : '<p class="empty">Κανένα τμήμα με αυτά τα φίλτρα.</p>';
  } else {
    let groups;
    if (st.view === 'city') { const m = {}; L.forEach(d => (m[d.r] = m[d.r] || []).push(d)); groups = Object.entries(m).sort((a, b) => b[1].length - a[1].length).map(([h, LL]) => ({ h, LL, p: h === 'Αττική' ? 'Αθήνα, Πειραιάς, Αιγάλεω, Μαρούσι' : '' })); }
    else if (st.view === 'field') groups = [1, 2, 3, 4].filter(f => !st.field || st.field === f).map(f => ({ h: `${f}ο · ${FIELDS[f].t}`, p: 'Μαθήματα: ' + FIELDS[f].subj.join(' · '), LL: L.filter(d => d.f.includes(f)), c: f }));
    else groups = CATS.map(c => ({ h: c[1], p: c[3], LL: L.filter(d => d.k === c[0]) }));
    groups = groups.filter(g => g.LL.length);
    h = groups.length ? groups.map(g => `<section class="grp"><header><h2${g.c ? ` style="color:${COL(g.c)}"` : ''}>${esc(g.h)}</h2><span class="m">${g.LL.length} τμήματα · ${g.LL.filter(d => d.b <= st.me).length} πιάνεις</span></header>${g.p ? `<p>${esc(g.p)}</p>` : ''}${rows(g.LL)}</section>`).join('')
      : '<p class="empty">Κανένα τμήμα με αυτά τα φίλτρα. Δοκίμασε άλλη αναζήτηση ή βγάλε το «μόνο όσα πιάνω».</p>';
  }
  $('#list').innerHTML = h;
}

/* ---------- ΚΑΡΤΕΛΑ ΤΜΗΜΑΤΟΣ ---------- */
function open(id) {
  const d = D[id], c = CAT[d.k], fav = st.mine.includes(id), inC = st.cmp.includes(id), km = dist(d), gap = st.me - d.b;
  const peers = D.filter(x => x.k === d.k && x.id !== id).sort((a, b) => Math.abs(a.b - d.b) - Math.abs(b.b - d.b)).slice(0, 4);
  const p = v => Math.max(3, (v - X0) / (X1 - X0) * 100);
  const tr = d.b26 != null && d.b25 != null ? d.b26 - d.b25 : null;
  $('#dw').innerHTML = `<div class="top2"><div><h2>${esc(d.n)}</h2><div class="note" style="font-size:15px;margin-top:4px">${esc(d.u)} · ${esc(d.c)}${km != null ? ` · περίπου ${fmt(km)} χλμ από ${esc(st.home)}` : ''}</div></div><button class="x" data-close aria-label="Κλείσιμο">×</button></div>
  <div><div class="note">${d.est ? 'Βάση 2025 (του 2026 δεν την έχουμε ακόμα)' : 'Βάση 2026 (ΓΕΛ ημερήσια)'}</div><div class="big">${fmt(d.b)}</div>
    <div class="note"><span class="tb2 ${TIER[tier(d)][1]}">${TIER[tier(d)][0]}</span> ${gap >= 0 ? `Με στόχο ${fmt(st.me)} είσαι ${fmt(gap)} μόρια πάνω.` : `Σου λείπουν ${fmt(-gap)} μόρια από τον στόχο ${fmt(st.me)}.`}</div></div>
  ${d.b25 != null || d.b26 != null ? `<div><h3>Πώς κινείται η βάση</h3><div class="trend" style="margin-top:8px">
    ${d.b25 != null ? `<span>2025</span><span class="tb y25"><i style="width:${p(d.b25)}%"></i></span><b>${fmt(d.b25)}</b>` : ''}
    ${d.b26 != null ? `<span>2026</span><span class="tb"><i style="width:${p(d.b26)}%"></i></span><b>${fmt(d.b26)}</b>` : ''}</div>
    ${tr != null ? `<p class="note" style="margin:6px 0 0">${tr > 0 ? `Ανέβηκε κατά ${fmt(tr)} μόρια, άρα έχει περισσότερη ζήτηση.` : tr < 0 ? `Έπεσε κατά ${fmt(-tr)} μόρια.` : 'Έμεινε ίδια.'}</p>` : ''}</div>` : ''}
  <div class="chips">${d.f.map(f => `<span class="chip" style="--c:${COL(f)}">${f}ο · ${FIELDS[f].t}</span>`).join('')}</div>
  ${d.pre ? `<div class="warn"><b>Προσοχή:</b> ${esc(d.pre)}. Επιβεβαίωσέ το στο Μηχανογραφικό.</div>` : ''}
  <div><h3>${esc(c[1])}</h3><p style="margin:4px 0">${esc(c[3])}</p><p class="note" style="margin:0">Διάρκεια σπουδών: ${esc(c[4])}</p></div>
  <div><h3>Πού μπορεί να σε οδηγήσει</h3><ul>${careers(d).map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>
  <div class="acts"><button class="btn" data-fav="${id}">${fav ? 'Αφαίρεση από τη λίστα' : '★ Στη λίστα μου'}</button><button class="btn alt" data-cmp="${id}"${!inC && st.cmp.length >= 3 ? ' disabled' : ''}>${inC ? 'Βγάλε από σύγκριση' : 'Σύγκρινε'}</button></div>
  ${peers.length ? `<div><h3>Παρόμοια τμήματα</h3>${peers.map(row).join('')}</div>` : ''}
  <p class="note">Οι περιγραφές είναι γενικός οδηγός για την κατηγορία. Πρόγραμμα σπουδών και ειδικά μαθήματα θα τα βρεις στον ιστότοπο του τμήματος και στο Μηχανογραφικό.</p>`;
  const dl = $('#dlg'); if (!dl.open) dl.showModal(); dl.scrollTop = 0;
}
const toggleFav = id => { st.mine = st.mine.includes(id) ? st.mine.filter(x => x !== id) : [...st.mine, id]; toast(st.mine.includes(id) ? 'Μπήκε στη λίστα σου' : 'Βγήκε από τη λίστα'); };
const toggleCmp = id => { if (st.cmp.includes(id)) st.cmp = st.cmp.filter(x => x !== id); else if (st.cmp.length < 3) st.cmp = [...st.cmp, id]; };

/* ---------- ΣΥΓΚΡΙΣΗ ---------- */
function renderTray() {
  const t = $('#tray');
  t.hidden = !st.cmp.length || st.tab === 'teacher';
  t.innerHTML = st.cmp.length ? `<span>Σύγκριση: <b>${st.cmp.length}</b>/3</span><button class="btn sm" data-showcmp${st.cmp.length < 2 ? ' disabled' : ''}>Σύγκρινε</button><button class="x" data-clrcmp aria-label="Άδειασμα σύγκρισης">×</button>` : '';
}
function openCmp() {
  const L = st.cmp.map(i => D[i]);
  const R = [['Βάση', d => `${fmt(d.b)}${d.est ? ' (2025)' : ''}`, 1], ['Τάση 2025→26', d => d.b26 != null && d.b25 != null ? trendTxt(d).replace(/<\/?small[^>]*>/g, '') : '—', 1],
    ['Πιάνεις;', d => `<span class="tb2 ${TIER[tier(d)][1]}">${TIER[tier(d)][0]}</span>`], ['Ίδρυμα', d => esc(d.u)], ['Πόλη', d => esc(d.c) + (dist(d) != null ? ` · ${fmt(dist(d))} χλμ` : '')],
    ['Πεδία', d => d.f.map(f => f + 'ο').join(', ')], ['Κατηγορία', d => esc(CAT[d.k][1])], ['Διάρκεια', d => esc(CAT[d.k][4])],
    ['Ειδικά', d => d.pre ? esc(d.pre) : 'Όχι'], ['Πού οδηγεί', d => careers(d).slice(0, 3).map(esc).join('<br>')]];
  $('#cmp').innerHTML = `<div class="top2"><h2>Σύγκριση τμημάτων</h2><button class="x" data-close aria-label="Κλείσιμο">×</button></div>
  <div class="scroll"><table class="cmpt"><thead><tr><th></th>${L.map(d => `<td>${esc(d.n)}<div class="note" style="font-family:Commissioner,sans-serif;font-weight:400">${esc(d.u)}</div></td>`).join('')}</tr></thead>
  <tbody>${R.map(([h, f, n]) => `<tr><th>${h}</th>${L.map(d => `<td${n ? ' class="num"' : ''}>${f(d)}</td>`).join('')}</tr>`).join('')}
  <tr><th></th>${L.map(d => `<td><button class="btn alt sm" data-cmp="${d.id}">Αφαίρεση</button></td>`).join('')}</tr></tbody></table></div>`;
  const dl = $('#cmpDlg'); if (!dl.open) dl.showModal();
}

/* ---------- ΤΕΣΤ ---------- */
function quizScores() {
  const s = {}, m = {};
  QUIZ.slice(0, qN()).forEach(([, w], i) => { const a = st.quiz.a[i] ?? 0; for (const k in w) { s[k] = (s[k] || 0) + a * w[k]; m[k] = (m[k] || 0) + 2 * w[k]; } });
  return Object.keys(m).map(k => ({ k, p: Math.round(s[k] / m[k] * 100) })).sort((a, b) => b.p - a.p);
}
function renderQuiz() {
  const i = st.quiz.i, n = qN();
  let h;
  if (!st.quiz.mode) {
    h = `<h1>Τι μου ταιριάζει;</h1><p class="lede">Απάντα αυθόρμητα, δεν υπάρχει σωστό και λάθος. Στο τέλος θα δεις τις κατηγορίες σπουδών που σου ταιριάζουν και ποιο πεδίο να διαλέξεις.</p>
    <div class="tiles" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr))"><button class="tile big" data-qmode="quick" style="grid-row:auto;border:0;cursor:pointer;text-align:left;font:inherit"><svg><use href="#i-quiz"/></svg><b>Γρήγορο τεστ</b><span>${Math.min(QUIZ_QUICK, QUIZ.length)} ερωτήσεις · περίπου 2 λεπτά</span></button>
    <button class="tile" data-qmode="full" style="border:0;cursor:pointer;text-align:left;font:inherit"><svg><use href="#i-quiz"/></svg><b>Πλήρες τεστ</b><span>${QUIZ.length} ερωτήσεις · περίπου 5 λεπτά · πιο ακριβές αποτέλεσμα</span></button></div>`;
  } else if (i < n) {
    h = `<h1>Τι μου ταιριάζει;</h1><p class="lede">${st.quiz.mode === 'full' ? 'Πλήρες' : 'Γρήγορο'} τεστ · απάντα αυθόρμητα.</p>
    <div class="qcard" style="margin-top:20px"><div class="qprog"><i style="width:${i / n * 100}%"></i></div><div class="qq">${esc(QUIZ[i][0])}</div>
    <div class="qans"><button class="btn" data-a="2">Ναι, πολύ</button><button class="btn" data-a="1">Λίγο</button><button class="btn" data-a="0">Όχι</button></div>
    <div class="qnav"><span>Ερώτηση ${i + 1} από ${n}</span>${i ? '<button class="btn alt sm" data-qback>← Πίσω</button>' : ''}</div></div>`;
  } else {
    const sc = quizScores().slice(0, 3);
    const fsc = [1, 2, 3, 4].map(f => ({ f, s: sc.reduce((t, x) => { const L = D.filter(d => d.k === x.k); return t + x.p * (L.length ? L.filter(d => d.f.includes(f)).length / L.length : 0); }, 0) })).sort((a, b) => b.s - a.s);
    const bf = fsc[0].f;
    h = `<h1>Αυτά σου ταιριάζουν περισσότερο</h1><p class="lede">Με βάση τις απαντήσεις σου. Δεν είναι ετυμηγορία, είναι αφετηρία για να ψάξεις.</p>
    <div class="box" style="border-color:${COL(bf)}"><h3 style="color:${COL(bf)}">Πεδίο που σου ταιριάζει: ${bf}ο · ${FIELDS[bf].t}</h3><p style="margin:0">Μαθήματα στη Γ' Λυκείου: ${FIELDS[bf].subj.join(' · ')}. ${fsc[1].s > fsc[0].s * .8 ? `Κοντά βρίσκεται και το ${fsc[1].f}ο πεδίο (${FIELDS[fsc[1].f].t}).` : ''}</p></div>
    <div class="res">${sc.map(x => { const c = CAT[x.k], L = D.filter(d => d.k === x.k); return `<div class="rcard"><div class="pc">${x.p}%</div><div><h3>${esc(c[1])}</h3><p>${esc(c[6])} ${L.length} τμήματα, βάσεις ${fmt(Math.min(...L.map(d => d.b)))} – ${fmt(Math.max(...L.map(d => d.b)))}.</p><button class="btn sm" data-gocat="${x.k}">Δες τις σχολές</button></div></div>`; }).join('')}</div>
    <p style="margin-top:18px" class="acts"><button class="btn alt" data-qreset>Κάνε το ξανά</button>${st.quiz.mode === 'quick' ? '<button class="btn alt" data-qmode="full">Κάνε το πλήρες τεστ</button>' : ''}</p>${contactHTML()}`;
  }
  h += `<div class="box" style="margin-top:30px"><h3>Ή ξεκίνα από το επάγγελμα</h3><p class="note" style="margin:0">Διάλεξε τι θα ήθελες να κάνεις και θα δεις ποια τμήματα οδηγούν εκεί.</p>
    <div class="profs">${PROF.map(p => `<button data-prof="${esc(p[0])}">${esc(p[0])}</button>`).join('')}</div></div>`;
  $('#quiz').innerHTML = h;
}

/* ---------- ΧΑΡΤΗΣ ---------- */
let map = null, mlayer = null, mapTried = false;
const share = (ok, n) => { const p = n ? ok / n : 0; return p >= .6 ? '#127a4f' : p >= .25 ? '#e0a400' : '#c1121f'; };
function initMap() {
  if (mapTried) return; mapTried = true;
  if (!window.L) { drawMap(); return; }
  map = L.map('map', { scrollWheelZoom: false, zoomSnap: .25 });
  map.fitBounds([[34.9, 19.6], [41.7, 28.3]]);
  const TILES = [
    [['https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}'], 'Χάρτης © <a href="https://www.esri.com/">Esri</a>, HERE, Garmin, © OpenStreetMap'],
    [['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>']];
  let ti = 0, errs = 0, base = null;
  const useTiles = i => { if (base) map.removeLayer(base); errs = 0; base = L.layerGroup(TILES[i][0].map((u, k) => L.tileLayer(u, { maxZoom: 12, minZoom: 5, attribution: k ? '' : TILES[i][1] }).on('tileerror', () => { if (++errs !== 6) return; if (ti < TILES.length - 1) useTiles(++ti); else { map.remove(); map = null; $('#map').className = ''; drawMap(); } }))).addTo(map); };
  useTiles(0);
  mlayer = L.layerGroup().addTo(map);
  map.on('click', () => { if (st.city) pick(''); });
  drawMap();
}
function pick(r) { st.city = st.city === r ? '' : r; render(); }
function drawMap() {
  const S = {}; filt({ nc: 1 }).forEach(d => { if (!S[d.r]) S[d.r] = { n: 0, ok: 0 }; S[d.r].n++; if (d.b <= st.me) S[d.r].ok++; });
  const cities = Object.keys(S).sort((a, b) => S[b].n - S[a].n);
  const sz = n => 5 + Math.sqrt(n) * 3.2;
  if (map) {
    mlayer.clearLayers();
    if (st.home && GEO[st.home]) {
      L.marker(GEO[st.home], { icon: L.divIcon({ className: '', html: '<div style="width:16px;height:16px;background:#0b4f8a;border:3px solid #fff;transform:rotate(45deg);box-shadow:0 1px 4px rgba(0,0,0,.4)"></div>', iconSize: [16, 16], iconAnchor: [8, 8] }) }).bindTooltip('Το σπίτι σου: ' + esc(st.home)).addTo(mlayer);
      if (st.km) L.circle(GEO[st.home], { radius: st.km / 1.25 * 1000, color: '#0b4f8a', weight: 1.5, dashArray: '6 6', fill: false }).addTo(mlayer);
    }
    cities.filter(r => GEO[r]).forEach(r => {
      const s = S[r], sel = st.city === r;
      const mk = L.circleMarker(GEO[r], { radius: sz(s.n), color: sel ? '#141821' : '#ffffff', weight: sel ? 4 : 2, fillColor: share(s.ok, s.n), fillOpacity: st.city && !sel ? .35 : .88 });
      mk.bindTooltip(`<b>${esc(r)}</b><br>${s.n} τμήματα · πιάνεις ${s.ok}`, { direction: 'top', offset: [0, -6] });
      mk.on('click', e => { L.DomEvent.stopPropagation(e); pick(r); }); mk.addTo(mlayer);
      if (s.n >= 8 || sel) L.tooltip({ permanent: true, direction: 'right', className: 'lbl', offset: [sz(s.n) + 2, 0] }).setLatLng(GEO[r]).setContent(esc(r)).addTo(mlayer);
    });
  } else {
    const W = 600, H = 520, x = lo => (lo - 19.2) / (28.8 - 19.2) * W, y = la => (42 - la) / (42 - 34.6) * H;
    $('#map').innerHTML = `<svg class="fb" viewBox="0 0 ${W} ${H}"><text x="14" y="24" font-size="13" fill="#5b6270">Χωρίς σύνδεση: ο χάρτης δείχνει μόνο τις πόλεις</text>` +
      (st.home && GEO[st.home] ? `<rect x="${x(GEO[st.home][1]) - 7}" y="${y(GEO[st.home][0]) - 7}" width="14" height="14" fill="#0b4f8a" stroke="#fff" stroke-width="2" transform="rotate(45 ${x(GEO[st.home][1])} ${y(GEO[st.home][0])})"/>` : '') +
      cities.filter(r => GEO[r]).map(r => { const s = S[r], [la, lo] = GEO[r], rr = 4 + Math.sqrt(s.n) * 2.8, sel = st.city === r;
        return `<g data-r="${esc(r)}" style="cursor:pointer"><circle cx="${x(lo)}" cy="${y(la)}" r="${rr}" fill="${share(s.ok, s.n)}" stroke="${sel ? '#141821' : '#fff'}" stroke-width="${sel ? 4 : 2}"/>${s.n >= 10 || sel ? `<text x="${x(lo) + rr + 4}" y="${y(la) + 4}" font-size="12" font-weight="700" fill="#141821">${esc(r)}</text>` : ''}</g>`; }).join('') + '</svg>';
  }
  $('#csel').textContent = st.city || 'Όλες οι πόλεις';
  $('#cclr').hidden = !st.city;
  $('#clist').innerHTML = cities.length ? cities.map(r => { const s = S[r], km = st.home && GEO[st.home] && GEO[r] ? Math.round(hav(GEO[st.home], GEO[r]) * 1.25 / 5) * 5 : null;
    return `<button class="cbtn" data-r="${esc(r)}" aria-pressed="${st.city === r}"><span>${esc(r)}${km != null ? `<small>${fmt(km)} χλμ</small>` : ''}</span><span class="cm"><i style="width:${s.n ? s.ok / s.n * 100 : 0}%"></i></span><span class="cn">${s.ok}/${s.n}</span></button>`; }).join('')
    : '<p class="note" style="padding:10px 4px">Καμία πόλη με αυτά τα φίλτρα.</p>';
}
function renderMap() {
  const fl = [st.field ? `${st.field}ο πεδίο` : '', st.prof ? `επάγγελμα: ${st.prof}` : '', st.q ? `αναζήτηση: «${st.q}»` : '', st.only ? 'μόνο όσα πιάνω' : ''].filter(Boolean);
  $('#mapF').innerHTML = fl.length ? `Ενεργά φίλτρα από τις Σχολές: <b>${esc(fl.join(' · '))}</b> <button class="btn alt sm" data-clrall>Καθαρισμός</button>` : '';
  $('#home').value = st.home; $('#km').value = String(st.km); $('#km').disabled = !st.home;
  if (mapTried) drawMap();
  const L = st.city ? filt().sort((a, b) => b.b - a.b) : [];
  $('#mapList').innerHTML = st.city ? `<section class="grp"><header><h2>${esc(st.city)}</h2><span class="m">${L.length} τμήματα · ${L.filter(d => d.b <= st.me).length} πιάνεις με ${fmt(st.me)}</span></header>${L.length ? rows(L, 200) : '<p class="empty">Κανένα τμήμα με τα τρέχοντα φίλτρα.</p>'}</section>`
    : '<p class="empty">Πάτα μια πόλη στον χάρτη ή στη λίστα για να δεις τα τμήματά της εδώ.</p>';
}

/* ---------- ΜΟΡΙΑ ---------- */
function calcVals() {
  const g = st.calc.g.map(v => v === '' ? null : Math.max(0, Math.min(20, +String(v).replace(',', '.'))));
  if (g.some(v => v == null || isNaN(v))) return null;
  const s = g.reduce((a, b) => a + b, 0), o = [...g].sort((a, b) => a - b);
  return { est: Math.round(250 * s), lo: Math.round(1000 * (.2 * s + .1 * (o[0] + o[1]))), hi: Math.round(1000 * (.2 * s + .1 * (o[2] + o[3]))) };
}
function renderCalc(only) {
  const f = st.calc.f, v = calcVals();
  if (!only) {
    $('#calc').innerHTML = `<h1>Πόσα μόρια θα έχω;</h1><p class="lede">Γράψε τους βαθμούς που περιμένεις (0–20) στα 4 μαθήματα του πεδίου σου. Τα μόρια είναι ο σταθμισμένος μέσος όρος τους επί 1.000.</p>
    <div class="seg" id="cf" role="group" aria-label="Πεδίο" style="margin-top:16px">${[1, 2, 3, 4].map(x => `<button data-cf="${x}" aria-pressed="${x === f}">${x}ο πεδίο</button>`).join('')}</div>
    <div class="calcg">${FIELDS[f].subj.map((s, i) => `<label>${s}<input type="number" inputmode="decimal" min="0" max="20" step="0.1" data-g="${i}" value="${esc(st.calc.g[i])}" placeholder="π.χ. 16"></label>`).join('')}</div>
    <div id="cres"></div>
    <div class="box"><h3>Γιατί δίνουμε εύρος;</h3><p style="margin:0">Κάθε τμήμα ορίζει δικούς του συντελεστές βαρύτητας για τα 4 μαθήματα (συνήθως 20% έως 30–35% το καθένα). Το «περίπου» υπολογίζεται με ίσους συντελεστές 25%. Το εύρος δείχνει τι γίνεται αν τα τμήματα δίνουν περισσότερο βάρος στα πιο αδύνατα ή στα πιο δυνατά σου μαθήματα.</p></div>
    <div class="box"><h3>Ελάχιστη Βάση Εισαγωγής (ΕΒΕ)</h3><p style="margin:0">Εκτός από τη βάση, κάθε τμήμα έχει και ΕΒΕ: ένα κατώτατο όριο που ορίζει το ίδιο το τμήμα, ως ποσοστό (συνήθως 80% έως 120%) του μέσου όρου όλων των υποψηφίων του πεδίου. Αν είσαι κάτω από την ΕΒΕ, δεν περνάς σε αυτό το τμήμα, ακόμα κι αν μένουν κενές θέσεις. Γι' αυτό το 2026 έμειναν σχεδόν 10.000 θέσεις κενές. Η ΕΒΕ κάθε τμήματος ανακοινώνεται στο Μηχανογραφικό.</p></div>
    <div class="box"><h3>Ειδικά μαθήματα</h3><p style="margin:0">Τμήματα όπως Αρχιτεκτονική, Ξένες Γλώσσες, Μουσικά και ΤΕΦΑΑ προσθέτουν ειδικό μάθημα ή δοκιμασίες. Εκεί τα μόρια μπορεί να ξεπερνούν τις 20.000. Ο υπολογιστής δεν τα περιλαμβάνει.</p></div>`;
  }
  const L = D.filter(d => d.f.includes(f));
  $('#cres').innerHTML = v ? `<div class="result"><div><div class="note">Περίπου</div><div class="big">${fmt(v.est)}</div><div class="note">από ${fmt(v.lo)} έως ${fmt(v.hi)} ανάλογα με το τμήμα</div></div>
    <div><p style="margin:0 0 6px">Στο ${f}ο πεδίο:</p><p style="margin:0"><b>${L.filter(d => d.b <= v.lo).length}</b> τμήματα σχεδόν σίγουρα<br><b>${L.filter(d => d.b > v.lo && d.b <= v.hi).length}</b> ίσως, ανάλογα με τους συντελεστές<br><b>${L.filter(d => d.b > v.hi).length}</b> θέλουν περισσότερα μόρια</p>
    <p style="margin:12px 0 0"><button class="btn" data-setme="${v.est}">Βάλε ${fmt(v.est)} ως στόχο μου</button></p></div></div>`
    : '<p class="note">Συμπλήρωσε και τα 4 μαθήματα για να δεις αποτέλεσμα.</p>';
}

/* ---------- Η ΛΙΣΤΑ ΜΟΥ ---------- */
const enc = o => 'PX1.' + btoa(unescape(encodeURIComponent(JSON.stringify(o))));
const dec = s => { try { return JSON.parse(decodeURIComponent(escape(atob(s.trim().replace(/^PX1\./, ''))))); } catch (e) { return null; } };
function renderMine() {
  const L = st.mine.map(i => D[i]), T = { dream: 0, real: 0, safe: 0 }; L.forEach(d => T[tier(d)]++);
  let adv = '';
  if (L.length) adv = !T.safe ? 'Πρόσθεσε και μερικά «σίγουρα» τμήματα στο τέλος, για να μη μείνεις εκτός.' : !T.dream ? 'Βάλε και ένα-δύο «όνειρα» στην κορυφή. Δεν χάνεις τίποτα αν δεν περάσεις.' : 'Καλή ισορροπία: όνειρα στην κορυφή, σίγουρα στο τέλος.';
  const code = enc({ n: st.name, m: st.me, l: st.mine });
  $('#mine').innerHTML = `<h1>Η λίστα μου</h1><p class="lede">Το πρόχειρο μηχανογραφικό σου. Η σειρά μετράει: βάλε πρώτα αυτό που θέλεις περισσότερο. Σύρε τις γραμμές ή χρησιμοποίησε τα βελάκια.</p>
  <div class="homebox noprint" style="margin-top:14px"><label for="sname">Όνομα (για τον καθηγητή σου)</label><input id="sname" value="${esc(st.name)}" placeholder="π.χ. Μαρία Κ., Β2"></div>
  ${L.length ? `<div class="tiers"><div class="tier"><b class="t-dream" style="background:none">${T.dream}</b><span>Όνειρο: η βάση είναι πάνω από τον στόχο ${fmt(st.me)}</span></div><div class="tier"><b style="color:var(--mid)">${T.real}</b><span>Ρεαλιστικό: έως 1.500 μόρια κάτω</span></div><div class="tier"><b style="color:var(--ok)">${T.safe}</b><span>Σίγουρο: πάνω από 1.500 κάτω</span></div></div>
  <p class="note">${adv}</p>
  <ol class="ml" id="ml">${L.map((d, i) => `<li class="mi" draggable="true" data-i="${i}"><span class="num" title="Σύρε για αλλαγή σειράς">${i + 1}</span><span><span class="nm" data-open="${d.id}">${esc(d.n)}</span><br><span class="note">${esc(d.u)} · ${esc(d.c)} · ${fmt(d.b)}${d.est ? ' (2025)' : ''}</span></span><span class="tb2 ${TIER[tier(d)][1]}">${TIER[tier(d)][0]}</span><span class="ctl"><button data-mv="${i}" data-dir="-1" aria-label="Πάνω">↑</button><button data-mv="${i}" data-dir="1" aria-label="Κάτω">↓</button><button data-rm="${d.id}" aria-label="Αφαίρεση">×</button></span></li>`).join('')}</ol>
  <div class="acts noprint" style="margin-top:18px"><button class="btn" data-print>Εκτύπωση</button><button class="btn alt" data-copytext>Αντιγραφή ως κείμενο</button><button class="btn alt" data-cmp3>Σύγκρινε τα 3 πρώτα</button></div>
  <div class="box noprint"><h3>Στείλε τη λίστα στον καθηγητή σου</h3><p class="note" style="margin:0 0 8px">Αντίγραψε αυτόν τον κωδικό και στείλ' τον. Ο καθηγητής τον επικολλά στη σελίδα «Για καθηγητές».</p><div class="code">${esc(code)}</div><p style="margin:10px 0 0"><button class="btn alt sm" data-copycode>Αντιγραφή κωδικού</button></p></div>${contactHTML()}`
  : `<div class="box"><h3>Η λίστα σου είναι άδεια</h3><p>Άνοιξε ένα τμήμα και πάτα «★ Στη λίστα μου». Αν δεν ξέρεις από πού να ξεκινήσεις, κάνε το τεστ.</p><div class="acts"><a class="btn" href="#discover">Ανακάλυψη σχολών</a><a class="btn alt" href="#quiz">Κάνε το τεστ</a></div></div>`}`;
}
function moveMine(i, j) { if (j < 0 || j >= st.mine.length) return; const a = [...st.mine]; const [x] = a.splice(i, 1); a.splice(j, 0, x); st.mine = a; }

/* ---------- ΓΙΑ ΚΑΘΗΓΗΤΕΣ ---------- */
let tchText = '';
function renderTeacher() {
  const codes = tchText.split(/\s+/).filter(s => s.startsWith('PX1.')).map(dec).filter(Boolean);
  const cnt = {}; codes.forEach(c => (c.l || []).forEach(i => { if (D[i]) cnt[i] = (cnt[i] || 0) + 1; }));
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 10);
  $('#teacher').innerHTML = `<h1>Για καθηγητές και συμβούλους</h1><p class="lede">Οι μαθητές αντιγράφουν τον κωδικό από τη «Λίστα μου» και σου τον στέλνουν. Επικόλλησε εδώ όσους κωδικούς έχεις, έναν σε κάθε γραμμή. Δεν αποθηκεύεται τίποτα πουθενά.</p>
  <textarea id="tch" placeholder="PX1.eyJu...">${esc(tchText)}</textarea>
  <p class="note">${codes.length ? `Διαβάστηκαν ${codes.length} λίστες.` : 'Δεν υπάρχουν ακόμα κωδικοί.'}</p>
  ${codes.length ? `<div class="box"><h3>Τα πιο δημοφιλή τμήματα στην τάξη</h3><ol>${top.map(([i, n]) => `<li><span data-open="${i}" style="cursor:pointer;font-weight:600">${esc(D[i].n)}</span>, ${esc(D[i].u)} (${esc(D[i].c)}): ${n} μαθητές</li>`).join('')}</ol></div>
  <div class="studs">${codes.map(c => { const L = (c.l || []).filter(i => D[i]).map(i => D[i]); const T = { dream: 0, real: 0, safe: 0 }; L.forEach(d => T[d.b > c.m ? 'dream' : d.b >= c.m - 1500 ? 'real' : 'safe']++);
    return `<div class="stud"><h3>${esc(c.n || 'Χωρίς όνομα')}</h3><p class="note" style="margin:4px 0">Στόχος ${fmt(c.m)} · ${L.length} επιλογές · ${T.dream} όνειρα, ${T.real} ρεαλιστικά, ${T.safe} σίγουρα${!T.safe && L.length ? ' · <b style="color:var(--no)">κανένα σίγουρο</b>' : ''}</p><ol>${L.map(d => `<li>${esc(d.n)}, ${esc(d.c)} (${fmt(d.b)})</li>`).join('')}</ol></div>`; }).join('')}</div>` : ''}`;
}

/* ---------- μηδενισμός ---------- */
function resetAll(everything) {
  Object.assign(st, { field: 0, cat: '', q: '', city: '', only: false, prof: '', km: 0, view: 'cat' });
  $('#q').value = ''; $('#prof').value = '';
  if (everything) { Object.assign(st, { me: 15000, mine: [], cmp: [], home: '', quiz: { mode: null, i: 0, a: [] }, calc: { f: 2, g: ['', '', '', ''] }, name: '' }); toast('Όλα μηδενίστηκαν'); go('home'); return; }
  render();
}

/* ---------- γενικό render ---------- */
function render() {
  const n = st.mine.length || '';
  $('#mineN').textContent = n; $('#mineN2').textContent = n;
  renderTray();
  if (st.tab === 'discover') renderDiscover();
  else if (st.tab === 'quiz') renderQuiz();
  else if (st.tab === 'map') renderMap();
  else if (st.tab === 'calc') renderCalc();
  else if (st.tab === 'mine') renderMine();
  else if (st.tab === 'teacher') renderTeacher();
  save();
}

/* ---------- συμβάντα ---------- */
Object.keys(GEO).sort((a, b) => a.localeCompare(b, 'el')).forEach(c => { $('#home').insertAdjacentHTML('beforeend', `<option>${esc(c)}</option>`); });
[...new Set(D.map(d => d.r))].sort((a, b) => a.localeCompare(b, 'el')).forEach(c => $('#city').insertAdjacentHTML('beforeend', `<option>${esc(c)}</option>`));
$('#profs').innerHTML = PROF.map(p => `<option value="${esc(p[0])}">`).join('');

const setMe = v => { v = Math.max(5000, Math.min(21000, Math.round(+v || 0))); st.me = v; render(); };
$('#me').addEventListener('change', e => setMe(e.target.value));
$('#meR').addEventListener('input', e => setMe(e.target.value));
$('#q').addEventListener('input', e => { st.q = e.target.value; st.cat = ''; render(); });
$('#city').addEventListener('change', e => { st.city = e.target.value; render(); });
$('#only').addEventListener('change', e => { st.only = e.target.checked; render(); });
$('#prof').addEventListener('change', e => { const v = e.target.value.trim(), p = PROF.find(x => x[0].toLowerCase() === v.toLowerCase()) || PROF.find(x => v && x[0].toLowerCase().includes(v.toLowerCase())); st.prof = p ? p[0] : ''; if (!p && v) toast('Δεν βρέθηκε αυτό το επάγγελμα'); st.cat = ''; render(); });
$('#home').addEventListener('change', e => { st.home = e.target.value; if (!st.home) st.km = 0; render(); });
$('#km').addEventListener('change', e => { st.km = +e.target.value; render(); });
$('#cclr').addEventListener('click', () => pick(''));
$('#map').addEventListener('click', e => { const g = e.target.closest && e.target.closest('g[data-r]'); if (g) pick(g.dataset.r); });

document.addEventListener('click', e => {
  const t = e.target, c = s => t.closest(s);
  let el;
  if ((el = c('[data-open]'))) { open(+el.dataset.open); return; }
  if ((el = c('[data-close]'))) { el.closest('dialog').close(); return; }
  if ((el = c('[data-fav]'))) { const id = +el.dataset.fav; toggleFav(id); render(); open(id); return; }
  if ((el = c('[data-cmp]'))) { const id = +el.dataset.cmp; toggleCmp(id); render(); if ($('#cmpDlg').open) { st.cmp.length ? openCmp() : $('#cmpDlg').close(); } else open(id); return; }
  if (c('[data-showcmp]')) { openCmp(); return; }
  if ((el = c('[data-reset]'))) { resetAll(el.dataset.reset === 'all'); $('#rstDlg').close(); return; }
  if (c('#resetF')) { resetAll(false); toast('Τα κριτήρια μηδενίστηκαν'); return; }
  if (c('#resetAll')) { $('#rstDlg').showModal(); return; }
  if (c('[data-clrall]')) { st.field = 0; st.prof = ''; st.q = ''; st.only = false; st.cat = ''; render(); return; }
  if (c('[data-clrcmp]')) { st.cmp = []; render(); return; }
  if ((el = c('.fcard'))) { const f = +el.dataset.f; st.field = st.field === f ? 0 : f; render(); return; }
  if ((el = c('#view button'))) { st.view = el.dataset.v; st.cat = ''; render(); return; }
  if ((el = c('[data-cat]'))) { st.cat = el.dataset.cat; render(); $('#list').scrollIntoView({ behavior: 'smooth' }); return; }
  if ((el = c('[data-more]'))) { const tp = document.getElementById(el.dataset.more); el.parentElement.outerHTML = tp.innerHTML; return; }
  if (c('[data-clrprof]')) { st.prof = ''; $('#prof').value = ''; render(); return; }
  if ((el = c('.cbtn'))) { pick(el.dataset.r); return; }
  if ((el = c('.qans [data-a]'))) { st.quiz.a[st.quiz.i] = +el.dataset.a; st.quiz.i++; render(); return; }
  if (c('[data-qback]')) { st.quiz.i = Math.max(0, st.quiz.i - 1); render(); return; }
  if (c('[data-qreset]')) { st.quiz = { mode: null, i: 0, a: [] }; render(); return; }
  if ((el = c('[data-qmode]'))) { const m = el.dataset.qmode; st.quiz = m === 'full' && st.quiz.mode === 'quick' && st.quiz.i >= qN() ? { mode: m, i: QUIZ_QUICK, a: st.quiz.a } : { mode: m, i: 0, a: [] }; render(); window.scrollTo(0, 0); return; }
  if ((el = c('[data-gocat]'))) { st.view = 'cat'; st.cat = el.dataset.gocat; st.q = ''; st.prof = ''; st.field = 0; go('discover'); return; }
  if ((el = c('[data-prof]'))) { st.prof = el.dataset.prof; st.view = 'cat'; st.cat = ''; st.q = ''; go('discover'); return; }
  if ((el = c('[data-cf]'))) { st.calc.f = +el.dataset.cf; renderCalc(); save(); return; }
  if ((el = c('[data-setme]'))) { st.me = +el.dataset.setme; st.field = st.calc.f; toast('Ο στόχος σου έγινε ' + fmt(st.me)); go('discover'); return; }
  if ((el = c('[data-mv]'))) { const i = +el.dataset.mv; moveMine(i, i + (+el.dataset.dir)); render(); return; }
  if ((el = c('[data-rm]'))) { toggleFav(+el.dataset.rm); render(); return; }
  if (c('[data-print]')) { try { window.print(); } catch (er) { toast('Η εκτύπωση δεν επιτρέπεται εδώ'); } return; }
  if (c('[data-copytext]')) { copy((st.name ? st.name + '\n' : '') + `Στόχος: ${fmt(st.me)} μόρια\n` + st.mine.map((i, k) => `${k + 1}. ${D[i].n}, ${D[i].u} (${D[i].c}), βάση ${fmt(D[i].b)}${D[i].est ? ' (2025)' : ''}, ${TIER[tier(D[i])][0]}`).join('\n')); return; }
  if (c('[data-copycode]')) { copy(enc({ n: st.name, m: st.me, l: st.mine }), 'Ο κωδικός αντιγράφηκε'); return; }
  if (c('[data-cmp3]')) { st.cmp = st.mine.slice(0, 3); render(); if (st.cmp.length >= 2) openCmp(); return; }
});
document.querySelectorAll('dialog').forEach(dl => dl.addEventListener('click', e => { if (e.target === dl) dl.close(); }));
document.addEventListener('input', e => {
  if (e.target.matches('[data-g]')) { st.calc.g[+e.target.dataset.g] = e.target.value; renderCalc(true); save(); }
  else if (e.target.id === 'sname') { st.name = e.target.value; save(); const cd = $('#mine .code'); if (cd) cd.textContent = enc({ n: st.name, m: st.me, l: st.mine }); }
  else if (e.target.id === 'tch') { tchText = e.target.value; const p = e.target.selectionStart; renderTeacher(); const t = $('#tch'); t.focus(); t.setSelectionRange(p, p); }
});
/* σύρσιμο στη λίστα */
let dragI = null;
document.addEventListener('dragstart', e => { const li = e.target.closest && e.target.closest('.mi'); if (li) { dragI = +li.dataset.i; li.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; } });
document.addEventListener('dragover', e => { if (dragI != null && e.target.closest && e.target.closest('.mi')) e.preventDefault(); });
document.addEventListener('drop', e => { const li = e.target.closest && e.target.closest('.mi'); if (li && dragI != null) { e.preventDefault(); moveMine(dragI, +li.dataset.i); dragI = null; render(); } });
document.addEventListener('dragend', () => { dragI = null; document.querySelectorAll('.mi.drag').forEach(x => x.classList.remove('drag')); });

applyBrand();
show(location.hash.slice(1) || 'home', true);
})();
