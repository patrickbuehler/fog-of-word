// Each answer is "Name|alias|alias". A leading "!" means no typo forgiveness (Henry V vs Henry VI).
// `nope` holds tempting wrong answers: they cost nothing and explain themselves.
// `free` lists real answers we left out, separated by |. They cost nothing either, and all get `freeWhy`.
// A strike should only ever be for something that is wrong, so when in doubt, add it to `free`.
// `exact` categories never auto-correct a near miss; they always ask "Did you mean…?".
// `open` marks a category with no official list, where the list is a judgement call.
globalThis.CATEGORIES = [
  {
    id: 'capitals', title: 'Capital cities that start with B', blurb: 'The city starts with B, and it’s the capital of a sovereign country.',
    layers: [
      { name: 'On the Danube', items: ['Belgrade|Beograd', 'Bratislava', 'Budapest'] },
      { name: 'Elsewhere in Europe', items: ['Berlin', 'Bern|Berne', 'Brussels|Bruxelles', 'Bucharest'] },
      { name: 'Africa', items: ['Bamako', 'Bangui', 'Banjul', 'Bissau', 'Bloemfontein', 'Brazzaville'] },
      { name: 'Middle East and Caucasus', items: ['Baghdad|Bagdad', 'Baku', 'Beirut'] },
      { name: 'The rest of Asia', items: ['Bandar Seri Begawan', 'Bangkok', 'Beijing|Peking', 'Bishkek'] },
      { name: 'South America', items: ['Bogotá', 'Brasília', 'Buenos Aires'] },
      { name: 'Caribbean and Central America', items: ['Basseterre', 'Belmopan', 'Bridgetown'] }
    ],
    freeWhy: "That’s a country. We want the city.",
    free: "Bahamas|Bahrain|Bangladesh|Barbados|Belarus|Belgium|Belize|Benin|Bhutan|Bolivia|Bosnia|Bosnia and Herzegovina|Botswana|Brazil|Brunei|Bulgaria|Burkina Faso|Burma|Burundi|Britain",
    nope: { 'Bujumbura': 'Burundi moved its capital to Gitega.', 'Bonn': 'It was West Germany’s capital, but not any more.', 'Barcelona': 'It’s the capital of Catalonia, not of a country.', 'Belfast': 'It’s the capital of Northern Ireland, but we’re counting sovereign states.', 'Buda': 'Half right. Try the whole city.', 'Brades': 'Montserrat is a British territory, not a sovereign country.', 'Bombay': 'It was never the national capital.', 'Belize City': 'Belize moved its capital inland to… somewhere else with a B.' }
  },
  {
    id: 'pasta', title: 'Pasta shapes', blurb: 'The 42 best-known Italian shapes. Rarer ones are free guesses.', open: true,
    layers: [
      { name: 'Long strands', items: ['Spaghetti', 'Linguine|Linguini', 'Angel hair|Capellini|Capelli d’angelo|Angel hair pasta', 'Bucatini', 'Vermicelli', 'Spaghettini'] },
      { name: 'Ribbons and sheets', items: ['Lasagne|Lasagna|Lasagne sheets', 'Tagliatelle', 'Fettuccine|Fettucini', 'Pappardelle', 'Mafaldine|Mafalda|Reginette'] },
      { name: 'Tubes', items: ['Penne|Penne rigate|Pennette|Quills', 'Rigatoni|Mezze rigatoni', 'Macaroni|Maccheroni|Elbow macaroni|Elbows|Mac', 'Ziti', 'Cannelloni|Manicotti', 'Paccheri', 'Ditalini|Ditali'] },
      { name: 'Stuffed', items: ['Ravioli', 'Tortellini', 'Tortelloni', 'Agnolotti', 'Cappelletti', 'Mezzelune'] },
      { name: 'Twists and curls', items: ['Fusilli|Twists|Spirals|Corkscrews', 'Rotini', 'Cavatappi|Cellentani', 'Gemelli', 'Casarecce', 'Strozzapreti', 'Trofie'] },
      { name: 'Looks like something', items: ['Farfalle|Bows|Bow ties|Bow tie pasta|Butterflies', 'Conchiglie|Shells|Conchiglioni|Pasta shells|Jumbo shells', 'Orecchiette|Little ears', 'Rotelle|Wheels|Wagon wheels|Ruote', 'Radiatore|Radiatori', 'Campanelle|Gigli'] },
      { name: 'Tiny, for soup', items: ['Orzo|Risoni', 'Stelline|Stars|Stelle', 'Fregola|Fregula', 'Acini di pepe', 'Alphabet pasta|Alphabet|Alphabetti|Alfabeto'] }
    ],
    freeWhy: "A real shape, but too rare for our 42.",
    free: "Cavatelli|Garganelli|Pici|Tagliolini|Taglierini|Tortiglioni|Bigoli|Lumache|Lumaconi|Snails|Calamarata|Calamari|Caramelle|Capunti|Busiate|Fideo|Fideos|Fideua|Spaghettoni|Spaghetti alla chitarra|Chitarra|Tonnarelli|Trenette|Lasagnette|Quadretti|Quadrettini|Filini|Farfalline|Farfalloni|Sedani|Sedanini|Croxetti|Corzetti|Ricciutelle|Culurgiones|Panzerotti|Fagottini|Fagottelli|Anolini|Anelli|Anellini|Anelletti|Hoops|Spaghetti hoops|Raviolini|Raviole|Ravioloni|Scialatielli|Maltagliati|Pizzoccheri|Strangozzi|Stringozzi|Troccoli|Vesuvio|Riccioli|Fusilli bucati|Fusilli lunghi|Fusilli col buco|Fusilloni|Bucati|Conchigliette|Mostaccioli|Malloreddus|Gnocchetti|Gnocchetti sardi|Zitoni|Barbina|Bavette|Bavettine|Fedelini|Perciatelli|Pillus|Rustiche|Sagne|Sagnette|Stringhetti|Mezzani|Mezze maniche|Mezze penne|Mezzi rigatoni|Pennoni|Penne lisce|Maccheroncini|Maccheroncelli|Chifferi|Chifferini|Elicoidali|Fagioloni|Fusilli napoletani|Marziani|Cencioni|Cascatelli|Creste di gallo|Cockscombs|Fiorentine|Fiori|Foglie d’ulivo|Olive leaves|Lanterne|Pipe|Pipe rigate|Pipette|Quadrefiore|Spirali|Spiralini|Tortiglie|Trottole|Corallini|Corallo|Conchigliette|Funghini|Grattini|Grattoni|Midolline|Occhi di pernice|Peperini|Puntine|Risi|Seme di melone|Semi di melone|Sorprese|Tubetti|Tubettini|Tubini|Tripolini|Egg drops|Casoncelli|Casunziei|Cjarsons|Occhi di lupo|Sacchettoni|Sacchetti|Mandilli|Testaroli|Lorighittas|Filindeu|Su filindeu|Umbricelli|Vincisgrassi|Tagliardi|Tajarin|Pansotti|Canule|Fettucce|Fettuccelle|Ballerine|Banane|Cresti|Dischi|Gramigna|Tufoli|Schiaffoni|Candele|Gnocchi di semola|Nuvole|Torchio|Torchietti|Rocchetti|Racchette|Biciclette|Ditaloni|Triangoli|Tortelli|Balanzoni|Scarpinocc|Marubini|Cappellacci|Doppio ravioli|Rombi|Bringoli|Paglia e fieno|Orzotto|Tarhana",
    nope: { 'Gnocchi': 'It’s a dumpling, so we’re leaving it out.', 'Noodles': 'Too general. Which noodles?', 'Pastina': 'That’s the whole family of tiny shapes. Name one of them.', 'Pesto': 'That’s the sauce.', 'Carbonara': 'That’s a dish. We want the shape.', 'Bolognese': 'That’s a dish. We want the shape.', 'Spaghetti bolognese': 'That’s a dish. We want the shape.', 'Fettuccine Alfredo': 'That’s a dish. We want the shape.', 'Mac and cheese': 'That’s a dish. We want the shape.', 'Egg noodles': 'Noodles, but not Italian pasta.', 'Udon': 'Noodles, but not Italian pasta.', 'Ramen': 'Noodles, but not Italian pasta.', 'Soba': 'Noodles, but not Italian pasta.', 'Couscous': 'Made from the same wheat, but not a shape.' }
  },
  {
    id: 'pixar', title: 'Pixar feature films', blurb: 'Full-length films made by Pixar and out by the end of 2026. No shorts or series.',
    layers: [
      { name: 'The Toy Story world', items: ['Toy Story|Toy Story 1', 'Toy Story 2', 'Toy Story 3', 'Toy Story 4', 'Toy Story 5', 'Lightyear|Buzz Lightyear'] },
      { name: 'Other follow-ups', items: ['Cars 2', 'Cars 3', 'Monsters University|Monsters Uni', 'Finding Dory|Dory', 'Incredibles 2', 'Inside Out 2'] },
      { name: 'Originals before 2010', items: ['A Bug’s Life', 'Monsters, Inc.|Monsters Incorporated', 'Finding Nemo|Nemo', 'The Incredibles|Incredibles 1', 'Cars', 'Ratatouille', 'WALL-E|Wall E', 'Up'] },
      { name: 'Originals of the 2010s', items: ['Brave', 'Inside Out', 'The Good Dinosaur', 'Coco'] },
      { name: 'Originals since 2020', items: ['Onward', 'Soul', 'Luca', 'Turning Red', 'Elemental', 'Elio', 'Hoppers'] }
    ],
    freeWhy: "Made by Pixar, but it’s a short, a series or not out yet.",
    free: "Luxo Jr|Tin Toy|Knick Knack|Geri’s Game|For the Birds|Boundin|One Man Band|Lifted|Presto|Partly Cloudy|Day and Night|La Luna|The Blue Umbrella|Lava|Sanjay’s Super Team|Piper|Lou|Bao|Float|Kitbull|Purl|Loop|Wind|Out|Burrow|22 vs Earth|Twenty Something|Nona|Self|Jack Jack Attack|Mater and the Ghostlight|Cars Toons|Mater’s Tall Tales|BURN-E|Dug’s Special Mission|Toy Story of Terror|Toy Story That Time Forgot|Small Fry|Hawaiian Vacation|Partysaurus Rex|Riley’s First Date|Lamp Life|Forky Asks a Question|Monsters at Work|Dug Days|Carl’s Date|Cars on the Road|Win or Lose|Dream Productions|Gatto|Incredibles 3|Coco 2|Monsters Inc 3|Buzz Lightyear of Star Command",
    nope: { 'Planes': 'Set in the Cars world, but made by Disneytoon.', 'Frozen': 'That’s Walt Disney Animation.', 'Moana': 'That’s Walt Disney Animation.', 'Encanto': 'That’s Walt Disney Animation.', 'Zootopia': 'That’s Walt Disney Animation.', 'Big Hero 6': 'That’s Walt Disney Animation.', 'Wreck-It Ralph': 'That’s Walt Disney Animation.', 'Shrek': 'That’s DreamWorks.', 'Antz': 'That’s DreamWorks. You want the other ant film.' }
  },
  {
    id: 'stationery', title: 'Things in a stationery shop', blurb: 'The essentials for writing, posting, sticking and filing. Extras are free guesses.', open: true,
    layers: [
      { name: 'Makes a mark', items: ['Pen|Biro|Rollerball|Fineliner|Felt pen|Quill|Pen refill|Ballpoint|Fountain pen|Gel pen|Ballpoint pen', 'Pencil|Colouring pencil|Coloured pencil|Colored pencil|Mechanical pencil|Propelling pencil|Pencil lead', 'Marker|Sharpie|Felt tip|Marker pen|Permanent marker|Whiteboard marker|Dry erase marker|Whiteboard pen|Felt tip pen', 'Highlighter|Highlighter pen', 'Crayon|Wax crayon', 'Chalk', 'Ink|Ink cartridge', 'Paint|Paintbrush|Paint set|Poster paint|Watercolour|Watercolor'] },
      { name: 'Paper you fill in', items: ['Notebook|Notepad|Pad|Legal pad|Memo pad|Reporters notebook|Composition book|Exercise book|Jotter|Writing pad|Journal', 'Diary|Planner|Agenda', 'Calendar|Wall planner', 'Index cards|Flash cards|Note cards', 'Printer paper|Paper|Copy paper|A4 paper|Writing paper|Letter paper|Lined paper|Coloured paper|Colored paper', 'Sketchbook|Sketchpad|Drawing pad', 'Address book'] },
      { name: 'For the post', items: ['Envelope', 'Greetings card|Greeting card|Card|Birthday card|Christmas card|Thank you card', 'Postcard', 'Stamp|Postage stamp', 'Wrapping paper|Gift wrap|Tissue paper|Gift bag|Ribbon', 'Label|Address label', 'Bubble wrap|Jiffy bag|Padded envelope'] },
      { name: 'Makes things stick', items: ['Glue|Glue stick|Paste|Adhesive|Pritt stick|PVA|PVA glue|Superglue', 'Sticky tape|Tape|Sellotape|Scotch tape|Masking tape|Double sided tape|Parcel tape|Packing tape|Tape dispenser|Washi tape', 'Sticky notes|Post it|Post it note', 'Stickers', 'Blu Tack|Sticky tack|White tack|Poster putty', 'Drawing pins|Thumbtack|Push pin|Pin'] },
      { name: 'Keeps paper together', items: ['Stapler|Staples|Staple gun|Staple remover', 'Paper clip', 'Binder clip|Bulldog clip', 'Rubber band|Elastic band', 'Ring binder|Binder|Lever arch file', 'Folder|File|Plastic wallet|Poly pocket|Punched pocket|Sheet protector|Plastic sleeve|Dividers|Filing box|Manila folder|Document wallet', 'Hole punch|Hole puncher', 'Clipboard'] },
      { name: 'Maths class', items: ['Ruler|Tape measure', 'Protractor', 'Compass|Compasses|Pair of compasses', 'Set square|Triangle|T square', 'Calculator', 'Graph paper|Tracing paper|Squared paper'] },
      { name: 'Corrects and cuts', items: ['Eraser|Rubber', 'Correction fluid|Tipp-Ex|White-out|Correction tape|Wite-Out', 'Pencil sharpener|Sharpener', 'Scissors', 'Craft knife|Scalpel|Stanley knife|Guillotine|Paper trimmer|Paper cutter|Paper knife|Letter opener|Box cutter'] },
      { name: 'Carries the rest', items: ['Pencil case', 'Pen pot|Pen holder|Desk tidy|Desk organiser|Desk organizer|Letter tray|In tray|Pencil holder|Pencil pot'] }
    ],
    freeWhy: "Plenty of shops sell it, but it isn’t one of our essentials.",
    free: "Laminator|Laminating pouches|Shredder|Whiteboard|Blackboard|Chalkboard|Pinboard|Corkboard|Noticeboard|Magnets|Fridge magnet|Bookmark|Sealing wax|Wax seal|Ink pad|Rubber stamp|Date stamp|Stamp pad|Stencil|Cardboard|Card stock|Mount board|Origami paper|Crepe paper|Carbon paper|Photo paper|Blotting paper|Photo album|Scrapbook|Photo frame|Picture frame|Sticker book|Colouring book|Coloring book|Comic|Glitter|Pipe cleaners|Pom poms|Googly eyes|Modelling clay|Plasticine|Play doh|Beads|Felt|Balloons|Bunting|Candles|Birthday candles|Party hats|Confetti|String|Twine|Name badge|Badge|Lanyard|Key ring|Keyring|USB stick|Memory stick|Batteries|Printer ink|Toner|Toner cartridge|Mouse mat|Mouse pad|Desk lamp|Lamp|Desk|Chair|Bin|Waste paper basket|Bag|School bag|Backpack|Satchel|Briefcase|Lunch box|Water bottle|Mug|Toys|Puzzle|Jigsaw|Board game|Playing cards|Map|Atlas|Globe|Dictionary|Magnifying glass|Hand sanitiser|Easel|Canvas|Palette|Pastels|Oil pastels|Charcoal|Desk mat|Desk pad|Blotter|Flip chart|Cash box|Receipt book|Invoice book|Ledger|Account book|Raffle tickets|Sweets|Chocolate|Treasury tags|Paper fasteners|Split pins|Brads|Velcro|Velcro dots|Magnetic tape|Glue gun|Clock|Stress ball|Cable ties|Luggage tag|Gift tag|Tags|Cardboard box|Box|Postal tube|Bookends|Book stand|Pencil grip|Pencil topper|Invitations|Certificates|Passport holder|Card holder|Wallet|Sewing kit|Slate|Abacus|Paperweight|Rolodex|Typewriter",
    nope: { 'Book': 'That’s the bookshop next door.', 'Magazine': 'That’s the newsagent.', 'Newspaper': 'That’s the newsagent.', 'Printer': 'Too big for our little shop. It does sell the paper.', 'Stationery': 'That’s the whole shop.' }
  },
  {
    id: 'shakespeare', title: 'Shakespeare’s plays', blurb: 'The usual 38 plays. Henry IV and Henry VI count once each, not once per part.',
    layers: [
      { name: 'English kings', items: ['!King John', '!Richard II|Richard 2|Richard the second', '!Richard III|Richard 3|Richard the third', '!Henry IV|Henry 4|Henry IV part 1|Henry IV part 2|Henry the fourth|1 Henry IV|2 Henry IV', '!Henry V|Henry 5|Henry the fifth', '!Henry VI|Henry 6|Henry VI part 1|Henry VI part 2|Henry VI part 3|Henry the sixth', '!Henry VIII|Henry 8|Henry the eighth|All is true'] },
      { name: 'Romans', items: ['Julius Caesar|Caesar', 'Antony and Cleopatra|Anthony and Cleopatra', 'Coriolanus', 'Titus Andronicus|Titus'] },
      { name: 'Other tragedies', items: ['Hamlet', 'Macbeth|The Scottish play', 'Othello', 'King Lear|Lear', 'Romeo and Juliet', 'Timon of Athens', 'Troilus and Cressida|Troilus and Cressid'] },
      { name: 'Comedies set in Italy', items: ['The Merchant of Venice', 'The Two Gentlemen of Verona|Two Gents', 'The Taming of the Shrew|The Shrew', 'Much Ado About Nothing|Much Ado'] },
      { name: 'Comedies set elsewhere', items: ['A Midsummer Night’s Dream|Midsummer', 'Twelfth Night|12th night|What you will', 'As You Like It', 'The Comedy of Errors', 'Love’s Labour’s Lost|Love’s Labor’s Lost', 'The Merry Wives of Windsor|Merry Wives', 'Measure for Measure', 'All’s Well That Ends Well|All’s Well'] },
      { name: 'The late plays', items: ['The Tempest', 'The Winter’s Tale', 'Cymbeline', 'Pericles|Pericles, Prince of Tyre', 'The Two Noble Kinsmen'] }
    ],
    freeWhy: "Shakespeare may have had a hand in it, but it isn’t one of the usual 38.",
    free: "Sir Thomas More|Thomas More|Double Falsehood|Arden of Faversham|Edmund Ironside|Sir John Oldcastle|Thomas Lord Cromwell|The London Prodigal|A Yorkshire Tragedy|The Puritan|Locrine|Mucedorus|Fair Em|The Merry Devil of Edmonton|The Birth of Merlin|Love’s Labour’s Won|The Spanish Tragedy|Vortigern and Rowena",
    nope: { 'Henry VII': 'He skipped that one.', 'Doctor Faustus': 'That’s Marlowe.', 'Volpone': 'That’s Ben Jonson.', 'Cardenio': 'It’s lost, so nobody can dig it up.', 'Edward III': 'Possibly part-Shakespeare, but not on our list.', 'Venus and Adonis': 'That’s a poem.', 'Henry': 'Which Henry?', 'Richard': 'Which Richard?' }
  },
  {
    id: 'orchestra', title: 'Instruments of the orchestra', blurb: 'What you’d expect at a modern symphony concert. Rare guests are free guesses.', open: true,
    layers: [
      { name: 'Strings', items: ['Violin|Fiddle', 'Viola', 'Cello|Violoncello', 'Double bass|Bass|Contrabass|Upright bass', 'Harp'] },
      { name: 'Woodwind', items: ['Flute', 'Piccolo', 'Oboe', 'Cor anglais|English horn', 'Clarinet|E flat clarinet', 'Bass clarinet', 'Bassoon', 'Contrabassoon|Double bassoon'] },
      { name: 'Brass', items: ['French horn|Horn', 'Trumpet', 'Trombone|Bass trombone', 'Tuba'] },
      { name: 'Struck, with a tune', items: ['Timpani|Kettledrum|Timps|Timpany', 'Xylophone', 'Glockenspiel|Orchestra bells', 'Marimba', 'Vibraphone|Vibes', 'Tubular bells|Bells|Chimes'] },
      { name: 'Struck, without a tune', items: ['Snare drum|Snare|Side drum', 'Bass drum', 'Cymbals|Crash cymbals|Suspended cymbal', 'Triangle', 'Tambourine', 'Gong|Tam-tam', 'Castanets', 'Wood block'] },
      { name: 'Keyboards', items: ['Piano|Grand piano', 'Celesta|Celeste', 'Organ|Pipe organ', 'Harpsichord'] }
    ],
    freeWhy: "A real guest now and then, but not a regular.",
    free: "Saxophone|Sax|Alto saxophone|Tenor saxophone|Soprano saxophone|Baritone saxophone|Alto flute|Bass flute|Cornet|Euphonium|Baritone horn|Wagner tuba|Flugelhorn|Flugel|Ophicleide|Serpent|Sackbut|Bugle|Post horn|Natural horn|Tenor horn|Piccolo trumpet|Cimbasso|Oboe d’amore|Basset horn|Basset clarinet|Bass oboe|Heckelphone|Contrabass clarinet|Recorder|Guitar|Classical guitar|Electric guitar|Bass guitar|Mandolin|Banjo|Lute|Theorbo|Viola da gamba|Viol|Viola d’amore|Zither|Cimbalom|Dulcimer|Accordion|Harmonica|Harmonium|Bagpipes|Pan pipes|Synthesizer|Synth|Keyboard|Electric piano|Fortepiano|Clavichord|Theremin|Ondes Martenot|Crotales|Antique cymbals|Finger cymbals|Maracas|Guiro|Whip|Slapstick|Ratchet|Rattle|Sleigh bells|Jingle bells|Cowbell|Handbells|Church bells|Bell tree|Wind chimes|Mark tree|Bongos|Congas|Tom toms|Tenor drum|Field drum|Drum kit|Drum set|Timbales|Temple blocks|Claves|Shaker|Cabasa|Vibraslap|Flexatone|Wind machine|Thunder sheet|Anvil|Hammer|Typewriter|Cannon|Whistle|Slide whistle|Siren|Steel drum|Steel pan|Rototoms|Tabla|Taiko|Djembe|Cajon|Bodhran|Hi hat|Ride cymbal|Agogo bells|Musical saw|Voice|Choir",
    nope: { 'Drum': 'Which drum? We want the specific one.', 'Conductor': 'Lovely thought, but not an instrument.', 'Percussion': 'That’s a whole section. Name something in it.' }
  },
  {
    id: 'elements', title: 'Elements with a one-letter symbol', blurb: 'H counts, He doesn’t. There are 14 in the periodic table.',
    layers: [
      { name: 'Gases', items: ['Hydrogen', 'Nitrogen', 'Oxygen', 'Fluorine|Flourine'] },
      { name: 'Solids that aren’t metals', items: ['Boron', 'Carbon', 'Phosphorus', 'Sulfur|Sulphur', 'Iodine'] },
      { name: 'Metals', items: ['Potassium', 'Vanadium', 'Yttrium', 'Tungsten|Wolfram', 'Uranium'] }
    ],
    nope: { 'Deuterium': 'It’s sometimes written D, but it’s a kind of hydrogen.', 'Tritium': 'It’s sometimes written T, but it’s a kind of hydrogen.', 'Helium': 'That’s He.', 'Chlorine': 'That’s Cl.', 'Sodium': 'That’s Na.', 'Calcium': 'That’s Ca.', 'Iron': 'That’s Fe.', 'Gold': 'That’s Au.', 'Silver': 'That’s Ag.', 'Zinc': 'That’s Zn.', 'Xenon': 'That’s Xe.', 'Neon': 'That’s Ne.', 'Argon': 'That’s Ar.', 'Lithium': 'That’s Li.', 'Bromine': 'That’s Br.' }
  },
  {
    id: 'sun', title: 'Common words that start with SUN', blurb: 'Everyday words. Rarer dictionary words are free guesses.', exact: true, open: true,
    layers: [
      { name: 'Light', items: ['Sunshine', 'Sunlight', 'Sunbeam|Sunray', 'Sunburst', 'Sunlit', 'Sunspot', 'Sunny|Sunnier|Sunniest'] },
      { name: 'Points in time', items: ['Sunrise', 'Sunset', 'Sunup', 'Sundown', 'Sunday'] },
      { name: 'Wear it or rub it in', items: ['Sunglasses|Sunglass|Sunnies', 'Sunhat|Sunbonnet', 'Sundress', 'Sunscreen|Suncream', 'Sunblock'] },
      { name: 'What it does to you', items: ['Sunburn|Sunburnt|Sunburned', 'Suntan|Suntanned', 'Sunstroke', 'Sunbathe|Sunbathing|Sunbather'] },
      { name: 'Built by people', items: ['Sunroof', 'Sunroom', 'Sundeck', 'Sundial', 'Sunbed', 'Sunlounger', 'Sunshade', 'Sunlamp'] },
      { name: 'Alive', items: ['Sunflower', 'Sunfish', 'Sunbird', 'Sundew'] },
      { name: 'Nothing to do with the sun', items: ['Sundae', 'Sundry|Sundries', 'Sunk', 'Sunken', 'Sung', 'Sunder'] }
    ],
    freeWhy: "In the dictionary, but too rare for our list.",
    free: "sunback|sunbake|sunbaking|sunbath|sunbathed|sunbeamed|sunbeamy|sunbeat|sunbeaten|sunbelt|sunberries|sunberry|sunblind|sunbonneted|sunbow|sunbright|sunburning|sunchoke|sundari|sunderable|sunderance|sundered|sunderer|sundering|sunderment|sundog|sundowned|sundowning|sundra|sundrenched|sundresses|sundri|sundrily|sundrops|sunfast|sunfishes|sungar|sungazer|sungazing|sunglow|sungrebe|suni|sunket|sunkie|sunland|sunlessly|sunlessness|sunlessnesses|sunlike|sunn|sunna|sunnah|sunned|sunnily|sunniness|sunninesses|sunning|sunporches|sunproof|sunrising|sunscald|sunscreening|sunseeker|sunsetting|sunshiny|sunspotted|sunstar|sunsuit|suntanning|suntrap|sunwise|sunworshipper",
    nope: { 'Sun': 'You need more letters than that.', 'Sunderland': 'No place names.', 'Sunni': 'No proper nouns, apart from one day of the week.', 'Sunless': 'A real word, just not on our list.', 'Sunward': 'A real word, just not on our list.', 'Sunstone': 'A real word, just not on our list.', 'Sunporch': 'A real word, just not on our list.', 'Sundowner': 'A real word, just not on our list.', 'Sunbaked': 'A real word, just not on our list.', 'Sunkissed': 'A real word, just not on our list.', 'Sunstruck': 'A real word, just not on our list.' }
  }
];
