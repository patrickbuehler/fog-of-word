{
const E = Engine, app = document.getElementById('app');
const $ = s => app.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const embedded = (() => { try { return window.self !== window.top; } catch { return true; } })();
// claude.ai's frame blocks the native share menu, so only offer it where it can open.
const canShare = !embedded && !!navigator.share;
// Inside claude.ai the page can't see its own address, so challenge links use this one.
const HOSTED = 'https://claude.ai/artifact/31FsL5fp4h2jpNaL63YLAS';

// Storage may be missing in a private window or a sandboxed frame; the game still works without it.
// `found` holds best scores and `maps` the answers behind them, for the little maps on the home page.
const KEY = 'fogofword.v1', OLD = 'bedrock.v1';
const save = { found: {}, maps: {}, days: {}, disputes: [], names: ['', ''], mode: 'solo', game: null, lives: E.STRIKES };
try {
  const old = JSON.parse(localStorage.getItem(OLD));
  Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || (old && { days: old.days || {}, found: old.found || {}, names: old.names || save.names, disputes: old.disputes || [] }));
  delete save.strikes; // The old default of three was saved for everyone, so it can't be told apart from a choice.
} catch {}
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };

let g = null, msg = null, fresh = null, rareNow = null, focus = null, timer = 0, live = null;

// A losing miss can still be disputed, so the map stays hidden until that is settled.
const pending = () => g.over?.why === 'dark' && !!msg?.text0 && !!msg.acts;
const revealed = () => g.over && !pending();

// Everyone gets the same numbered map on the same local date. Map 1 was 23 December 2026.
const FIRST = Date.UTC(2026, 11, 23) / 864e5;
const dayNo = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 - FIRST + 1; };
const today = () => CATEGORIES[(dayNo() - 1 + FIRST) % CATEGORIES.length];
const streak = () => {
  let d = dayNo(), n = 0;
  if (!(d in save.days)) d--;
  while (d in save.days) { n++; d--; }
  return n;
};

const DUELS = { bot: 'Against the computer', pair: 'Two players, one screen' };
const outRule = n => `${['', 'One', 'Two', 'Three', 'Four', 'Five'][n]} wrong answer${n > 1 ? 's' : ''} and you’re out.`;
const HEART = ['01100001100', '11110011110', '11111111111', '11111111111', '01111111110', '00111111100', '00011111000', '00001110000', '00000100000'];
const heart = on => `<svg class="${on ? '' : 'out'}" viewBox="0 0 11 9">${HEART.map((r, y) => [...r].map((c, x) => c === '1' ? `<path d="M${x} ${y}h1v1h-1z" fill="${on ? x > 1 && x < 4 && y === 1 ? '#fff' : '#ff5a4f' : '#3b557d'}"/>` : '').join('')).join('')}</svg>`;
const hearts = n => `<span class="hearts" role="img" aria-label="${plural(n, 'heart')} left">${Array.from({ length: Math.max(n, g.strikes) }, (_, i) => heart(i < n)).join('')}</span>`;
const theirs = r => r.found.length + (r.rare || 0);
const owner = id => id in g.by ? g.by[id] ? 'them' : 'you' : null;

