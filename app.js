{
const E = Engine, app = document.getElementById('app');
const $ = s => app.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// The page's own language decides everything: / is English, /es/ is Spanish. Strings live in i18n.js, keyed by the English.
const LANG = document.documentElement.lang === 'es' ? 'es' : 'en', SUF = LANG === 'es' ? 'es' : '';
const t = (s, v = {}) => ((LANG === 'es' && I18N.es[s]) || s).replace(/\{(\w+)\}/g, (_, k) => v[k]);
const plural = (n, w) => `${n} ${LANG === 'es' ? I18N.plurals[w][n === 1 ? 0 : 1] : w + (n === 1 ? '' : 's')}`;
const rareCount = n => LANG === 'es' ? plural(n, 'rare') : `${n} rare`;
const NAME = t('Fog of Word');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const embedded = (() => { try { return window.self !== window.top; } catch { return true; } })();
// claude.ai's frame blocks the native share menu, so only offer it where it can open.
const canShare = !embedded && !!navigator.share;
// Where challenge links point when the page is embedded or opened from a file.
const HOSTED = 'https://patrickbuehler.github.io/fog-of-word/' + (SUF && 'es/');

// Storage may be missing in a private window or a sandboxed frame; the game still works without it.
// `found` holds best scores and `maps` the answers behind them, for the little maps on the home page.
const KEY = 'fogofword.v1', OLD = 'bedrock.v1';
const save = { found: {}, maps: {}, days: {}, dayses: {}, disputes: [], names: ['', ''], mode: 'solo', game: null, gamees: null, lives: E.STRIKES };
try {
  const old = JSON.parse(localStorage.getItem(OLD));
  Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || (old && { days: old.days || {}, found: old.found || {}, names: old.names || save.names, disputes: old.disputes || [] }));
  delete save.strikes; // The old default of three was saved for everyone, so it can't be told apart from a choice.
} catch {}
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };

// Each language has its own daily, streak and game in progress.
const DAYS = 'days' + SUF, GAME = 'game' + SUF;
let g = null, msg = null, fresh = null, rareNow = null, focus = null, timer = 0, live = null;

// A losing miss can still be disputed, so the map stays hidden until that is settled.
const pending = () => g.over?.why === 'dark' && !!msg?.text0 && !!msg.acts;
const revealed = () => g.over && !pending();

// Everyone gets the same numbered map on the same local date, with the same theme in both languages. Map 1 was 23 December 2026.
const ROTA = ['pixar', 'stationery', 'dogs', 'shakespeare', 'cheese', 'orchestra', 'animals', 'sun', 'fruitveg', 'capitals', 'pasta', 'elements'];
const FIRST = Date.UTC(2026, 11, 23) / 864e5;
const dayNo = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 - FIRST + 1; };
const maps = ROTA.map(id => E.load(id + SUF));
const today = () => maps[((dayNo() - 1) % maps.length + maps.length) % maps.length];
const streak = () => {
  let d = dayNo(), n = 0;
  if (!(d in save[DAYS])) d--;
  while (d in save[DAYS]) { n++; d--; }
  return n;
};

const DUELS = { bot: t('Against the computer'), pair: t('Two players, one screen') };
const outRule = n => n === 1 ? t('One wrong answer and you’re out.') : t('{n} wrong answers and you’re out.', { n: t(['Two', 'Three', 'Four', 'Five'][n - 2]) });
const HEART = ['01100001100', '11110011110', '11111111111', '11111111111', '01111111110', '00111111100', '00011111000', '00001110000', '00000100000'];
const heart = on => `<svg class="${on ? '' : 'out'}" viewBox="0 0 11 9">${HEART.map((r, y) => [...r].map((c, x) => c === '1' ? `<path d="M${x} ${y}h1v1h-1z" fill="${on ? x > 1 && x < 4 && y === 1 ? '#fff' : '#ff5a4f' : '#3b557d'}"/>` : '').join('')).join('')}</svg>`;
const hearts = n => `<span class="hearts" role="img" aria-label="${plural(n, 'heart')}">${Array.from({ length: Math.max(n, g.strikes) }, (_, i) => heart(i < n)).join('')}</span>`;
const theirs = r => r.found.length + (r.rare || 0);
const quote = s => LANG === 'es' ? `«${s}»` : `“${s}”`;
const owner = id => id in g.by ? g.by[id] ? 'them' : 'you' : null;

