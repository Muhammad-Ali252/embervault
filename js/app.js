import { startGL } from './gl.js';

/* ---------- sample data (demo only: no backend, no real money) ---------- */
const GAMES = [
  { id: 'g1', n: 'Prism Run',     c: 'Arcade',  t: 'hot', g: 'linear-gradient(160deg,#ff9a3d,#ff3d5a 60%,#3a1470)', p: 'M12 3l8 5v8l-8 5-8-5V8z M4 8l8 5 8-5 M12 13v8' },
  { id: 'g2', n: 'Tide Ladder',   c: 'Skill',   t: 'new', g: 'linear-gradient(160deg,#37e6d0,#1c8fb3 55%,#0c2a5a)', p: 'M5 20V6l7-3 7 3v14 M5 12h14 M5 16h14 M9 20V6 M15 20V6' },
  { id: 'g3', n: 'Ember Spin',    c: 'Wheel',   t: 'hot', g: 'linear-gradient(160deg,#ffd26a,#ff6a2e 55%,#8b1e1e)', p: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 3v18 M3 12h18 M5.6 5.6l12.8 12.8 M18.4 5.6L5.6 18.4' },
  { id: 'g4', n: 'Glass Cards',   c: 'Cards',   t: '',    g: 'linear-gradient(160deg,#8af5e6,#4a7bd8 55%,#241b63)', p: 'M7 4h9a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M10 9l3 3-3 3-3-3z' },
  { id: 'g5', n: 'Neon Dice',     c: 'Dice',    t: 'new', g: 'linear-gradient(160deg,#ff5b8a,#b32dd0 55%,#241352)', p: 'M5 5h14v14H5z M9 9h.01 M15 9h.01 M12 12h.01 M9 15h.01 M15 15h.01' },
  { id: 'g6', n: 'Cinder Match',  c: 'Puzzle',  t: '',    g: 'linear-gradient(160deg,#ffb36a,#e2552a 55%,#3b1a12)', p: 'M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M16.5 13l3.5 3.5-3.5 3.5-3.5-3.5z' },
  { id: 'g7', n: 'Frost Drop',    c: 'Arcade',  t: '',    g: 'linear-gradient(160deg,#b7fff4,#37c7d6 55%,#0f3b4a)', p: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5' },
  { id: 'g8', n: 'Vault Quest',   c: 'Skill',   t: 'hot', g: 'linear-gradient(160deg,#ffcf5a,#ff7a3a 50%,#5a1d3a)', p: 'M4 6h16v13H4z M4 10h16 M12 13v3 M8 6V4h8v2' },
];
const CATS = ['All', ...new Set(GAMES.map((g) => g.c))];
const TX0 = [
  { k: 'in', t: 'Welcome gift', d: 'Today', a: 25 },
  { k: 'out', t: 'Prism Run', d: 'Today', a: 4.5 },
  { k: 'in', t: 'Daily streak', d: 'Yesterday', a: 2 },
  { k: 'out', t: 'Ember Spin', d: 'Yesterday', a: 6 },
];
const PERKS = [['Lv 1', 'Starter vault'], ['Lv 3', 'Daily streak boost'], ['Lv 5', 'Early access to new games'], ['Lv 8', 'Custom vault skin'], ['Lv 12', 'Priority support']];

/* ---------- tiny state (localStorage when allowed) ---------- */
const mem = {};
const store = {
  get(k, d) { try { const v = localStorage.getItem('ev_' + k); return v == null ? d : JSON.parse(v); } catch { return k in mem ? mem[k] : d; } },
  set(k, v) { mem[k] = v; try { localStorage.setItem('ev_' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const S = {
  user: store.get('user', null),
  bal: store.get('bal', 0),
  tx: store.get('tx', []),
  xp: store.get('xp', 0),
};
const save = () => { store.set('user', S.user); store.set('bal', S.bal); store.set('tx', S.tx); store.set('xp', S.xp); };
const money = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const level = () => Math.floor(S.xp / 100) + 1;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- 3D background layout per route ---------- */
let route = 'home';
const wide = () => innerWidth >= 760;
function layout() {
  if (route === 'home') return wide() ? { x: 0.52, y: 0.02, s: 0.95, d: 1 } : { x: 0, y: 0.42, s: 0.4, d: 1 };
  return wide() ? { x: 0.8, y: 0.45, s: 0.5, d: 0.5 } : { x: 0.55, y: 0.85, s: 0.3, d: 0.35 };
}
const fx = startGL($('#gl'), layout);

/* ---------- toast + sheet ---------- */
let tt;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2400); }
function openSheet(html) {
  const s = $('#sheet'); s.innerHTML = `<button class="x" aria-label="Close">✕</button>` + html;
  s.hidden = false; $('#sheetBg').hidden = false;
  $('.x', s).onclick = closeSheet; $('#sheetBg').onclick = closeSheet;
  const f = $('input', s); if (f) setTimeout(() => f.focus(), 60);
  return s;
}
function closeSheet() { $('#sheet').hidden = true; $('#sheetBg').hidden = true; }
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

/* ---------- auth (local demo, nothing leaves the browser) ---------- */
function authSheet(mode = 'signup') {
  const su = mode === 'signup';
  const s = openSheet(`
    <h3>${su ? 'Create your vault' : 'Welcome back'}</h3>
    <p class="s">${su ? 'Demo sign-up. Nothing is sent anywhere.' : 'Demo sign-in. Any name works.'}</p>
    <form id="af" novalidate>
      <label class="field"><span>Player name</span><input name="n" autocomplete="nickname" maxlength="18" placeholder="e.g. Nova" required></label>
      ${su ? '<label class="field"><span>Email (optional)</span><input name="e" type="email" autocomplete="email" placeholder="you@example.com"></label>' : ''}
      <button class="btn hot" type="submit">${su ? 'Create vault' : 'Sign in'}</button>
    </form>
    <p class="s" style="margin:14px 0 0;text-align:center">${su ? 'Have a vault?' : 'New here?'} <a href="#" id="sw" style="color:var(--ice);font-weight:700">${su ? 'Sign in' : 'Create one'}</a></p>`);
  $('#sw', s).onclick = (e) => { e.preventDefault(); authSheet(su ? 'login' : 'signup'); };
  $('#af', s).onsubmit = (e) => {
    e.preventDefault();
    const n = new FormData(e.target).get('n').toString().trim();
    if (n.length < 2) { toast('Pick a name with 2+ characters'); return; }
    S.user = n;
    if (su && !S.tx.length) { S.bal += 25; S.tx = TX0.slice(0, 1).map((x) => ({ ...x })); S.xp = 20; }
    if (!su && !S.tx.length) S.tx = TX0.map((x) => ({ ...x }));
    save(); closeSheet(); renderWho(); render(); fx.setPulse(); toast(`Welcome, ${n}`);
  };
}
const needAuth = () => { if (S.user) return false; authSheet('signup'); return true; };

/* ---------- header ---------- */
function renderWho() {
  $('#who').innerHTML = S.user
    ? `<span class="chip"><i></i>${money(S.bal)}</span><button class="btn ghost sm" id="out">Sign out</button>`
    : `<button class="btn ghost sm" id="li">Sign in</button><button class="btn hot sm" id="su">Join</button>`;
  if (S.user) $('#out').onclick = () => { S.user = null; save(); renderWho(); render(); toast('Signed out'); };
  else { $('#li').onclick = () => authSheet('login'); $('#su').onclick = () => authSheet('signup'); }
}

/* ---------- views ---------- */
const cardHTML = (g) => `
  <div class="stage"><button class="card" data-g="${g.id}" aria-label="Open ${esc(g.n)}">
    <div class="art" style="--g:${g.g}"></div>
    ${g.t ? `<span class="tag ${g.t}">${g.t}</span>` : ''}
    <svg class="gl" viewBox="0 0 24 24"><path d="${g.p}"/></svg>
    <div class="meta"><b>${esc(g.n)}</b><small>${g.c}</small></div>
  </button></div>`;

const views = {
  home: () => `
    <section class="hero">
      <span class="eyebrow">Demo lobby · 3D UI concept</span>
      <h1>Play<br><em>bright.</em></h1>
      <p class="lead">A glowing vault of quick games, built mobile-first with a real-time 3D core. Sample data only: no payments, no accounts, nothing stored off your device.</p>
      <div class="cta"><button class="btn hot" id="c1">${S.user ? 'Open lobby' : 'Create your vault'}</button><a class="btn ghost" href="#/lobby">Browse games</a></div>
      <div class="stats"><div class="stat"><b>${GAMES.length}</b><small>Sample games</small></div><div class="stat"><b>3D</b><small>WebGL2 core</small></div><div class="stat"><b>0</b><small>Libraries</small></div></div>
    </section>
    <section class="sec"><div class="sec-h"><h2>Hot right now</h2><a href="#/lobby">See all →</a></div>
      <div class="rail">${GAMES.filter((g) => g.t).map(cardHTML).join('')}</div></section>
    <section class="sec"><div class="sec-h"><h2>How it works</h2></div>
      <div class="steps">
        <div class="step"><i>1</i><div><b>Make a vault</b><p>Pick a player name. It lives in your browser.</p></div></div>
        <div class="step"><i>2</i><div><b>Load demo credit</b><p>Tap a quick amount in Wallet to try the flow.</p></div></div>
        <div class="step"><i>3</i><div><b>Play and level up</b><p>Every round earns XP and unlocks perks.</p></div></div>
      </div></section>
    <footer class="foot">Embervault is a design and front-end concept with sample data. 18+ only if adapted for real use; play responsibly.</footer>`,

  lobby: () => `
    <section class="sec"><div class="sec-h"><h2>Lobby</h2></div>
      <input class="search" id="q" type="search" placeholder="Search games" aria-label="Search games">
      <div class="filters" id="fl">${CATS.map((c, i) => `<button class="${i ? '' : 'on'}" data-c="${c}">${c}</button>`).join('')}</div>
      <div class="grid" id="gg"></div></section>`,

  wallet: () => `
    <section class="sec"><div class="sec-h"><h2>Wallet</h2></div>
      <div class="vault"><div class="vcard" id="vc"><small>Vault balance</small><div class="amt">${money(S.bal)}</div>
        <div class="row"><span>${esc(S.user || 'Guest')}</span><span>•••• ${String(1000 + (S.xp % 9000))}</span></div></div></div>
      <div class="two">
        <div class="panel"><b>Add demo credit</b><div class="quick" id="qk">${[5, 10, 25, 50].map((a, i) => `<button data-a="${a}" class="${i === 1 ? 'on' : ''}">$${a}</button>`).join('')}</div>
          <button class="btn ice" id="add" style="width:100%">Add credit</button>
          <p style="color:var(--mut);font-size:13px;margin:10px 0 0">Demo balance only. Nothing here is real money.</p></div>
        <div><div class="sec-h" style="margin-top:6px"><h2 style="font-size:22px">Activity</h2></div><div class="list">${S.tx.length ? S.tx.map((t) => `
          <div class="tx"><div class="ic ${t.k}">${t.k === 'in' ? '+' : '−'}</div><div><b>${esc(t.t)}</b><small>${esc(t.d)}</small></div><b class="${t.k}">${t.k === 'in' ? '+' : '−'}${money(t.a)}</b></div>`).join('') : '<div class="panel" style="color:var(--mut)">No activity yet.</div>'}</div></div>
      </div></section>`,

  level: () => {
    const lv = level(), p = S.xp % 100;
    return `<section class="sec"><div class="sec-h"><h2>Level</h2></div>
      <div class="panel" style="text-align:center"><div class="ring" style="--p:${p}"><b>${lv}</b></div>
        <p style="margin:14px 0 0;color:var(--mut)">${S.user ? `${p}/100 XP to level ${lv + 1}` : 'Sign in to start earning XP'}</p></div>
      <div class="perks">${PERKS.map(([l, t]) => `<div class="perk ${parseInt(l.slice(3)) > lv ? 'lock' : ''}"><span>${l}</span><b>${t}</b></div>`).join('')}</div></section>`;
  },
};

/* ---------- render + router ---------- */
function render() {
  const r = (location.hash.replace(/^#\/?/, '') || 'home').split('?')[0];
  route = views[r] ? r : 'home';
  $('#view').innerHTML = views[route]();
  $$('[data-r]').forEach((a) => a.classList.toggle('on', a.dataset.r === route));
  scrollTo({ top: 0 });
  bind();
}
function bind() {
  const c1 = $('#c1'); if (c1) c1.onclick = () => { if (S.user) location.hash = '#/lobby'; else authSheet('signup'); };
  if (route === 'lobby') {
    let cat = 'All', q = '';
    const draw = () => {
      const list = GAMES.filter((g) => (cat === 'All' || g.c === cat) && g.n.toLowerCase().includes(q));
      $('#gg').innerHTML = list.length ? list.map(cardHTML).join('') : '<p style="color:var(--mut)">No games match.</p>';
      bindCards();
    };
    $('#fl').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; cat = b.dataset.c; $$('#fl button').forEach((x) => x.classList.toggle('on', x === b)); draw(); };
    $('#q').oninput = (e) => { q = e.target.value.trim().toLowerCase(); draw(); };
    draw();
  }
  if (route === 'wallet') {
    let amt = 10;
    $('#qk').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; amt = +b.dataset.a; $$('#qk button').forEach((x) => x.classList.toggle('on', x === b)); };
    $('#add').onclick = () => {
      if (needAuth()) return;
      S.bal += amt; S.tx.unshift({ k: 'in', t: 'Demo credit', d: 'Just now', a: amt }); S.tx = S.tx.slice(0, 30); save(); renderWho(); render(); fx.setPulse(); toast(`Added ${money(amt)} demo credit`);
    };
    const vc = $('#vc'), st = vc.parentElement;
    st.onpointermove = (e) => { const b = st.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5; vc.style.setProperty('--ry', x * 14 + 'deg'); vc.style.setProperty('--rx', -y * 14 + 'deg'); vc.style.setProperty('--sh', x * 120 + '%'); };
    st.onpointerleave = () => { vc.style.removeProperty('--ry'); vc.style.removeProperty('--rx'); vc.style.removeProperty('--sh'); };
  }
  bindCards();
}
function bindCards() {
  $$('.card').forEach((c) => {
    c.onpointermove = (e) => {
      if (e.pointerType === 'touch') return;
      const b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      c.classList.add('live'); c.style.setProperty('--ry', (x - 0.5) * 18 + 'deg'); c.style.setProperty('--rx', (0.5 - y) * 18 + 'deg');
      c.style.setProperty('--mx', x * 100 + '%'); c.style.setProperty('--my', y * 100 + '%');
    };
    c.onpointerleave = () => { c.classList.remove('live'); c.style.removeProperty('--ry'); c.style.removeProperty('--rx'); };
    c.onclick = () => play(GAMES.find((g) => g.id === c.dataset.g));
  });
}
function play(g) {
  if (needAuth()) return;
  const cost = 2;
  if (S.bal < cost) { toast('Add demo credit in Wallet first'); location.hash = '#/wallet'; return; }
  const win = Math.random() < 0.42, gain = win ? +(cost * (1.5 + Math.random() * 2)).toFixed(2) : 0;
  S.bal = +(S.bal - cost + gain).toFixed(2); S.xp += 12;
  S.tx.unshift({ k: 'out', t: g.n, d: 'Just now', a: cost });
  if (win) S.tx.unshift({ k: 'in', t: g.n + ' payout', d: 'Just now', a: gain });
  S.tx = S.tx.slice(0, 30); save(); renderWho(); fx.setPulse();
  toast(win ? `${g.n}: demo round won ${money(gain)}` : `${g.n}: demo round over, +12 XP`);
}

addEventListener('hashchange', render);
renderWho(); render();