/* ---------- home ---------- */
const home = () => {
  clearTimeout(timer);
  const t = today(), played = dayNo() in save.days, duel = save.mode !== 'solo', list = CATEGORIES.filter(c => duel || c !== t);
  app.innerHTML = `
  <header class="hero"><div class="in"><h1>Fog of Word</h1>
    <p class="rule">Name everything in the category to clear the fog. ${outRule(save.lives)}</p>
    <div class="daily frame"><div class="win"><canvas data-map="${t.id}" aria-hidden="true"></canvas></div>
      <div class="info"><p>Map ${dayNo()}${streak() ? `, ${streak()}-day streak` : ''}</p><h2>${esc(t.title)}</h2><p>${esc(t.blurb)}</p>
      <div class="row">${save.game ? `<button data-act="resume">Carry on${save.game.cat === t.id ? '' : ` with ${esc(E.load(save.game.cat).title)}`}</button>` : ''}
        ${save.game?.cat === t.id && save.game.mode === 'solo' ? '' : `<button class="${save.game ? 'quiet' : ''}" data-today>${played ? 'Explore again' : 'Start exploring'}</button>`}</div></div></div>
  </div></header>
  <section class="in more"><h2>More maps</h2>
    <div class="row modes" role="group" aria-label="Play a duel">${Object.entries(DUELS).map(([k, v]) =>
      `<button data-mode="${k}" aria-pressed="${save.mode === k}">${v}</button>`).join('')}</div>
    ${save.mode === 'pair' ? `<div class="row names">${[0, 1].map(i =>
      `<input id="name${i}" data-name="${i}" maxlength="12" aria-label="Player ${i + 1} name" placeholder="Player ${i + 1}" value="${esc(save.names[i])}">`).join('')}</div>` : ''}
  </section>
  <div class="in"><div class="maps">${list.map(c => {
    const size = E.load(c.id).items.length, extra = E.load(c.id).rares.length, best = save.found[c.id];
    return `<button class="pick" data-cat="${c.id}"><div class="win"><canvas data-map="${c.id}" aria-hidden="true"></canvas></div>
      <span>${esc(c.title)}<b>${best === undefined || duel ? `${size} to find${extra ? ` + ${extra} rare` : ''}` : extra ? `Best: ${best} found` : `Best ${best}/${size}`}</b></span></button>`;
  }).join('')}</div></div>
  <footer class="in foot"><h2>Testing: how many wrong answers?</h2>
    <div class="row strikes" role="group" aria-label="Wrong answers allowed">${Array.from({ length: E.MAX_STRIKES }, (_, i) =>
      `<button data-strikes="${i + 1}" aria-pressed="${save.lives === i + 1}">${i + 1}</button>`).join('')}</div>
    <p>Used from your next map, in every mode. Anyone you challenge plays with the same number.</p>
    <h2>Got a challenge code?</h2>
    <form id="codeform"><input id="code" autocomplete="off" aria-label="Challenge code" placeholder="Paste it here"><button>Take the challenge</button></form>
    <p id="codemsg" role="status"></p>
    ${save.disputes.length ? `<p>You’ve disputed ${plural(save.disputes.length, 'answer')}: ${save.disputes.map(d => esc(`${d.text} (${E.load(d.cat)?.title})`)).join(', ')}.</p>` : ''}
  </footer>`;
  live = null;
  app.querySelectorAll('[data-map]').forEach(el => {
    const cat = E.load(el.dataset.map), mine = save.maps[cat.id] || [], main = el.closest('.daily'), v = FogMap.view(el, cat, !main || calm);
    v.set({ owner: id => mine.includes(id) ? 'you' : null, open: false });
    if (main) live = { el, v };
    else {
      const box = el.parentNode.clientHeight, at = (v.world.centres[v.focus()].y / v.world.H) * el.clientHeight;
      el.style.top = `${Math.min(0, Math.max(box - el.clientHeight, box / 2 - at))}px`;
    }
  });
};

const start = (catId, mode, rival = null) => {
  const who = mode === 'pair' ? [0, 1].map(i => save.names[i] || `Player ${i + 1}`) : mode === 'bot' ? ['You', 'The rival'] : ['You'];
  g = E.create(catId, mode, who, rival, rival?.strikes || save.lives);
  // Only the first solo go at today's category is the daily; a friend's challenge counts too.
  if (mode === 'solo' && catId === today().id && !(dayNo() in save.days)) g.daily = dayNo();
  msg = { text: rival ? `${rival.name} found ${theirs(rival)}. Can you beat that? ${outRule(g.strikes)}`
    : mode === 'solo' ? 'The map is covered in fog. Name one to set off!' : `Take turns. ${outRule(g.strikes)}` };
  fresh = focus = rareNow = null;
  live = null;
  changed(); scrollTo(0, 0);
};

