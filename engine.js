// Rules only: no DOM, no storage, no clock. Game state is plain JSON, so it can be saved as is.
globalThis.Engine = (() => {
  const STRIKES = 1, MAX_STRIKES = 5, APPEALS = 2;
  const BOT_KNOWS = 0.65;
  const NUM = { en: { one: '1', two: '2', three: '3', four: '4', five: '5' }, es: { uno: '1', dos: '2', tres: '3', cuatro: '4', cinco: '5' } };
  const FILLER = { en: new Set('the a an of and in on to for with at by'.split(' ')), es: new Set('el la los las un una unos unas de del y e en con al para por'.split(' ')) };
  const ARTICLE = { en: /^(the|an?)$/, es: /^(el|la|los|las|una?)$/ };
  // Spanish plurals: "lápices" meets "lápiz", and "melones" meets "melón".
  const singular = (x, lang) => {
    const s = x.length > 3 && /[^s]s$/.test(x) ? x.slice(0, -1) : x;
    return lang === 'es' && s.length > 4 ? s.replace(/ce$/, 'z').replace(/([lnrdj])e$/, '$1') : s;
  };

  // "The Winter's Tale" and "winters tale" must meet in the middle, so punctuation, accents,
  // plurals, "3rd" and a trailing "1" all wash out here.
  const words = (s, lang = 'en') => {
    const w = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/&/g, lang === 'es' ? ' y ' : ' and ').replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ')
      .map(x => NUM[lang][x] || x.replace(/^(\d+)(st|nd|rd|th)$/, '$1')).map(x => singular(x, lang));
    if (w.length > 1 && w.at(-1) === '1') w.pop();
    return w;
  };
  const key = (s, lang = 'en') => { const w = words(s, lang); if (w.length > 1 && ARTICLE[lang].test(w[0])) w.shift(); return w.join(''); };
  const content = (s, lang = 'en') => { const w = words(s, lang), c = w.filter(x => !FILLER[lang].has(x)); return c.length ? c : w; };
  // How it sounds, and then only its consonants: "luka" is Luca, "orekiette" is probably orecchiette.
  // Spanish adds its own classics: b/v, silent h, ll/y, and soft c and g.
  const sound = (k, lang) => (lang !== 'es' ? k : k.replace(/ll/g, 'y').replace(/(^|[^c])h/g, '$1').replace(/v/g, 'b').replace(/c(?=[ei])/g, 's').replace(/g(?=[ei])/g, 'j').replace(/qu/g, 'k')).replace(/ph/g, 'f').replace(/ch|ck|[kq]/g, 'c').replace(/z/g, 's').replace(/y/g, 'i').replace(/(.)\1+/g, '$1');
  const bones = k => k[0] + k.slice(1).replace(/[aeiou]/g, '').replace(/(.)\1+/g, '$1');

  // Edit distance where swapping two neighbouring letters counts as one slip.
  const distance = (a, b) => {
    let prev = null, row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++)
        next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]),
          prev && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? prev[j - 2] + 1 : 99);
      prev = row; row = next;
    }
    return row[b.length];
  };

  const keyOf = key, contentOf = content, cache = {};
  const load = id => {
    if (cache[id]) return cache[id];
    const src = CATEGORIES.find(c => c.id === id);
    if (!src) return null;
    const items = [], lang = src.id.length > 2 && CATEGORIES.some(c => c.id + 'es' === src.id) ? 'es' : 'en', key = s => keyOf(s, lang), content = s => contentOf(s, lang);
    const layers = src.layers.map((l, n) => ({
      name: l.name,
      ids: l.items.map(raw => {
        const strict = raw[0] === '!', names = raw.replace(/^!/, '').split('|');
        items.push({ name: names[0], keys: names.map(key), words: names.map(content), strict, layer: n });
        return items.length - 1;
      })
    }));
    let h = 7;
    for (const ch of items.map(i => i.name).join()) h = (h * 31 + ch.charCodeAt(0)) % 46656;
    const nope = Object.fromEntries(Object.entries(src.nope || {}).map(([k, v]) => [key(k), v]));
    for (const f of (src.free || '').split('|')) if (f) nope[key(f)] ??= src.freeWhy;
    // Every spelling of a rare answer points at its main name.
    const rare = {}, rares = [];
    for (const r of (src.rare || '').split('|')) if (r) { const n = r.split('/'); rares.push(n[0]); for (const x of n) rare[key(x)] ??= n[0]; }
    const known = new Set([...items.flatMap(i => i.keys), ...Object.keys(nope), ...Object.keys(rare)]);
    // A borrowed answer whose name we already know, under any spelling, is not a new one.
    for (const r of (src.borrow ? CATEGORIES.find(c => c.id === src.borrow).rare.split('|') : [])) {
      const n = r.split('/');
      if (n.some(x => known.has(key(x)))) continue;
      rares.push(n[0]); for (const x of n) { rare[key(x)] ??= n[0]; known.add(key(x)); }
    }
    return cache[id] = { ...src, lang, items, layers, nope, rare, rares, sum: h.toString(36) };
  };

  const digits = s => s.replace(/\D/g, '');
  // Returns { id } to accept, { id, ask } to check with the player, { nope } for a free guess, or null for a strike.
  const match = (cat, text, taken) => {
    const lang = cat.lang, k = key(text, lang), mine = content(text, lang), loose = mine.join(''), heard = sound(k, lang);
    const exact = cat.items.findIndex(i => i.keys.includes(k));
    if (exact >= 0) return { id: exact, exact: true };
    if (cat.nope[k]) return { nope: cat.nope[k] };
    if (cat.rare[k]) return { rare: cat.rare[k] };

    const slips = t => { const n = Math.min(t.length, k.length); return n >= 9 ? 2 : n >= 5 ? 1 : 0; };
    // Part of the title, or the title plus extra words. "Dino" can stand for "dinosaur".
    const same = (x, y) => x === y || (x.length >= 4 && y.startsWith(x));
    const has = (big, small) => small.every(x => big.some(y => same(x, y)))
      && (small.join('').length * 2 >= big.join('').length || (big === mine && small.join('').length >= 4 && small.every((x, i) => x === big[i])));
    // Lower is better. Below 10 we're confident; from 10 up we ask.
    const score = (it, n) => {
      const t = it.keys[n], w = it.words[n], tl = w.join('');
      if (digits(t) !== digits(k)) return 99;
      if (tl === loose) return 0;
      if (!it.strict) {
        const d = distance(k, t), len = Math.min(t.length, k.length);
        if (d <= slips(t)) return d;
        if (sound(t, lang) === heard) return 3;
        if (d <= (len >= 12 ? 4 : len >= 9 ? 3 : len >= 7 ? 2 : 0)) return 10 + d;
        if (bones(sound(t, lang)).length >= 4 && bones(sound(t, lang)) === bones(heard)) return 15;
      }
      return has(w, mine) || has(mine, w) ? 16 : 99;
    };
    const ranked = cat.items.map((it, id) => ({ id, s: Math.min(...it.keys.map((_, n) => score(it, n))) }))
      .filter(x => x.s < 99).sort((a, b) => a.s - b.s || taken(a.id) - taken(b.id));
    const [best, next] = ranked;
    if (best?.s < 10) return { id: best.id, ask: cat.exact || (next?.s === best.s && !taken(next.id)) };
    const slip = !cat.exact && [...Object.keys(cat.rare), ...Object.keys(cat.nope)].filter(t => digits(t) === digits(k))
      .map(t => ({ t, d: t.length > 3 && sound(t, lang) === heard ? .5 : distance(k, t) })).filter(x => x.d <= Math.max(slips(x.t), .5)).sort((a, b) => a.d - b.d)[0]?.t;
    if (slip) return cat.rare[slip] ? { rare: cat.rare[slip], fixed: true } : { nope: cat.nope[slip] };
    if (best) return { id: best.id, ask: true };
    return cat.stems && new RegExp(`^(${cat.stems})`).test(k) ? { nope: 'Es una forma de un verbo. Prueba con el infinitivo.' } : null;
  };

  const create = (catId, mode, names = ['You'], rival = null, strikes = STRIKES) => ({
    cat: catId, mode, strikes, turn: 0, by: {}, tried: [], over: null, rival,
    players: names.map(name => ({ name, lamps: strikes, appeals: [] })),
    knows: mode === 'bot' ? load(catId).items.map((_, i) => i).filter(() => Math.random() < BOT_KNOWS) : null
  });

  const cleared = (g, n) => load(g.cat).layers[n].ids.every(i => i in g.by);
  const rares = g => Object.keys(g.rare || {});
  const count = (g, p) => [...Object.values(g.by), ...Object.values(g.rare || {})].filter(x => x === p).length;
  const total = g => Object.keys(g.by).length;
  const score = g => total(g) + rares(g).length;
  const pct = g => Math.floor(total(g) / load(g.cat).items.length * 100);

  const nextTurn = g => { if (g.mode !== 'solo' && !g.over) g.turn = 1 - g.turn; };
  const burn = g => {
    const p = g.players[g.turn];
    p.lamps--;
    if (p.lamps <= 0) g.over = g.mode === 'solo' ? { why: 'dark' } : { why: 'dark', winner: 1 - g.turn };
  };
  const take = (g, id) => {
    const cat = load(g.cat), n = cat.items[id].layer, first = !cat.layers[n].ids.some(i => i in g.by);
    g.by[id] = g.turn;
    const done = cleared(g, n);
    if (Object.keys(g.by).length === cat.items.length) {
      g.over = { why: 'bedrock' };
      if (g.mode !== 'solo') {
        const [a, b] = g.players.map((q, i) => q.lamps * 1000 + count(g, i));
        g.over.winner = a === b ? -1 : a > b ? 0 : 1;
      }
    }
    const out = { type: 'hit', id, layer: n, first, done, player: g.turn };
    nextTurn(g);
    return out;
  };

  const guess = (g, text) => {
    const cat = load(g.cat), k = key(text, cat.lang);
    if (!k || g.over) return { type: 'empty' };
    const m = match(cat, text, id => id in g.by);
    // Repeating an answer is free, except between two people, where it's half the fun.
    const again = out => {
      if (g.mode !== 'pair') return { type: 'dupe', ...out };
      const player = g.turn;
      burn(g);
      if (g.over) g.over.repeat = out.rare || cat.items[out.id].name;
      nextTurn(g);
      return { type: 'dupe', ...out, lost: true, player };
    };
    if (m?.nope) return { type: 'nope', why: m.nope };
    if (m?.rare) {
      g.rare ||= {};
      if (m.rare in g.rare) return again({ rare: m.rare });
      g.rare[m.rare] = g.turn;
      const player = g.turn;
      nextTurn(g);
      return { type: 'rare', rare: m.rare, fixed: m.fixed, player };
    }
    if (m && m.id in g.by) return again({ id: m.id });
    if (m?.ask) return { type: 'maybe', id: m.id };
    if (m) return { ...take(g, m.id), fixed: !m.exact };
    if (g.tried.includes(k)) return { type: 'again' };
    g.tried.push(k);
    const player = g.turn;
    burn(g); nextTurn(g);
    return { type: 'miss', text: text.trim(), player };
  };

  const accept = (g, id) => g.over || id in g.by ? { type: 'empty' } : take(g, id);

  // Disputed answers give the lantern back but no point: the list needs fixing, not the score.
  const canAppeal = (g, p) => g.players[p].appeals.length < APPEALS;
  const appeal = (g, p, text) => {
    if (!canAppeal(g, p)) return false;
    g.players[p].appeals.push(text);
    g.players[p].lamps++;
    if (g.over?.why === 'dark') { g.over = null; if (g.mode !== 'solo') g.turn = 1 - p; }
    return true;
  };

  const pass = g => { const player = g.turn; burn(g); nextTurn(g); return { type: 'pass', player }; };
  const stop = g => { g.over = { why: 'stopped' }; };
  const botTurn = g => {
    const left = g.knows.filter(i => !(i in g.by));
    return left.length ? take(g, left[Math.floor(Math.random() * left.length)]) : pass(g);
  };

  // A finished dig travels as letters, digits and hyphens, so it survives being a URL #hash.
  const encode = (g, name) => {
    let bits = 0n;
    for (const i of Object.keys(g.by)) bits |= 1n << BigInt(i);
    return [g.cat, load(g.cat).sum, bits.toString(16), name.replace(/[^a-z0-9]/gi, '').slice(0, 12) || 'Rival', g.strikes || 4, ...(rares(g).length ? [rares(g).length] : [])].join('-');
  };
  const decode = code => {
    const m = /([a-z]+)-([a-z0-9]+)-([0-9a-f]{1,32})-([a-z0-9]{1,12})(?:-([1-5])(?:-(\d{1,3}))?)?(?![a-z0-9-])/i.exec(String(code || '').split('#').pop());
    const cat = m && load(m[1].toLowerCase());
    if (!cat) return { error: 'That doesn’t look like a challenge code.' };
    if (cat.sum !== m[2].toLowerCase()) return { error: 'That code is from a different version of this list.' };
    const bits = BigInt('0x' + m[3]), found = cat.items.map((_, i) => i).filter(i => bits >> BigInt(i) & 1n);
    return { cat: cat.id, name: m[4], strikes: +m[5] || null, found, rare: +m[6] || 0 };
  };

  return { STRIKES, MAX_STRIKES, key, load, create, guess, accept, appeal, canAppeal, pass, stop, botTurn, total, score, rares, pct, count, cleared, encode, decode };
})();