/* ---------- home ---------- */
const home = () => {
  clearTimeout(timer);
  const day = today(), played = dayNo() in save[DAYS], duel = save.mode !== 'solo', list = maps.filter(c => duel || c !== day);
  app.innerHTML = `
  <header class="hero"><div class="in"><nav class="lang">${LANG === 'es' ? '<a href="../" hreflang="en" lang="en">English</a>' : '<a href="es/" hreflang="es" lang="es">Español</a>'}</nav><h1>${NAME}</h1>
    <p class="rule">${t('Name everything in the category to clear the fog.')} ${outRule(save.lives)}</p>
    <div class="daily frame"><div class="win"><canvas data-map="${day.id}" aria-hidden="true"></canvas></div>
      <div class="info"><p>${t('Map {n}', { n: dayNo() })}${streak() ? `, ${t('{n}-day streak', { n: streak() })}` : ''}</p><h2>${esc(day.title)}</h2><p>${esc(day.blurb)}</p>
      <div class="row">${save[GAME] ? `<button data-act="resume">${save[GAME].cat === day.id ? t('Carry on') : t('Carry on with {title}', { title: esc(E.load(save[GAME].cat).title) })}</button>` : ''}
        ${save[GAME]?.cat === day.id && save[GAME].mode === 'solo' ? '' : `<button class="${save[GAME] ? 'quiet' : ''}" data-today>${played ? t('Explore again') : t('Start exploring')}</button>`}</div></div></div>
  </div></header>
  <section class="in more"><h2>${t('More maps')}</h2>
    <div class="row modes" role="group" aria-label="${t('Play a duel')}">${Object.entries(DUELS).map(([k, v]) =>
      `<button data-mode="${k}" aria-pressed="${save.mode === k}">${v}</button>`).join('')}</div>
    ${save.mode === 'pair' ? `<div class="row names">${[0, 1].map(i =>
      `<input id="name${i}" data-name="${i}" maxlength="12" aria-label="${t('Player {n}', { n: i + 1 })}" placeholder="${t('Player {n}', { n: i + 1 })}" value="${esc(save.names[i])}">`).join('')}</div>` : ''}
  </section>
  <div class="in"><div class="maps">${list.map(c => {
    const size = E.load(c.id).items.length, extra = E.load(c.id).rares.length, best = save.found[c.id];
    return `<button class="pick" data-cat="${c.id}"><div class="win"><canvas data-map="${c.id}" aria-hidden="true"></canvas></div>
      <span>${esc(c.title)}<b>${best === undefined || duel ? t('{n} to find', { n: size }) + (extra ? ` + ${rareCount(extra)}` : '') : extra ? t('Best: {n} found', { n: best }) : t('Best {n}/{size}', { n: best, size })}</b></span></button>`;
  }).join('')}</div></div>
  <footer class="in foot"><h2>${t('Testing: how many wrong answers?')}</h2>
    <div class="row strikes" role="group" aria-label="${t('Wrong answers allowed')}">${Array.from({ length: E.MAX_STRIKES }, (_, i) =>
      `<button data-strikes="${i + 1}" aria-pressed="${save.lives === i + 1}">${i + 1}</button>`).join('')}</div>
    <p>${t('Used from your next map, in every mode. Anyone you challenge plays with the same number.')}</p>
    <h2>${t('Got a challenge code?')}</h2>
    <form id="codeform"><input id="code" autocomplete="off" aria-label="${t('Challenge code')}" placeholder="${t('Paste it here')}"><button>${t('Take the challenge')}</button></form>
    <p id="codemsg" role="status"></p>
    ${save.disputes.length ? `<p>${t('You’ve disputed {n}:', { n: plural(save.disputes.length, 'answer') })} ${save.disputes.map(d => esc(`${d.text} (${E.load(d.cat)?.title})`)).join(', ')}.</p>` : ''}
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
  const who = mode === 'pair' ? [0, 1].map(i => save.names[i] || t('Player {n}', { n: i + 1 })) : mode === 'bot' ? [t('You'), t('The rival')] : [t('You')];
  g = E.create(catId, mode, who, rival, rival?.strikes || save.lives);
  // Only the first solo go at today's category is the daily; a friend's challenge counts too.
  if (mode === 'solo' && catId === today().id && !(dayNo() in save[DAYS])) g.daily = dayNo();
  msg = { text: rival ? `${t('{name} found {n}. Can you beat that?', { name: rival.name, n: theirs(rival) })} ${outRule(g.strikes)}`
    : mode === 'solo' ? t('The map is covered in fog. Name one to set off!') : `${t('Take turns.')} ${outRule(g.strikes)}${mode === 'pair' ? ` ${t('Repeats count too!')}` : ''}` };
  fresh = focus = rareNow = null;
  live = null;
  changed(); scrollTo(0, 0);
};

/* ---------- the map and its areas ---------- */
const mapHtml = `<div class="map frame"><canvas role="img" aria-label="${t('Island map. The areas you’ve found are listed below.')}"></canvas><div class="over"></div><div class="ban" aria-hidden="true"></div></div>`;
const progress = (l, open) => { const n = l.ids.filter(i => i in g.by).length; return { n, left: l.ids.length - n, done: n === l.ids.length, known: n > 0 || open }; };
const pos = (w, x, y) => `left:${Math.min(Math.max(x / (w.W * FogMap.T) * 100, 17), 83)}%;top:${y / (w.H * FogMap.T) * 100}%`;

// Signs on the map: each area's name and progress, plus the name of the landmark in focus.
const signs = cat => {
  const w = FogMap.world(cat), open = !!revealed();
  const p = focus !== null && w.spot[focus];
  $('.over').innerHTML = cat.layers.map((l, i) => {
    const a = progress(l, open);
    return a.known ? `<button class="sign ${a.done ? 'done' : ''}" data-area="${i}" style="${pos(w, w.centres[i].x * FogMap.T, Math.max(w.top[i] * FogMap.T - 1, 6))}">${esc(l.name)} <b>${a.done ? '★' : ''}${a.n}/${l.ids.length}</b></button>` : '';
  }).join('') + (p ? `<span class="tip" style="${pos(w, p.x * FogMap.T + 4, p.y * FogMap.T + 10)}">${owner(focus) || open ? esc(cat.items[focus].name) : t('Not found yet')}</span>` : '');
};
const areas = cat => {
  const w = FogMap.world(cat), open = !!revealed(), all = cat.layers.map((l, i) => ({ l, i, ...progress(l, open) }));
  const now = fresh !== null ? cat.items[fresh].layer : -1, fog = all.filter(a => !a.known).length;
  // The area you just added to comes first, so you never have to hunt for it.
  const known = all.filter(a => a.known).sort((a, b) => (b.i === now) - (a.i === now));
  // Rare finds have no blanks: there's no telling how many are left.
  const extra = E.rares(g), rareCard = extra.length ? `<section class="area rare ${rareNow && !open ? 'now' : ''}" id="rare"><h3>${t('Rare finds')}<span>✨ ${extra.length}</span></h3>
    <ul>${extra.map(n => `<li class="${g.rare[n] ? 'them' : 'you'} ${n === rareNow ? 'new' : ''}">${esc(n)}</li>`).join('')}</ul></section>` : '';
  $('.areas').innerHTML = (rareNow ? rareCard : '') + known.map(({ l, i, n, left, done }) => {
    const got = l.ids.filter(id => id in g.by), miss = l.ids.filter(id => !(id in g.by));
    return `<section class="area ${i === now && !open ? 'now' : ''}" id="area${i}" style="--g:${w.biomes[i].g[0]}">
      <h3>${esc(l.name)}<span>${done ? `★ ${t('All found')}` : t('{n} of {size}', { n, size: l.ids.length })}</span></h3>
      <ul>${got.map(id => `<li class="${owner(id)} ${id === fresh ? 'new' : ''}">${esc(cat.items[id].name)}</li>`).join('')}${miss.map(id => open
        ? `<li class="${g.rival?.found.includes(id) ? 'rival' : 'left'}">${esc(cat.items[id].name)}</li>` : '<li class="left" aria-hidden="true">?</li>').join('')}
        ${left && !open ? `<li class="sr">${t('{n} left to find', { n: left })}</li>` : ''}</ul></section>`;
  }).join('') + (rareNow ? '' : rareCard) + (fog ? `<p class="hidden">${known.length ? t('{n} hidden in the fog.', { n: plural(fog, 'more area') }) : `${t('{n} hidden in the fog.', { n: plural(fog, 'area') })} ${t('Your first find in each one clears it.')}`}</p>` : '');
};

/* ---------- playing ---------- */
let typing = 0;
const talk = () => {
  const text = msg?.text || '', el = $('.typed');
  clearInterval(typing);
  $('#said').textContent = text;
  $('.talk .row').innerHTML = (msg?.acts || (g.mode !== 'solo' && !botsTurn() ? [['pass', g.players[g.turn].lamps > 1 ? t('Pass') : t('Give up')]] : [])).map(([a, label]) => `<button class="${a === 'yes' || a === 'finish' ? '' : 'quiet'}" data-act="${a}">${esc(label)}</button>`).join('');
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
      <div class="bar"><div><h2>${esc(cat.title)}</h2><p class="scope">${esc(cat.blurb)}</p></div><button class="quiet" data-act="${solo ? 'stop' : 'home'}">${solo ? t('Give up') : t('Leave')}</button></div>
      <div class="stat"></div>
      <form class="ask" id="askform"><input id="guess" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-label="${t('Your answer')}"><button>${t('GO')}</button></form>
      <div class="talk"><span id="said" class="sr" role="status"></span><span class="typed" aria-hidden="true"></span><span class="row"></span></div>
    </div></header><div class="in world">${mapHtml}<div class="areas"></div></div>`;
    const el = $('canvas');
    live = { el, v: FogMap.view(el, cat) };
    const ids = Object.keys(g.by);
    if (ids.length) live.v.go(+ids.at(-1), false, true);
  }
  // Once you're under way, phones drop the description to leave room for the map above the keyboard.
  $('.hud').classList.toggle('going', E.score(g) > 0);
  $('.stat').innerHTML = solo ? `${hearts(g.players[0].lamps)}<span>${t('{n} of {size} found', { n: E.total(g), size: cat.items.length })}</span>${E.rares(g).length ? `<span class="plus">+${rareCount(E.rares(g).length)}</span>` : ''}${g.rival ? `<span>${esc(g.rival.name)}: ${theirs(g.rival)}</span>` : ''}`
    : g.players.map((p, i) => `<span class="who ${g.turn === i ? 'on' : ''}">${esc(p.name)} ${E.count(g, i)} ${hearts(p.lamps)}</span>`).join('');
  const input = $('#guess'), wait = botsTurn();
  input.readOnly = wait; $('.ask button').disabled = wait;
  input.placeholder = wait ? t('The rival is thinking…') : g.mode === 'pair' ? t('{name}, name one', { name: g.players[g.turn].name }) : t('Name one');
  live.v.set({ owner, open: false });
  signs(cat); areas(cat); talk();
};