/* ---------- the map and its areas ---------- */
const mapHtml = '<div class="map frame"><canvas role="img" aria-label="Island map. The areas you’ve found are listed below."></canvas><div class="over"></div><div class="ban" aria-hidden="true"></div></div>';
const progress = (l, open) => { const n = l.ids.filter(i => i in g.by).length; return { n, left: l.ids.length - n, done: n === l.ids.length, known: n > 0 || open }; };
const pos = (w, x, y) => `left:${Math.min(Math.max(x / (w.W * FogMap.T) * 100, 17), 83)}%;top:${y / (w.H * FogMap.T) * 100}%`;

// Signs on the map: each area's name and progress, plus the name of the landmark in focus.
const signs = cat => {
  const w = FogMap.world(cat), open = !!revealed();
  const p = focus !== null && w.spot[focus];
  $('.over').innerHTML = cat.layers.map((l, i) => {
    const a = progress(l, open);
    return a.known ? `<button class="sign ${a.done ? 'done' : ''}" data-area="${i}" style="${pos(w, w.centres[i].x * FogMap.T, Math.max(w.top[i] * FogMap.T - 1, 6))}">${esc(l.name)} <b>${a.done ? '★' : ''}${a.n}/${l.ids.length}</b></button>` : '';
  }).join('') + (p ? `<span class="tip" style="${pos(w, p.x * FogMap.T + 4, p.y * FogMap.T + 10)}">${owner(focus) || open ? esc(cat.items[focus].name) : 'Not found yet'}</span>` : '');
};
const areas = cat => {
  const w = FogMap.world(cat), open = !!revealed(), all = cat.layers.map((l, i) => ({ l, i, ...progress(l, open) }));
  const now = fresh !== null ? cat.items[fresh].layer : -1, fog = all.filter(a => !a.known).length;
  // The area you just added to comes first, so you never have to hunt for it.
  const known = all.filter(a => a.known).sort((a, b) => (b.i === now) - (a.i === now));
  // Rare finds have no blanks: there's no telling how many are left.
  const extra = E.rares(g), rareCard = extra.length ? `<section class="area rare ${rareNow && !open ? 'now' : ''}" id="rare"><h3>Rare finds<span>✨ ${extra.length}</span></h3>
    <ul>${extra.map(n => `<li class="${g.rare[n] ? 'them' : 'you'} ${n === rareNow ? 'new' : ''}">${esc(n)}</li>`).join('')}</ul></section>` : '';
  $('.areas').innerHTML = (rareNow ? rareCard : '') + known.map(({ l, i, n, left, done }) => {
    const got = l.ids.filter(id => id in g.by), miss = l.ids.filter(id => !(id in g.by));
    return `<section class="area ${i === now && !open ? 'now' : ''}" id="area${i}" style="--g:${w.biomes[i].g[0]}">
      <h3>${esc(l.name)}<span>${done ? '★ All found' : `${n} of ${l.ids.length}`}</span></h3>
      <ul>${got.map(id => `<li class="${owner(id)} ${id === fresh ? 'new' : ''}">${esc(cat.items[id].name)}</li>`).join('')}${miss.map(id => open
        ? `<li class="${g.rival?.found.includes(id) ? 'rival' : 'left'}">${esc(cat.items[id].name)}</li>` : '<li class="left" aria-hidden="true">?</li>').join('')}
        ${left && !open ? `<li class="sr">${left} left to find</li>` : ''}</ul></section>`;
  }).join('') + (rareNow ? '' : rareCard) + (fog ? `<p class="hidden">${known.length ? `${plural(fog, 'more area')} hidden in the fog.` : `${plural(fog, 'area')} hidden in the fog. Your first find in each one clears it.`}</p>` : '');
};

