# Fog of Word

A word game about knowing one category deeply. A working prototype: plain HTML, CSS and JavaScript, no build step.

Open `index.html` in a browser, or run `python3 -m http.server` in this folder if you want challenge links that work.
Tests: `node --test test.mjs`

## The idea

Krillion asks seven quick questions and rewards the answer nobody else thinks of. Fog of Word asks one question and
rewards how much of it you can cover. There is no timer, and an obscure answer is worth the same as an obvious one.

## The rules

**Name everything in the category. One wrong answer and you're out.**

That sentence is the whole game, and it should stay that way. The rest is discovered by playing:

- Answers sit in areas hidden by fog. Your first find in an area clears it and shows its name and how many it holds, which is a clue to the others.
- Every cleared area has a sign on the map and a card beside it, showing what you've found and a blank for each one left.
- You only lose your heart for something that's wrong. Tempting mistakes ("Bonn"), typos and
  repeats are all free, and say why.
- Spelling, punctuation, articles and small words don't matter. If a guess is close but not certain, the game asks "Did you mean…?".
- The best-known answers are on the map. In the open categories, hundreds of rarer ones score too, as rare finds: they get their own card
  with no blanks, since nobody could name them all. Knowing something obscure should feel clever, never punished.
- "That should count" gives the heart back, twice per map, and logs the answer so the list can be fixed.

The score is how many you found. An earlier version had paid hints, lives earned back and bonus depth. They were cut
because each needed explaining. Before adding a rule, check whether it can be found by playing. If not, leave it out.

## Ways to play

- **On my own:** then send a challenge code. The other person plays the same category and sees what each of you missed.
  The link holds the whole result, so there is no server, and it opens straight into the challenge.
- **Two players, one screen:** take turns naming one thing. Saying something already said costs a life here, and only here. Last one with a heart wins.
- **Against the computer:** the same duel against a rival that knows about 65% of the list.

## Sharing

- Everyone gets the same numbered map each day. Only the first go counts towards the streak, and arriving from a friend's challenge counts.
- The shared text shows one row per area in its map colour, white squares for what was missed,
  a star for a finished area, and a single cloud for an area never found. It never names an answer.
- Share opens the phone's own share menu where the browser allows it. claude.ai's frame doesn't, so there only Copy is shown.
- Links point at the page's own address, or at `HOSTED` in `app.js` when it runs inside claude.ai or from a file.

## English and Spanish

`/` is Fog of Word and `/es/` is Palabruma. They are the same code: the page's `lang` picks the lists and the text.

- `categories.es.js` is written for Spanish speakers rather than translated. Capitals starting with B are different cities, SUN words become SOL words,
  films accept their titles in Spain, Latin America and English, and food accepts regional names (patata, papa).
- `i18n.js` holds the interface text, keyed by the English in `app.js`. A test fails if anything on screen has no Spanish.
- Both share a daily theme. Each language keeps its own streak, and a challenge link opens in the language it was played in.
- To add a category, add it to both files (the Spanish id is the English one plus `es`) and to `ROTA` in `app.js`, which sets the daily order.

## The maps

`map.js` draws a map from any category: one area per layer, one landmark per answer, bigger lists on taller maps. The layout is
seeded by the category's id, so everyone sees the same one. All the pixel art is original and lives in that file as text.
At most eight layers per category, one for each kind of terrain.

## Adding a category

Add an entry to `categories.js` (the format is described at the top), then run the tests. They catch answers that clash and maps that don't fit.
Add every right answer that's too obscure for the map to `rare`, with its other names, and near misses to `free`. A long `rare` list is what
makes one life feel fair, so be greedy. Say in the blurb what counts.
What seems to work: 15 to 45 answers, areas of 3 to 7, and area names that help you guess the rest without giving it away.
Changing a list's answers makes old challenge codes for it stop working, on purpose.

## Questions to settle by playing

1. Are closed lists (Pixar films) or judgement-call lists (a stationery shop) more fun? The second kind start more arguments, which may be good.
2. Is one life right? It started at three. The switch at the bottom of the home page sets 1 to 5, and challenge links carry the number. Remove it before launch. Everything tunable is at the top of `engine.js`.
3. Is the duel the real game? It may be the best version of "competing on depth".

## Known limits

- Capitals and elements were checked against public datasets, and the number of Pixar films against the web. Dog breeds come mostly from the MIT-licensed
  `dog-breeds` npm package. Shakespeare, pasta, orchestra, cheese, animals, fruit and veg
  and stationery were compiled by hand, so the long rare lists are what protect players there.
- Twelve categories means the daily repeats every twelve days. It needs a much longer run before a public launch.
- The Spanish lists and text haven't been checked by a native speaker yet.
- Best scores and disputed answers are stored in one browser only.
- Challenge codes can be faked, and nothing stops anyone looking answers up.
