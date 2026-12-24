// Run: node --test test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import './categories.js';
import './categories.es.js';
import './i18n.js';
import { readFileSync } from 'node:fs';
import './engine.js';
import './map.js';
const E = globalThis.Engine, cats = globalThis.CATEGORIES;

test('no name or alias belongs to two answers, and no "nope" is also an answer', () => {
  for (const c of cats) {
    const cat = E.load(c.id), seen = new Map();
    cat.items.forEach((it, i) => new Set(it.keys).forEach(k => {
      assert(!seen.has(k), `${c.id}: "${k}" is claimed by ${it.name} and ${cat.items[seen.get(k)]?.name}`);
      seen.set(k, i);
    }));
    for (const k in cat.nope) assert(!seen.has(k), `${c.id}: nope "${k}" is an answer`);
  }
});
test('every alias scores its own answer, and every category can be cleared', () => {
  for (const c of cats) {
    for (const layer of c.layers) for (const raw of layer.items) for (const alias of raw.replace('!', '').split('|')) {
      const r = E.guess(E.create(c.id, 'solo'), alias);
      assert.equal(r.type, 'hit', alias);
      assert.equal(E.load(c.id).items[r.id].name, raw.replace('!', '').split('|')[0]);
    }
    const g = E.create(c.id, 'solo');
    E.load(c.id).items.forEach(i => E.guess(g, i.name));
    assert.equal(g.over.why, 'bedrock');
    assert.equal(E.pct(g), 100);
  }
});
test('typos are forgiven, but numbers and near-names are not', () => {
  const name = (cat, s) => { const r = E.guess(E.create(cat, 'solo'), s); return r.type === 'hit' ? E.load(cat).items[r.id].name : r.type; };
  assert.equal(name('capitals', 'bogota'), 'Bogotá');
  assert.equal(name('capitals', 'Belgarde'), 'Belgrade');
  assert.equal(name('capitals', 'Barcelonia'), 'nope');
  assert.equal(name('capitals', 'Birmingham'), 'miss');
  assert.equal(name('capitals', 'Buenos Ares'), 'Buenos Aires');
  assert.equal(name('pixar', 'cars two'), 'Cars 2');
  assert.equal(name('pixar', 'toy story 7'), 'miss');
  assert.equal(name('shakespeare', 'henry vii'), 'nope');
  assert.equal(name('shakespeare', 'midsumer nights dream'), 'A Midsummer Night’s Dream');
  assert.equal(name('sun', 'sunflwer'), 'maybe');
});
test('lanterns: misses cost, repeats and near-misses are free, zero ends it', () => {
  const g = E.create('capitals', 'solo', ['You'], null, 4), lamps = () => g.players[0].lamps;
  E.guess(g, 'zzzz'); assert.equal(lamps(), 3);
  assert.equal(E.guess(g, 'zzzz').type, 'again'); assert.equal(lamps(), 3);
  E.guess(g, 'Bonn'); assert.equal(lamps(), 3);
  ['Belgrade', 'Bratislava', 'Budapest'].forEach(x => E.guess(g, x)); assert.equal(lamps(), 3, 'clearing a layer changes nothing');
  assert.equal(E.total(g), 3);
  E.guess(g, 'yyyy'); E.guess(g, 'xxxx');
  E.guess(g, 'qqqq'); assert.equal(g.over.why, 'dark');
  assert(E.appeal(g, 0, 'qqqq')); assert.equal(g.over, null); assert.equal(lamps(), 1);
});
test('duels alternate and the last one lit wins', () => {
  const g = E.create('elements', 'pair', ['A', 'B']);
  E.guess(g, 'carbon'); assert.equal(g.turn, 1);
  E.guess(g, 'carbon'); assert.equal(g.turn, 1, 'a repeat does not use the turn');
  E.pass(g); E.guess(g, 'boron'); E.pass(g); E.guess(g, 'iodine'); E.pass(g);
  assert.equal(g.over.winner, 0);
});
test('appealing a losing miss puts a duel back in play', () => {
  const g = E.create('elements', 'pair', ['A', 'B']);
  g.players[0].lamps = 1;
  E.guess(g, 'wxyzq'); assert.equal(g.over.winner, 1);
  E.appeal(g, 0, 'wxyzq'); assert.equal(g.over, null); assert.equal(g.turn, 1);
});
test('computer duels always finish', () => {
  for (const c of cats) for (let n = 0; n < 30; n++) {
    const g = E.create(c.id, 'bot', ['You', 'Rival']);
    let steps = 0;
    while (!g.over && steps++ < 500) E.botTurn(g);
    assert(g.over);
  }
});
test('challenge codes round-trip and reject other lists', () => {
  const g = E.create('pasta', 'solo');
  ['penne', 'orzo', 'ziti'].forEach(x => E.guess(g, x));
  const code = E.encode(g, 'Zoë <b>');
  assert.match(code, /^[a-z0-9-]+$/i);
  const r = E.decode('Beat me: ' + code);
  assert.deepEqual(r.found, Object.keys(g.by).map(Number).sort((a, b) => a - b));
  assert(E.decode('hello').error);
  assert(E.decode(code.replace(/^pasta-\w+/, 'pasta-zzz9')).error);
});
test('one wrong answer ends the game by default, and other settings travel in the code', () => {
  assert.equal(E.create('pasta', 'solo').players[0].lamps, 1);
  const g = E.create('pasta', 'bot', ['You', 'Rival'], null, 1);
  E.guess(g, 'zzzz'); assert.equal(g.over.winner, 1);
  for (const n of [1, 5]) assert.equal(E.decode(E.encode(E.create('pasta', 'solo', ['You'], null, n), 'Sam')).strikes, n);
  const old = E.encode(E.create('pasta', 'solo'), 'Sam').replace(/-1$/, '');
  assert.equal(E.decode(old).name, 'Sam'); assert.equal(E.decode(old).strikes, null);
});
test('fair guesses never cost a strike', () => {
  const fair = {
    capitals: 'Bujumbura|Bonn|Brunei|Buda pest|Brasillia|Bucarest|Buenos Aries|Bejing|Bagdhad|Bridgtown|Bratislavia|Brazaville|Bishkek',
    pasta: 'cavatelli|cavateli|pici|tortiglioni|sedani|lumache|bigoli|gnocchi|spagetti|spaghetti hoops|tagliatele|parpadelle|papardelle|fusili|rigattoni|canneloni|tortelini|orechiette|farfale|farfelle|conchigle|vermicceli|linguini|shells|bow tie|elbow macaroni|penne rigate|fettucini|fettuccini alfredo|anelli|tubetti|mostaccioli|wagon wheels|raviolli|bucattini|canelloni|lasange|macoroni',
    pixar: 'bao|gatto|incredibles 3|planes|frozen|luxo jr|win or lose|ratatoullie|ratatouile|a bugs life|bugs life|monsters inc|wall e|walle|the good dinasaur|up|toy story one|finding nemo',
    shakespeare: 'henry iv part 2|1 henry iv|henry the fifth|richard iii|anthony and cleopatra|a midsummer nights dream|loves labours lost|merry wives|cymbaline|corialanus|pericles|edward iii|thomas more|cardenio|romeo & juliet|macbeth|two gentlemen of verona|merchant of venice|the winters tale',
    orchestra: 'saxophone|guitar|cornet|euphonium|english horn|cor anglais|crotales|maracas|sleigh bells|bass|snare|tam tam|flugelhorn|recorder|chimes|celeste|cello|viola|wood block|woodblock|cowbell|whip|theremin|xylaphone|tambarine|symbals|contrabassoon|double bassoon',
    stationery: 'pens|biros|fountain pen|post-its|post it notes|sellotape|tipp-ex|tippex|blu-tack|blue tack|hole punch|laminator|gift bag|string|whiteboard|magnets|paint brushes|plastic wallets|dividers|glue sticks|staples|rubber|eraser|tape dispenser|bubble wrap|bookmark|birthday cards|thumb tacks|paperclips|note pad|sticky notes|ribbon|tissue paper|washi tape|ruler|compass|backpack',
    sun: 'sunflower|sunstone|sunless|sundog|sunward|sunny|sunnies|sunset|sunsets|sunbathing|sunbelt|sunburnt|sun hat|suncream|sun cream|sunkissed|sunflwer|sunporch',
    elements: 'sulphur|sulfur|wolfram|flourine|flourene|phosphorous|pottasium|potasium|tungston|helium|deuterium|uranium|vanadium|ytrium|hydogen'
  };
  const struck = Object.entries(fair).flatMap(([cat, list]) => list.split('|')
    .filter(s => E.guess(E.create(cat, 'solo'), s).type === 'miss').map(s => `${cat}: ${s}`));
  assert.deepEqual(struck, []);
  for (const [cat, s] of [['capitals', 'Birmingham'], ['pasta', 'pizza'], ['pixar', 'Titanic'], ['shakespeare', 'Dracula'], ['orchestra', 'pizza'], ['stationery', 'hammer'], ['elements', 'copper'], ['sun', 'sunzilla']])
    assert.equal(E.guess(E.create(cat, 'solo'), s).type, 'miss', s);
});
test('no capital, element or film went missing', () => {
  const size = id => E.load(id).items.length;
  assert.deepEqual([size('capitals'), size('elements'), size('pixar'), size('pasta')], [26, 14, 31, 42]);
});
test('close answers are accepted or checked, never struck', () => {
  const run = (cat, s) => { const r = E.guess(E.create(cat, 'solo'), s); return [r.type, E.load(cat).items[r.id]?.name]; };
  const sure = [['pixar', 'Monsters Inc.', 'Monsters, Inc.'], ['pixar', 'monsters inc', 'Monsters, Inc.'], ['pixar', 'Bugs Life', 'A Bug’s Life'], ['pixar', 'The Bug\'s Life', 'A Bug’s Life'],
    ['pixar', 'A Good Dinosaur', 'The Good Dinosaur'], ['pixar', 'Incredibles', 'The Incredibles'], ['pixar', 'the incredibles 2', 'Incredibles 2'], ['pixar', 'Luka', 'Luca'], ['pixar', 'cars 1', 'Cars'],
    ['pixar', 'Wall·E', 'WALL-E'], ['shakespeare', 'Merchant in Venice', 'The Merchant of Venice'], ['shakespeare', 'Taming the Shrew', 'The Taming of the Shrew'], ['shakespeare', 'Richard the 3rd', 'Richard III'],
    ['shakespeare', 'romeo juliet', 'Romeo and Juliet'], ['shakespeare', 'Anthony & Cleopatra', 'Antony and Cleopatra'], ['orchestra', 'a double-bass', 'Double bass'], ['pasta', 'orekiette', 'Orecchiette']];
  for (const [cat, s, want] of sure) assert.deepEqual(run(cat, s), ['hit', want], s);
  const ask = [['pixar', 'Good Dino', 'The Good Dinosaur'], ['shakespeare', 'Hamlet, Prince of Denmark', 'Hamlet'], ['pixar', 'Finding Nemo movie', 'Finding Nemo'], ['pixar', 'dinosaur', 'The Good Dinosaur'], ['shakespeare', 'King Henry V', 'Henry V'],
    ['pasta', 'penne pasta', 'Penne'], ['pasta', 'orekieti', 'Orecchiette'], ['sun', 'sunflour', 'Sunflower']];
  for (const [cat, s, want] of ask) assert.deepEqual(run(cat, s), ['maybe', want], s);
  // Different things that merely look alike must not be handed over.
  for (const [cat, s] of [['pixar', 'Toy Story 6'], ['pixar', 'Cars 4'], ['shakespeare', 'Henry IX'], ['capitals', 'Bergen'], ['capitals', 'Brno'], ['capitals', 'Basel'], ['shakespeare', 'Venice'], ['elements', 'Copper'], ['elements', 'Chromium']])
    assert.equal(run(cat, s)[0], 'miss', s);
  assert.equal(run('shakespeare', 'King Henry VII')[0], 'miss');
});
test('saying yes to a suggestion scores it, and asking costs nothing', () => {
  const g = E.create('pasta', 'solo'), r = E.guess(g, 'penne pasta');
  assert.equal(g.players[0].lamps, 1); assert.equal(E.total(g), 0);
  assert.equal(E.accept(g, r.id).type, 'hit'); assert.equal(E.total(g), 1);
  assert.equal(E.guess(g, 'penne pasta').type, 'dupe');
});
test('every category gets a map where each answer has its own clear spot on land', () => {
  for (const c of cats) {
    const cat = E.load(c.id), w = FogMap.world(cat);
    cat.items.forEach((it, id) => {
      const p = w.spot[id];
      assert(p && w.land(p.x, p.y), `${c.id}: ${it.name} is in the sea`);
      assert.equal(w.cells[p.y * w.W + p.x].area, it.layer, `${c.id}: ${it.name} is in the wrong area`);
    });
    assert(w.gap >= 2, `${c.id}: landmarks overlap (${w.gap})`);
    assert(w.H <= 48, `${c.id}: map is too tall (${w.H})`);
    assert.equal(new Set(w.biomes).size, cat.layers.length, `${c.id}: two areas look the same`);
  }
});
test('rare answers score once, under any of their names, and never clash', () => {
  for (const c of cats) {
    const cat = E.load(c.id), seen = new Map();
    for (const r of (c.rare || '').split('|').filter(Boolean)) for (const n of r.split('/')) {
      const k = E.key(n, cat.lang);
      assert(!cat.items.some(i => i.keys.includes(k)), `${c.id}: ${n} is on the map too`);
      assert(!cat.nope[k], `${c.id}: ${n} is also a wrong answer`);
      assert((seen.get(k) ?? r) === r, `${c.id}: ${n} is listed twice (${seen.get(k)})`);
      seen.set(k, r);
      const got = E.guess(E.create(c.id, 'solo'), n);
      assert.deepEqual([got.type, got.rare], ['rare', r.split('/')[0]], n);
    }
  }
  const g = E.create('pasta', 'solo');
  assert.equal(E.guess(g, 'snails').rare, 'Lumache'); assert.equal(E.guess(g, 'lumache').type, 'dupe'); assert.equal(E.guess(g, 'garganeli').rare, 'Garganelli');
  E.guess(g, 'penne');
  assert.deepEqual([E.total(g), E.score(g), g.players[0].lamps], [1, 3, 1]);
  const d = E.decode(E.encode(g, 'Sam'));
  assert.deepEqual([d.found.length, d.rare, d.strikes, d.name], [1, 2, 1, 'Sam']);
});
test('both languages have the same themes, and codes say which one they belong to', () => {
  const ids = lang => cats.filter(c => E.load(c.id).lang === lang).map(c => c.id.replace(lang === 'es' ? /es$/ : /$^/, '')).sort();
  assert.deepEqual(ids('es'), ids('en'));
  const g = E.create('dogses', 'solo'); E.guess(g, 'teckel');
  const d = E.decode(E.encode(g, 'Ana'));
  assert.deepEqual([E.load(d.cat).lang, d.found.length], ['es', 1]);
});
test('every phrase on screen has a Spanish version with the same blanks', () => {
  const src = readFileSync(new URL('./app.js', import.meta.url), 'utf8') + readFileSync(new URL('./engine.js', import.meta.url), 'utf8').replace(/error: ('[^']+')/g, 't($1)');
  const used = new Set([...src.matchAll(/\bt\('([^']+)'/g)].map(m => m[1])), blanks = s => (s.match(/\{\w+\}/g) || []).sort().join();
  assert(used.size > 80);
  for (const s of used) { assert(s in I18N.es, `no Spanish for: ${s}`); assert.equal(blanks(I18N.es[s]), blanks(s), s); }
  for (const [, w] of src.matchAll(/plural\([^()]*?, '([^']+)'\)/g)) assert(w in I18N.plurals, w);
});
test('Spanish guesses are forgiven accents, plurals, regional names and classic slips', () => {
  const ok = {
    animalses: 'baca>Vaca|cavallo>Caballo|abestruz>Avestruz|los leones>León|tiburones>Tiburón|peces de colores>Pez de colores|chancho>Cerdo|cuy>Cobaya|colibries>Colibrí|jiraffa>Jirafa|hipopotamo>Hipopótamo|erizos>Erizo|carpincho>Capibara|ñu>Ñu|gorilla>Gorila',
    fruitveges: 'papas>Patata|frutillas>Fresa|sanaoria>Zanahoria|palta>Aguacate|melon>Melón|limones>Limón|platanos>Plátano|maiz>Choclo|arvejas>Guisante|calavaza>Calabaza|veterraga>Remolacha|brocoli>Brécol',
    pastaes: 'espagueti>Espaguetis|macarron>Macarrones|lasana>Lasaña|penne>Macarrones|cavatelli>Cavatelis|garganelli>Garganelli|canelon>Canelones|codos>Coditos',
    capitalses: 'berlin>Berlín|bogota>Bogotá|bruselas>Bruselas|la bruselas>Bruselas|belgrado>Belgrado|vagdad>Bagdad',
    pixares: 'intensamente>Del revés|inside out 2>Del revés 2|monsters inc>Monstruos S.A.|un gran dinosaurio>El viaje de Arlo|up>Up|toy story dos>Toy Story 2|los increibles>Los Increíbles|valiente>Brave|cars>Cars',
    shakespearees: 'otelo>Otelo|romeo & julieta>Romeo y Julieta|enrique quinto>Enrique V|hamlet>Hamlet|sueño de una noche de verano>El sueño de una noche de verano',
    dogses: 'pastor aleman>Pastor alemán|salchicha>Perro salchicha|pug>Carlino|pequines>Pequinés|malinois>Pastor belga|affenpinscher>Affenpinscher|chiguagua>Chihuahua|rotweiler>Rottweiler',
    cheesees: 'parmesano>Parmesano|queso manchego>Manchego|muzzarella>Mozzarella|brie>Brie|roquefor>Roquefort|idiazabal>Idiazábal|epoisses>Époisses',
    elementses: 'hidrogeno>Hidrógeno|iodo>Yodo|tungsteno>Wolframio|asufre>Azufre|fluor>Flúor',
    sunes: 'solución>Solución|soltera>Soltero|solo>Solo|soledad>Soledad|solidaridad>Solidaridad',
    orchestraes: 'chelo>Violonchelo|violines>Violín|guitarra>Guitarra|kazoo>Mirlitón|sheila>|oboe>Oboe'.replace('sheila>|', ''),
    stationeryes: 'boli>Bolígrafo|lapices>Lápiz|birome>Bolígrafo|tipex>Típex|post-it>Notas adhesivas|tijera>Tijeras|goma de borrar>Goma de borrar|mochila>Mochila|clips>Clip'
  };
  const bad = [];
  for (const [cat, list] of Object.entries(ok)) for (const pair of list.split('|')) {
    const [s, want] = pair.split('>'), g = E.create(cat, 'solo'), r = E.guess(g, s), got = r.rare || E.load(cat).items[r.id]?.name;
    if (got !== want) bad.push(`${cat}: ${s} → ${got || r.type} (wanted ${want})`);
  }
  assert.deepEqual(bad, []);
  for (const [cat, s] of [['sunes', 'solicitamos'], ['animalses', 'dragón'], ['capitalses', 'Bolivia'], ['elementses', 'helio'], ['fruitveges', 'almendra']]) assert.notEqual(E.guess(E.create(cat, 'solo'), s).type, 'miss', s);
  for (const [cat, s] of [['animalses', 'mesa'], ['capitalses', 'Birmingham'], ['fruitveges', 'coche'], ['dogses', 'ventana'], ['sunes', 'sombrero']]) assert.equal(E.guess(E.create(cat, 'solo'), s).type, 'miss', s);
});
test('repeats are free, except between two players', () => {
  for (const [mode, type] of [['solo', false], ['bot', false], ['pair', true]]) {
    const g = E.create('pasta', mode, ['A', 'B']);
    E.guess(g, 'penne'); if (mode === 'bot') g.turn = 0;
    const r = E.guess(g, 'penne');
    assert.equal(r.type, 'dupe'); assert.equal(!!r.lost, type); assert.equal(!!g.over, type, mode);
  }
  const g = E.create('pasta', 'pair', ['A', 'B']);
  E.guess(g, 'snails'); E.guess(g, 'lumache');
  assert.deepEqual([g.over.winner, g.over.repeat], [0, 'Lumache']);
});