/* ---------- playing ---------- */
let typing = 0;
const talk = () => {
  const text = msg?.text || '', el = $('.typed');
  clearInterval(typing);
  $('#said').textContent = text;
  $('.talk .row').innerHTML = (msg?.acts || (g.mode !== 'solo' && !botsTurn() ? [['pass', g.players[g.turn].lamps > 1 ? 'Pass' : 'Give up']] : [])).map(([a, t]) => `<button class="${a === 'yes' || a === 'finish' ? '' : 'quiet'}" data-act="${a}">${esc(t)}</button>`).join('');
  if (calm || el.dataset.text === text) { el.textContent = text; return; }
  el.dataset.text = text;
  let n = 0;
  el.textContent = '';
  typing = setInterval(() => { n += 2; el.textContent = text.slice(0, n); if (n >= text.length) clearInterval(typing); }, 24);
};
const botsTurn = () => g.mode === 'bot' && g.turn === 1 && !g.over;
const dig = () => {
  const cat = E.load(g.cat), solo = g.mode === 'solo';
  if (!$('.hud')) {
    app.innerHTML = `<header class="hud"><div class="in">
      <div class="bar"><div><h2>${esc(cat.title)}</h2><p class="scope">${esc(cat.blurb)}</p></div><button class="quiet" data-act="${solo ? 'stop' : 'home'}">${solo ? 'Give up' : 'Leave'}</button></div>
      <div class="stat"></div>
      <form class="ask" id="askform"><input id="guess" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="Your answer"><button>GO</button></form>
      <div class="talk"><span id="said" class="sr" role="status"></span><span class="typed" aria-hidden="true"></span><span class="row"></span></div>
    </div></header><div class="in world">${mapHtml}<div class="areas"></div></div>`;
    const el = $('canvas');
    live = { el, v: FogMap.view(el, cat) };
    const ids = Object.keys(g.by);
    if (ids.length) live.v.go(+ids.at(-1), false, true);
  }
  // Once you're under way, phones drop the description to leave room for the map above the keyboard.
  $('.hud').classList.toggle('going', E.score(g) > 0);
  $('.stat').innerHTML = solo ? `${hearts(g.players[0].lamps)}<span>${E.total(g)} of ${cat.items.length} found</span>${E.rares(g).length ? `<span class="plus">+${E.rares(g).length} rare</span>` : ''}${g.rival ? `<span>${esc(g.rival.name)}: ${theirs(g.rival)}</span>` : ''}`
    : g.players.map((p, i) => `<span class="who ${g.turn === i ? 'on' : ''}">${esc(p.name)} ${E.count(g, i)} ${hearts(p.lamps)}</span>`).join('');
  const input = $('#guess'), wait = botsTurn();
  input.readOnly = wait; $('.ask button').disabled = wait;
  input.placeholder = wait ? 'The rival is thinking…' : g.mode === 'pair' ? `${g.players[g.turn].name}, name one` : 'Name one';
  live.v.set({ owner, open: false });
  signs(cat); areas(cat); talk();
};