/* ---------- result ---------- */
const summary = cat => {
  const w = FogMap.world(cat);
  // An area you never found is just a cloud, so the grid doesn't give away its size.
  const lines = cat.layers.map((l, i) => l.ids.some(id => id in g.by) ? l.ids.map(id => id in g.by ? w.biomes[i].square : '⬜').join('') + (E.cleared(g, i) ? '⭐' : '') : '☁️');
  const link = (embedded || !/^https?:$/.test(location.protocol) ? HOSTED : location.origin + location.pathname) + '#';
  return `🗺️ ${NAME}${g.daily ? ` ${t('map {n}', { n: g.daily })}` : ''}: ${cat.title}\n${E.total(g)}/${cat.items.length}${E.rares(g).length ? ` + ${rareCount(E.rares(g).length)} ✨` : ''}${g.rival ? ` (${g.rival.name}: ${theirs(g.rival)})` : ''}\n\n${lines.join('\n')}\n\n${t('Explore further than me:')} ${link}${E.encode(g, save.names[0])}`;
};
const headline = pct => pct === 100 ? t('The whole map!') : pct >= 75 ? t('Master explorer') : pct >= 50 ? t('Seasoned traveller') : pct >= 25 ? t('Off the beaten track') : t('Still foggy');
const result = () => {
  const cat = E.load(g.cat), n = E.score(g), extra = E.rares(g).length, r = g.rival, solo = g.mode === 'solo';
  const got = { n: E.total(g), size: cat.items.length }, plus = extra ? t(', plus {n}.', { n: plural(extra, 'rare find') }) : '.';
  let title, text;
  if (r) {
    title = n > theirs(r) ? t('You out-explored {name}', { name: r.name }) : n < theirs(r) ? t('{name} went further', { name: r.name }) : t('Neck and neck');
    const mine = Object.keys(g.by).filter(i => !r.found.includes(+i)).length, missed = r.found.filter(i => !(i in g.by)).length;
    text = t('You found {n} and {name} found {theirs}. On the map, you got {mine} that {name} missed, and {name} got {missed} that you missed.', { n, name: r.name, theirs: theirs(r), mine, missed });
  } else if (solo) {
    title = headline(E.pct(g));
    text = t('You found {n} of {size}', got) + plus;
  } else {
    const w = g.over.winner;
    title = w < 0 ? t('It’s a draw') : g.mode === 'bot' && !w ? t('You win') : t('{name} wins', { name: g.players[w].name });
    if (g.over.why === 'bedrock') text = t('Between you, you found everything.') + (w < 0 ? '' : ` ${t('Most hearts left decided it.')}`);
    else {
      const out = { name: g.players[1 - w].name, answer: g.over.repeat };
      text = `${g.over.repeat ? t('{name} said “{answer}”, which was already taken!', out) : g.mode === 'bot' && w ? t('You ran out of hearts.') : t('{name} ran out of hearts.', out)} ${t('Between you, you found {n} of {size}', got)}${plus}`;
    }
  }
  if (g.daily) text += ` ${t('{n}-day streak', { n: streak() })}. ${t('New map tomorrow.')}`;
  const gaps = cat.layers.filter(l => { const k = l.ids.filter(i => i in g.by).length; return k && l.ids.length - k === 1; });
  if (solo && gaps.length) text += ` ${t('You were one short of finishing {areas}.', { areas: gaps.map(l => quote(l.name)).join(t(' and ')) })}`;
  app.innerHTML = `<header class="end"><div class="in">
    <h1>${esc(title)}</h1><p class="big">${esc(text)}</p>
    ${solo ? `<pre id="share" tabindex="0" aria-label="${t('Your result to share')}">${esc(summary(cat))}</pre>
      <div class="row">${canShare ? `<button data-act="share">${t('Share')}</button>` : ''}<button class="${canShare ? 'quiet' : ''}" data-act="copy">${t('Copy result')}</button>
        <input id="myname" data-name="0" maxlength="12" aria-label="${t('Your name, shown to whoever opens the link')}" placeholder="${t('Your name (optional)')}" value="${esc(save.names[0])}"></div>
      <p id="copied" role="status">${t('No answers are given away. The link opens this map with your score to beat.')}</p>` : ''}
    <div class="row"><button class="${solo ? 'quiet' : ''}" data-act="again">${r ? t('Try again') : t('Explore again')}</button><button class="quiet" data-act="home">${t('Choose another map')}</button></div>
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
  save[GAME] = g && !g.over ? g : null;
  if (g && revealed() && g.mode === 'solo') {
    const n = E.score(g);
    if (n >= (save.found[g.cat] ?? 0)) { save.found[g.cat] = n; save.maps[g.cat] = Object.keys(g.by).map(Number); }
    if (g.daily && !(g.daily in save[DAYS])) save[DAYS][g.daily] = n;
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
  const cat = E.load(g.cat), it = cat.items[r.id]?.name, l = cat.layers[r.layer], area = l && quote(l.name);
  const p = r.player ?? g.turn, me = g.mode === 'solo' || (g.mode === 'bot' && !p), who = g.players[p].name, fixed = r.fixed ? ` ${t('(we fixed the spelling)')}` : '';
  const lost = me ? t('You lost a heart.') : t('{who} lost a heart.', { who });
  if (r.type === 'hit') {
    fresh = focus = r.id; rareNow = null;
    const left = l.ids.filter(i => !(i in g.by)).length;
    msg = { text: `${me ? t('You reached {it}', { it }) : t('{who} reached {it}', { who, it })}${fixed}. ${r.done ? t('{area} is fully explored!', { area })
      : r.first ? t('New area: {area}! {n} more to find there.', { area, n: left }) : t('{n} left in {area}.', { n: left, area })}` };
  }
  if (r.type === 'rare') {
    rareNow = r.rare; fresh = focus = null;
    msg = { text: `${t('Ooh, a rare one!')} ${me ? t('You found {it}', { it: r.rare }) : t('{who} found {it}', { who, it: r.rare })}${fixed}. ${t('It’s off the map, but it counts.')}` };
  }
  if (r.type === 'miss') msg = { text: `${t('A wild “{it}” appeared! That’s not on the map.', { it: r.text })} ${g.over ? t('Game over!') : lost}`, text0: r.text, player: r.player,
    acts: E.canAppeal(g, r.player) ? [['appeal', t('That should count')], ...(g.over ? [['finish', t('See the whole map')]] : [])] : null };
  if (r.type === 'pass') msg = { text: lost };
  if (r.type === 'nope') msg = { text: `${r.why} ${t('No heart lost.')}` };
  if (r.type === 'dupe') { focus = r.id ?? null; msg = { text: `${t('{it} has already been found.', { it: it || r.rare })} ${r.lost ? lost : t('No heart lost.')}` }; }
  if (r.type === 'maybe') msg = { text: t('Did you mean “{it}”?', { it }), id: r.id, acts: [['yes', t('Yes')], ['no', t('No')]] };
  if (r.type === 'again') msg = { text: `${t('Already tried that one.')} ${t('No heart lost.')}` };
  if (r.type === 'hit' && live && $('.hud')) live.v.go(r.id, r.first, calm);
  changed();
  if (revealed()) { scrollTo(0, 0); return; }
  if (r.type === 'hit') {
    show(r.id);
    if (r.first || r.done) {
      const ban = $('.ban');
      ban.innerHTML = `<small>${r.done ? t('Fully explored') : t('New area discovered')}</small>${esc(l.name)}`;
      ban.style.top = `${Math.min(Math.max(FogMap.world(cat).spot[r.id].y / FogMap.world(cat).H * 100 - 24, 2), 74)}%`;
      flash(ban, 'go');
    }
  }
  if (r.type === 'rare') {
    const ban = $('.ban');
    ban.innerHTML = `<small>✨ ${t('Rare find')} ✨</small>${esc(r.rare)}`;
    ban.style.top = `${Math.max(0, ($('.hud').offsetHeight + 24 - $('.map').getBoundingClientRect().top) / $('.map').offsetHeight * 100)}%`;
    flash(ban, 'go');
  }
  if (r.type === 'miss') flash($('.map'), 'hurt');
};

const acts = {
  home() { g = null; msg = null; changed(); scrollTo(0, 0); },
  resume() { g = save[GAME]; msg = { text: t('Welcome back, explorer.') }; fresh = focus = rareNow = null; app.innerHTML = ''; changed(); scrollTo(0, 0); },
  again() { start(g.cat, g.mode, g.rival); },
  stop() { msg = { text: t('Give up and see the whole map?'), acts: [['stopnow', t('Yes, give up')], ['keep', t('Keep going')]] }; render(); },
  stopnow() { E.stop(g); msg = null; changed(); scrollTo(0, 0); },
  finish() { msg = null; changed(); scrollTo(0, 0); },
  keep() { msg = { text: t('On we go.') }; render(); },
  yes() { const r = E.accept(g, msg.id); if (r.type === 'hit') react(r); },
  no() { msg = { text: t('OK, no heart lost. Try another.') }; render(); },
  pass() { react(E.pass(g)); },
  appeal() {
    const { text0, player } = msg;
    if (E.appeal(g, player, text0)) { save.disputes = [...save.disputes, { cat: g.cat, text: text0 }].slice(-60); msg = { text: t('Fair enough. You get the heart back, and “{it}” is noted for the list.', { it: text0 }) }; }
    changed();
  },
  share() {
    // Closing the share menu is not a failure; anything else falls back to copying.
    navigator.share({ text: $('#share').textContent }).catch(e => { if (e.name !== 'AbortError') acts.copy(); });
  },
  copy() {
    const el = $('#share'), done = ok => {
      $('#copied').textContent = ok ? t('Copied. Paste it to a friend.') : t('Your browser blocked copying. The result is selected, so copy it by hand.');
      if (!ok) getSelection().selectAllChildren(el);
    };
    navigator.clipboard ? navigator.clipboard.writeText(el.textContent).then(() => done(true), () => done(false)) : done(false);
  }
};
const challenge = text => {
  const r = E.decode(text);
  if (r.error) return t(r.error);
  // A challenge knows its language, so a Spanish one opened on the English page moves across.
  if (E.load(r.cat).lang !== LANG && !embedded) { location.href = `${LANG === 'es' ? '../' : 'es/'}#${text.split('#').pop().trim()}`; return; }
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
if (save[GAME] && E.load(save[GAME].cat)?.lang !== LANG) save[GAME] = null;
const hot = globalThis.claude?.hot;
hot?.snapshot?.(() => ({ g }));
const boot = d => {
  if (d?.g && E.load(d.g.cat) && d.g.strikes && d.g.mode !== 'mole') { g = d.g; msg = { text: t('Welcome back, explorer.') }; changed(); }
  else if (!fromHash()) home();
};
hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
