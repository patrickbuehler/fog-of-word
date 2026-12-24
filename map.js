// Turns a category into a pixel-art island map: one area per layer, one landmark per answer.
// The layout is pure and seeded by the category id, so everyone explores the same map.
globalThis.FogMap = (() => {
  const T = 8, W = 22, PER_SPOT = 12;
  const noise = (x, y, k = 0) => {
    let h = Math.imul(x * 374761 + y * 668265 + k * 9176 + 11, 1274126177);
    h ^= h >>> 15; h = Math.imul(h, 2246822519);
    return ((h ^ h >>> 13) >>> 0) / 4294967296;
  };

  // ground, shade, light, cliff, tree colours, sprite, and the square used when sharing
  const BIOMES = [
    { g: ['#7ed957', '#5fbf45', '#a8ee7a', '#3b8f3a'], sprite: 'tree', tint: { l: '#c7f58e', G: '#5cbf4a', g: '#2f7d38' }, square: '🟩' },
    { g: ['#f5cf6b', '#e3b14b', '#ffe59a', '#b87f32'], sprite: 'cactus', square: '🟨' },
    { g: ['#e98a5b', '#cf6d47', '#ffad7d', '#94452f'], sprite: 'mesa', square: '🟥' },
    { g: ['#eef6ff', '#c9dcf5', '#ffffff', '#8ea9d6'], sprite: 'pine', tint: { l: '#ffffff', G: '#a9c4ea', g: '#5f7fb8' }, square: '🟦' },
    { g: ['#b48be0', '#9a6fcb', '#d0adf2', '#64409a'], sprite: 'mushroom', square: '🟪' },
    { g: ['#ffc06b', '#eda24c', '#ffd998', '#b36a2c'], sprite: 'tree', tint: { l: '#ffcf6e', G: '#ef6c35', g: '#a33a22' }, square: '🟧' },
    { g: ['#5aa564', '#468c55', '#7cc684', '#2b633b'], sprite: 'pine', square: '🟫' },
    { g: ['#38b48a', '#289272', '#63d1a5', '#175a4c'], sprite: 'palm', square: '🟩' }
  ];

  /* ---------- layout ---------- */
  const attempt = (sizes, seed, H) => {
    const r = sizes.map(n => Math.sqrt(n * PER_SPOT / Math.PI));
    const c = r.map((_, i) => ({ x: 2 + noise(i, seed, 1) * (W - 4), y: 2 + noise(i, seed, 2) * (H - 7) }));
    // Push overlapping circles apart until they settle.
    for (let step = 0; step < 300; step++) {
      for (let i = 0; i < c.length; i++) for (let j = 0; j < i; j++) {
        const dx = c[i].x - c[j].x || .01, dy = c[i].y - c[j].y || .01, d = Math.hypot(dx, dy), lap = (r[i] + r[j]) * 1.02 - d;
        if (lap > 0) { const m = lap / d * .25; c[i].x += dx * m; c[i].y += dy * m; c[j].x -= dx * m; c[j].y -= dy * m; }
      }
      c.forEach((p, i) => {
        const e = r[i] * .92 + .8;
        p.x = Math.min(Math.max(p.x, e), W - e); p.y = Math.min(Math.max(p.y, e + 1), H - 3.5 - e);
      });
    }
    const cells = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let best = 9, area = 0;
      c.forEach((p, i) => {
        const d = Math.hypot(x + .5 - p.x, y + .5 - p.y) / r[i] + (noise(x >> 1, y >> 1, seed + i) - .5) * .28;
        if (d < best) { best = d; area = i; }
      });
      cells.push({ x, y, area, land: best < 1.06 && x > 0 && y > 0 && x < W - 1 && y < H - 3 });
    }
    const land = (x, y) => x >= 0 && x < W && !!cells[y * W + x]?.land;
    const placed = []; // Keep clear of landmarks across the border too.
    const spots = sizes.map((n, i) => {
      const mine = cells.filter(t => t.area === i && t.land && t.y > 1), inner = mine.filter(t => t.x > 1 && t.x < W - 2 && land(t.x - 1, t.y) && land(t.x + 1, t.y) && land(t.x, t.y + 1));
      const pool = inner.length >= n * 3 ? inner : mine, out = [];
      while (out.length < n && pool.length) {
        let best = pool[0], far = -1;
        for (const t of pool) {
          const clear = Math.min(9, ...placed.map(p => Math.hypot(p.x - t.x, (p.y - t.y) * 1.15)));
          const d = out.length ? clear : Math.min(clear, 3) * 50 - Math.hypot(t.x - c[i].x, t.y - c[i].y);
          if (d > far) { far = d; best = t; }
        }
        out.push({ x: best.x, y: best.y }); placed.push(best);
      }
      return out;
    });
    let gap = 9;
    spots.flat().forEach((a, i, all) => all.slice(0, i).forEach(b => { gap = Math.min(gap, Math.hypot(a.x - b.x, a.y - b.y)); }));
    return { W, H, cells, land, centres: c, spots, gap, full: spots.every((s, i) => s.length === sizes[i]) };
  };

  const layout = (id, sizes) => {
    const seed = [...id].reduce((a, ch) => a * 31 + ch.charCodeAt(0) >>> 0, 7) % 9973;
    const area = sizes.reduce((a, b) => a + b, 0) * PER_SPOT;
    let best = null;
    for (let n = 0; n < 24; n++) {
      const m = attempt(sizes, seed + n * 101, Math.max(16, Math.ceil(area / (W * .72))) + 4 + (n >> 3));
      if (m.full && (!best || m.gap > best.gap)) best = m;
      if (best?.gap >= 2.2) break;
    }
    const order = BIOMES.map((_, i) => i).sort((a, b) => noise(a, seed, 5) - noise(b, seed, 5));
    best.biomes = sizes.map((_, i) => BIOMES[order[i % BIOMES.length]]);
    best.start = { x: 5 * T, y: (best.H - 1) * T };
    return best;
  };

  const worlds = {};
  const world = cat => {
    if (worlds[cat.id]) return worlds[cat.id];
    const w = layout(cat.id, cat.layers.map(l => l.ids.length));
    w.spot = {};
    cat.layers.forEach((l, i) => l.ids.forEach((id, j) => { w.spot[id] = { ...w.spots[i][j], area: i }; }));
    w.top = cat.layers.map((_, i) => Math.min(...w.cells.filter(c => c.land && c.area === i).map(c => c.y)));
    return worlds[cat.id] = w;
  };

  /* ---------- sprites ---------- */
  const PAL = { g: '#1f5b34', G: '#3f9a4a', l: '#7fd36a', b: '#7a4a2a', d: '#0003', w: '#fff8e4', r: '#a82a3a', R: '#ef5350', k: '#10243f', s: '#ffcf9f', o: '#10243f', H: '#e23b3b', C: '#2f6bff', Y: '#ffd93b', B: '#4a3a7a', c: '#2f8f4f', m: '#94452f', M: '#d9774a', y: '#fff3a8', p: '#b8833e', q: '#c03a78', Q: '#ff6fa8' };
  const ART = {
    tree: ['...gggg...', '..glGGGg..', '.glGGGGGg.', 'gGlGGGGGGg', 'gGGGGGGGGg', 'gGGGGGGgGg', '.gGGGGGGg.', '..gggggg..', '....bb....', '...dbbd...'],
    pine: ['....gg....', '...glGg...', '...glGg...', '..glGGGg..', '..gGGGGg..', '.glGGGGGg.', '.gGGGGGGg.', 'glGGGGGGGg', '.gggbbggg.', '...dbbd...'],
    palm: ['..ggg.ggg.', '.gGGGgGGGg', 'gGgggGggGg', 'gg.gGpGg.g', '...g.p.g..', '.....p....', '....pp....', '....p.....', '...ppd....', '...dddd...'],
    cactus: ['....gg....', '...gclg...', 'g..gclg..g', 'gg.gclg.gc', 'gcggclggcg', '.gcccclcg.', '..gggclg..', '...gclg...', '...gccg...', '..ddddd...'],
    mesa: ['...mmmmm...', '..mMMMMMm..', '..mMyMMMm..', '.mMMMMMMMm.', '.mMMmMMMMm.', 'mMMMMMMmMMm', 'mmmmmmmmmmm', '.ddddddddd.'],
    mushroom: ['...qqqq...', '.qqQQwwqq.', 'qQQwwwQQQq', 'qQQQwwQQwq', 'qwwQQQQQQq', '.qqqqqqqq.', '...wwww...', '...wssw...', '...wwww...', '..dddddd..'],
    house: ['...rrrrrr...', '..rRRRRRRr..', '.rRRRRRRRRr.', 'rRRRRRRRRRRr', '.rwwwwwwwwr.', '..wkkwwkkw..', '..wkkwwkkw..', '..wwwbbwww..', '..wwwbbwww..', '.dddddddddd.'],
    flag: ['..k......', '..kYYYYY.', '..kYYYYYY', '..kYYYYY.', '..k......', '..k......', '..k......', '.ddd.....'],
    sign: ['bbbbbbbbb', 'bwwkkkwwb', 'bwkkwkkwb', 'bwwwwkkwb', 'bwwwkkwwb', 'bwwwwwwwb', 'bwwwkkwwb', 'bbbbbbbbb', '...bbb...', '..ddddd..'],
    man: ['...oooo...', '..oHHHHo..', '.oHHHHHHo.', 'oooooooooo', '..osksko..', '..osssso..', '.oCCCCCCo.', 'osoCYYCoso', '.oCCCCCCo.', '..oBBBBo..', '..oB..Bo..', '..oo..oo..'],
    step: ['...oooo...', '..oHHHHo..', '.oHHHHHHo.', 'oooooooooo', '..osksko..', '..osssso..', '.oCCCCCCo.', 'osoCYYCoso', '.oCCCCCCo.', '..oBBBBo..', '...oBBo...', '...oooo...'],
    ship: ['......k.......', '......kww.....', '......kwwww...', '......kwwwww..', '......kwwwwww.', '......k.......', 'bbbbbbbbbbbbbb', '.bppppppppppb.', '..bbbbbbbbbb..']
  };
  const made = new Map();
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const sprite = (name, tint = {}) => {
    const k = name + Object.values(tint);
    if (made.has(k)) return made.get(k);
    const rows = ART[name], c = canvas(rows[0].length, rows.length), q = c.getContext('2d');
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') { q.fillStyle = tint[ch] || PAL[ch]; q.fillRect(x, y, 1, 1); } }));
    made.set(k, c);
    return c;
  };
  const puff = (r, col) => {
    const k = 'puff' + r + col;
    if (made.has(k)) return made.get(k);
    const c = canvas(r * 2, r * 2), q = c.getContext('2d');
    q.fillStyle = col;
    for (let y = 0; y < r * 2; y++) { const w = Math.round(Math.sqrt(r * r - (y - r + .5) ** 2)); q.fillRect(r - w, y, w * 2, 1); }
    made.set(k, c);
    return c;
  };
  const ROOFS = { you: {}, them: { r: '#1f3f9e', R: '#4f86ff' }, gold: { r: '#b8780c', R: '#ffd93b' } };

  const paintGround = w => {
    if (w.ground) return w.ground;
    const c = canvas(W * T, w.H * T), q = c.getContext('2d'), px = (col, x, y, a = 1, b = 1) => { q.fillStyle = col; q.fillRect(x, y, a, b); };
    px('#2f8fd6', 0, 0, c.width, c.height);
    for (const t of w.cells) {
      const X = t.x * T, Y = t.y * T, n = (a, k) => noise(t.x, t.y, a) * k | 0;
      if (!t.land) {
        const shore = [-1, 0, 1].some(a => [-1, 0, 1].some(b => w.land(t.x + a, t.y + b)));
        if (shore) px('#5bbcec', X, Y, T, T);
        if (noise(t.x, t.y, 2) < .22) px(shore ? '#c5f0ff' : '#6fb9ef', X + 1 + n(3, 3), Y + 3, 4, 1);
        if (w.land(t.x, t.y - 1)) { px(w.biomes[w.cells[(t.y - 1) * W + t.x].area].g[3], X, Y, T, 4); px('#e6fbff', X, Y + 4, T, 1); }
        continue;
      }
      const g = w.biomes[t.area].g;
      px(g[0], X, Y, T, T);
      for (let i = 0; i < 5; i++) px(g[1 + (i & 1)], X + n(10 + i, 7), Y + n(20 + i, 7), 2, 1);
      if (!w.land(t.x, t.y - 1)) px(g[2], X, Y, T, 2);
      if (!w.land(t.x - 1, t.y)) px(g[2], X, Y, 1, T);
      if (!w.land(t.x + 1, t.y)) px(g[1], X + 7, Y, 1, T);
    }
    const spots = w.spots.flat();
    for (const t of w.cells) if (t.land && noise(t.x, t.y, 7) < .38 && w.land(t.x, t.y + 1) && !spots.some(p => Math.abs(p.x - t.x) < 2 && Math.abs(p.y - t.y) < 2)) {
      const b = w.biomes[t.area], s = sprite(b.sprite, b.tint);
      q.drawImage(s, t.x * T - 1, t.y * T + T - s.height);
    }
    return w.ground = c;
  };

  /* ---------- a map on screen ---------- */
  // state: { owner(id) -> 'you' | 'them' | null, open: every area revealed }
  const view = (el, cat, still = false) => {
    const w = world(cat), c = el.getContext('2d');
    el.width = W * T; el.height = w.H * T;
    let state = { owner: () => null, open: false }, man = { x: w.start.x, y: w.start.y + 4, t: 1 }, lift = null, tick = 0;
    const seen = i => state.open || cat.layers[i].ids.some(id => state.owner(id));
    // Small maps on the home page let one patch of land peek through, so each looks different.
    const focus = () => { const i = cat.layers.findIndex((_, k) => seen(k)); return i < 0 ? 0 : i; };
    const peek = t => still && el.closest('.pick') && t.area === focus() && Math.hypot(t.x - w.centres[t.area].x, t.y - w.centres[t.area].y) < 3.5;
    const paint = () => {
      c.drawImage(paintGround(w), 0, 0);
      c.drawImage(sprite('ship'), w.start.x - 22, w.start.y - 6 + (tick >> 3) % 2);
      cat.layers.forEach((l, i) => {
        if (!seen(i)) return;
        const done = l.ids.every(id => state.owner(id));
        // Back to front, so nearer houses overlap farther ones.
        [...l.ids].sort((a, b) => w.spot[a].y - w.spot[b].y).forEach(id => {
          const p = w.spot[id], X = p.x * T + 4, Y = p.y * T + T, who = state.owner(id);
          if (who) { c.drawImage(sprite('house', ROOFS[done && who === 'you' ? 'gold' : who]), X - 6, Y - 10); c.drawImage(sprite('flag'), X + 2, Y - 17); }
          else c.drawImage(sprite('sign'), X - 4, Y - 10 - (!still && !state.open && (tick >> 2) + id * 3 & 7 ? 0 : 1));
        });
        if (done && !still) for (let k = 0; k < 6; k++) if ((tick + k * 5) % 16 < 5) {
          const p = w.spot[l.ids[k % l.ids.length]], X = p.x * T + (noise(k, i, tick >> 4) * 24 - 10 | 0), Y = p.y * T - (noise(i, k, tick >> 4) * 16 | 0);
          c.fillStyle = '#fff'; c.fillRect(X - 1, Y, 3, 1); c.fillRect(X, Y - 1, 1, 3);
        }
      });
      const near = t => Math.hypot(t.x * T - w.start.x + 8, (t.y * T - w.start.y) * 1.3) < 30;
      const fog = w.cells.filter(t => !near(t) && !peek(t) && !(seen(t.area) && (!lift || lift.area !== t.area || Math.hypot(t.x - lift.x, t.y - lift.y) < lift.r)));
      const dx = t => still ? 0 : Math.round(Math.sin(tick / 9 + t.x * .9 + t.y * .6) * 1.4);
      for (const t of fog) c.drawImage(puff(8, '#9d93d6'), t.x * T - 4 + dx(t), t.y * T - 2);
      for (const t of fog) c.drawImage(puff(8, '#d8d2f6'), t.x * T - 4 + dx(t), t.y * T - 5);
      for (const t of fog) if (noise(t.x, t.y, 9) < .45) c.drawImage(puff(5, '#f6f3ff'), t.x * T - 2 + dx(t), t.y * T - 6);
      if (!still) {
        const X = Math.round(man.t < 1 ? man.fx + (man.x - man.fx) * man.t : man.x), Y = Math.round(man.t < 1 ? man.fy + (man.y - man.fy) * man.t : man.y);
        c.drawImage(sprite(man.t < 1 && tick % 2 ? 'step' : 'man'), X - 5, Y - 12 - (man.t < 1 ? Math.abs(Math.sin(man.t * 18)) * 3 | 0 : 0));
      }
    };
    return {
      world: w, paint, seen, focus,
      set(s) { state = s; paint(); },
      // Walk to an answer; if it opened a new area, the fog rolls back from there.
      go(id, opened, quick) {
        const p = w.spot[id];
        man = { fx: man.x, fy: man.y, x: p.x * T - 3, y: p.y * T + T + 3, t: quick ? 1 : 0 };
        lift = opened && !quick ? { area: p.area, x: p.x, y: p.y, r: 0 } : null;
        paint();
      },
      frame() {
        tick++;
        if (man.t < 1) man.t = Math.min(1, man.t + .09);
        if (lift && man.t > .6 && (lift.r += .7) > 22) lift = null;
        paint();
      },
      at(x, y) {
        const near = Object.entries(w.spot).map(([id, p]) => ({ id: +id, area: p.area, d: Math.hypot(p.x * T + 4 - x, p.y * T + 2 - y) })).sort((a, b) => a.d - b.d)[0];
        const cell = w.cells[Math.floor(y / T) * W + Math.floor(x / T)];
        return { id: near.d < 11 && seen(near.area) ? near.id : null, area: cell?.land && seen(cell.area) ? cell.area : null };
      }
    };
  };
  return { T, W, layout, world, view };
})();