/* ---------- result ---------- */
const summary = cat => {
  const w = FogMap.world(cat);
  // An area you never found is just a cloud, so the grid doesn't give away its size.
  const lines = cat.layers.map((l, i) => l.ids.some(id => id in g.by) ? l.ids.map(id => id in g.by ? w.biomes[i].square : '⬜').join('') + (E.cleared(g, i) ? '⭐' : '') : '☁️');
  const link = (embedded || !/^https?:$/.test(location.protocol) ? HOSTED : location.origin + location.pathname) + '#';
  return `🗺️ Fog of Word${g.daily ? ` map ${g.daily}` : ''}: ${cat.title}\n${E.total(g)}/${cat.items.length}${E.rares(g).length ? ` + ${E.rares(g).length} rare ✨` : ''}${g.rival ? ` (${g.rival.name}: ${theirs(g.rival)})` : ''}\n\n${lines.join('\n')}\n\nExplore further than me: ${link}${E.encode(g, save.names[0])}`;
};
const headline = pct => pct === 100 ? 'The whole map!' : pct >= 75 ? 'Master explorer' : pct >= 50 ? 'Seasoned traveller' : pct >= 25 ? 'Off the beaten track' : 'Still foggy';
const result = () => {
  const cat = E.load(g.cat), n = E.score(g), extra = E.rares(g).length, r = g.rival, solo = g.mode === 'solo';
  let title, text;
  if (r) {
    title = n > theirs(r) ? `You out-explored ${r.name}` : n < theirs(r) ? `${r.name} went further` : 'Neck and neck';
    const mine = Object.keys(g.by).filter(i => !r.found.includes(+i)).length, missed = r.found.filter(i => !(i in g.by)).length;
    text = `You found ${n} and ${r.name} found ${theirs(r)}. ${extra || r.rare ? 'On the map, you' : 'You'} got ${mine} that ${r.name} missed, and ${r.name} got ${missed} that you missed.`;
  } else if (solo) {
    title = headline(E.pct(g));
    text = `You found ${E.total(g)} of ${cat.items.length}${extra ? `, plus ${plural(extra, 'rare find')}` : ''}.`;
  } else {
    const w = g.over.winner;
    title = w < 0 ? 'It’s a draw' : g.players[w].name === 'You' ? 'You win' : `${g.players[w].name} wins`;
    text = g.over.why === 'bedrock' ? `Between you, you found everything.${w < 0 ? '' : ' Most hearts left decided it.'}`
      : `${g.players[1 - w].name} ran out of hearts. Between you, you found ${E.total(g)} of ${cat.items.length}${extra ? `, plus ${plural(extra, 'rare find')}` : ''}.`;
  }
  if (g.daily) text += ` ${streak()}-day streak. New map tomorrow.`;
  const gaps = cat.layers.filter(l => { const k = l.ids.filter(i => i in g.by).length; return k && l.ids.length - k === 1; });
  if (solo && gaps.length) text += ` You were one short of finishing ${gaps.map(l => `“${l.name}”`).join(' and ')}.`;
  app.innerHTML = `<header class="end"><div class="in">
    <h1>${esc(title)}</h1><p class="big">${esc(text)}</p>
    ${solo ? `<pre id="share" tabindex="0" aria-label="Your result to share">${esc(summary(cat))}</pre>
      <div class="row">${canShare ? '<button data-act="share">Share</button>' : ''}<button class="${canShare ? 'quiet' : ''}" data-act="copy">Copy result</button>
        <input id="myname" data-name="0" maxlength="12" aria-label="Your name, shown to whoever opens the link" placeholder="Your name (optional)" value="${esc(save.names[0])}"></div>
      <p id="copied" role="status">No answers are given away. The link opens this map with your score to beat.</p>` : ''}
    <div class="row"><button class="${solo ? 'quiet' : ''}" data-act="again">${r ? 'Try again' : 'Explore again'}</button><button class="quiet" data-act="home">Choose another map</button></div>
  </div></header><div class="in world">${mapHtml}<div class="areas"></div></div>`;
  const el = $('canvas'), ids = Object.keys(g.by);
  live = { el, v: FogMap.view(el, cat) };
  if (ids.length) live.v.go(+ids.at(-1), false, true);
  live.v.set({ owner: id => owner(id) || (r?.found.includes(id) ? 'them' : null), open: true });
  signs(cat); areas(cat);
};

/* ---------- flow ---------- */
const render = () => g ? revealed() ? result() : dig() : home();
const changed = () => {
  clearTimeout(timer);
  save.game = g && !g.over ? g : null;
  if (g && revealed() && g.mode === 'solo') {
    const n = E.score(g);
    if (n >= (save.found[g.cat] ?? 0)) { save.found[g.cat] = n; save.maps[g.cat] = Object.keys(g.by).map(Number); }
    if (g.daily && !(g.daily in save.days)) save.days[g.daily] = n;
  }
  persist(); render();
  if (g && botsTurn()) timer = setTimeout(() => react(E.botTurn(g)), 1900);
};
const flash = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
// Bring a landmark into the part of the screen below the sticky header.
const show = id => {
  const el = $('.map'), head = $('.hud'), p = FogMap.world(E.load(g.cat)).spot[id];
  if (!el || !head) return;
  const y = el.getBoundingClientRect().top + p.y * FogMap.T * el.clientWidth / (FogMap.W * FogMap.T), top = head.offsetHeight, room = (visualViewport?.height || innerHeight) - top;
  if (y < top + 70 || y > top + room - 40) scrollBy({ top: y - top - room / 2, behavior: calm ? 'auto' : 'smooth' });
};
const react = r => {
  const cat = E.load(g.cat), it = cat.items[r.id]?.name, l = cat.layers[r.layer], area = l && `“${l.name}”`;
  const name = g.mode === 'solo' ? '' : g.players[r.player ?? g.turn].name, who = name && name !== 'You' ? name : 'You';
  if (r.type === 'hit') {
    fresh = focus = r.id; rareNow = null;
    const left = l.ids.filter(i => !(i in g.by)).length;
    msg = { text: r.done ? `${who} reached ${it}. ${area} is fully explored!` : r.first ? `${who} reached ${it} and discovered a new area: ${area}! ${left} more to find there.`
      : `${who} reached ${it}${r.fixed ? ' (we fixed the spelling)' : ''}. ${left} left in ${area}.` };
  }
  if (r.type === 'rare') {
    rareNow = r.rare; fresh = focus = null;
    msg = { text: `Ooh, a rare one! ${who} found ${r.rare}${r.fixed ? ' (we fixed the spelling)' : ''}. It’s off the map, but it counts.` };
  }
  if (r.type === 'miss') msg = { text: `A wild “${r.text}” appeared! That’s not on the map. ${g.over ? g.strikes === 1 ? 'Game over!' : `${who} lost the last heart.` : `${who} lost a heart.`}`, text0: r.text, player: r.player,
    acts: E.canAppeal(g, r.player) ? [['appeal', 'That should count'], ...(g.over ? [['finish', 'See the whole map']] : [])] : null };
  if (r.type === 'pass') msg = { text: `${who} passed and lost a heart.` };
  if (r.type === 'nope') msg = { text: `${r.why} No heart lost.` };
  if (r.type === 'dupe') { focus = r.id ?? null; msg = { text: r.rare ? `You already have ${r.rare}. No heart lost.` : `${it} is already on the map.` }; }
  if (r.type === 'maybe') msg = { text: `Did you mean “${it}”?`, id: r.id, acts: [['yes', 'Yes'], ['no', 'No']] };
  if (r.type === 'again') msg = { text: 'Already tried that one. No heart lost.' };
  if (r.type === 'hit' && live && $('.hud')) live.v.go(r.id, r.first, calm);
  changed();
  if (revealed()) { scrollTo(0, 0); return; }
  if (r.type === 'hit') {
    show(r.id);
    if (r.first || r.done) {
      const ban = $('.ban');
      ban.innerHTML = `<small>${r.done ? 'Fully explored' : 'New area discovered'}</small>${esc(l.name)}`;
      ban.style.top = `${Math.min(Math.max(FogMap.world(cat).spot[r.id].y / FogMap.world(cat).H * 100 - 24, 2), 74)}%`;
      flash(ban, 'go');
    }
  }
  if (r.type === 'rare') {
    const ban = $('.ban');
    ban.innerHTML = `<small>✨ Rare find ✨</small>${esc(r.rare)}`;
    ban.style.top = `${Math.max(0, ($('.hud').offsetHeight + 24 - $('.map').getBoundingClientRect().top) / $('.map').offsetHeight * 100)}%`;
    flash(ban, 'go');
  }
  if (r.type === 'miss') flash($('.map'), 'hurt');
};

const acts = {
  home() { g = null; msg = null; changed(); scrollTo(0, 0); },
  resume() { g = save.game; msg = { text: 'Welcome back, explorer.' }; fresh = focus = rareNow = null; app.innerHTML = ''; changed(); scrollTo(0, 0); },
  again() { start(g.cat, g.mode, g.rival); },
  stop() { msg = { text: 'Give up and see the whole map?', acts: [['stopnow', 'Yes, give up'], ['keep', 'Keep going']] }; render(); },
  stopnow() { E.stop(g); msg = null; changed(); scrollTo(0, 0); },
  finish() { msg = null; changed(); scrollTo(0, 0); },
  keep() { msg = { text: 'On we go.' }; render(); },
  yes() { const r = E.accept(g, msg.id); if (r.type === 'hit') react(r); },
  no() { msg = { text: 'OK, no heart lost. Try another.' }; render(); },
  pass() { react(E.pass(g)); },
  appeal() {
    const { text0, player } = msg;
    if (E.appeal(g, player, text0)) { save.disputes = [...save.disputes, { cat: g.cat, text: text0 }].slice(-60); msg = { text: `Fair enough. You get the heart back, and “${text0}” is noted for the list.` }; }
    changed();
  },
  share() {
    // Closing the share menu is not a failure; anything else falls back to copying.
    navigator.share({ text: $('#share').textContent }).catch(e => { if (e.name !== 'AbortError') acts.copy(); });
  },
  copy() {
    const t = $('#share'), done = ok => {
      $('#copied').textContent = ok ? 'Copied. Paste it to a friend.' : 'Your browser blocked copying. The result is selected, so copy it by hand.';
      if (!ok) getSelection().selectAllChildren(t);
    };
    navigator.clipboard ? navigator.clipboard.writeText(t.textContent).then(() => done(true), () => done(false)) : done(false);
  }
};
const challenge = text => {
  const r = E.decode(text);
  if (r.error) return r.error;
  app.innerHTML = '';
  start(r.cat, 'solo', r);
};
const focusGuess = () => $('#guess')?.focus({ preventScroll: true });

app.addEventListener('click', e => {
  if (e.target.matches('.map canvas')) {
    const b = e.target.getBoundingClientRect(), k = FogMap.W * FogMap.T / b.width, hit = live.v.at((e.clientX - b.left) * k, (e.clientY - b.top) * k);
    focus = hit.id;
    signs(E.load(g.cat));
    return;
  }
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.mode) { save.mode = save.mode === d.mode ? 'solo' : d.mode; persist(); home(); $(`[data-mode=${d.mode}]`).focus({ preventScroll: true }); }
  else if (d.strikes) { save.lives = +d.strikes; persist(); home(); $(`[data-strikes="${d.strikes}"]`).focus({ preventScroll: true }); }
  else if (d.area) $(`#area${d.area}`)?.scrollIntoView({ block: revealed() ? 'center' : 'start', behavior: calm ? 'auto' : 'smooth' });
  else if ('today' in d) { start(today().id, 'solo'); focusGuess(); }
  else if (d.cat) { start(d.cat, save.mode); focusGuess(); }
  else if (d.act) { acts[d.act](); if (['keep', 'yes', 'no', 'pass', 'appeal', 'again', 'resume'].includes(d.act)) focusGuess(); }
});
app.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'codeform') { const err = challenge($('#code').value); if (err) $('#codemsg').textContent = err; else focusGuess(); return; }
  if (botsTurn()) return;
  const text = $('#guess').value;
  $('#guess').value = '';
  // Pressing return on an empty box says yes to "Did you mean…?"
  if (!text.trim()) { if (msg?.id !== undefined) { acts.yes(); focusGuess(); } return; }
  const r = E.guess(g, text);
  if (r.type === 'empty') return;
  react(r);
  focusGuess();
});
app.addEventListener('input', e => {
  const i = e.target.dataset.name;
  if (i === undefined) return;
  save.names[i] = e.target.value; persist();
  if (e.target.id === 'myname') $('#share').textContent = summary(E.load(g.cat));
});

// One slow heartbeat drives whichever map is on screen, and rests when it isn't visible.
if (!calm) setInterval(() => {
  if (!live?.el.isConnected || document.hidden) return;
  const r = live.el.getBoundingClientRect();
  if (r.bottom > 0 && r.top < innerHeight) live.v.frame();
}, 70);

const fromHash = () => { const h = location.hash.slice(1); return h && !challenge(h); };
addEventListener('hashchange', fromHash);
if (save.game && !E.load(save.game.cat)) save.game = null;
const hot = globalThis.claude?.hot;
hot?.snapshot?.(() => ({ g }));
const boot = d => {
  if (d?.g && E.load(d.g.cat) && d.g.strikes && d.g.mode !== 'mole') { g = d.g; msg = { text: 'Welcome back, explorer.' }; changed(); }
  else if (!fromHash()) home();
};
hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
