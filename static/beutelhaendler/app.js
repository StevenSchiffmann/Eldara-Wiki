// Erzeugt von tools/beutelhaendler.py, nicht von Hand ändern.
'use strict';
/* global ITEMS, ICONS, SOURCES */

// ======================================================================= config
const TIERS = ['junk', 'common', 'uncommon', 'rare', 'veryrare', 'legendary', 'artifact'];
const TIER = {
  junk: { n: 'Müll', c: '#b0c3d9', g: ['#ffffff', '#9aaabb'] },
  common: { n: 'Gewöhnlich', c: '#5e98d9', g: ['#ffffff', '#5e98d9'] },
  uncommon: { n: 'Ungewöhnlich', c: '#4b69ff', g: ['#e8eeff', '#4b69ff'] },
  rare: { n: 'Selten', c: '#8847ff', g: ['#f1e8ff', '#8847ff'] },
  veryrare: { n: 'Sehr selten', c: '#d32ce6', g: ['#ffe8fd', '#d32ce6'] },
  legendary: { n: 'Legendär', c: '#eb4b4b', g: ['#fff0e0', '#eb4b4b'] },
  artifact: { n: 'Artefakt', c: '#ffd700', g: ['#fffbe0', '#d49b00'] },
  cursed: { n: 'Verflucht', c: '#62d633', g: ['#d8ffbf', '#2b7a12'] },
};

// Item filters for themed bags (name / type regex). Junk stays in a bag only if it matches the filter too.
const byType = rx => i => rx.test(i.t);
const byName = rx => i => rx.test(i.n);
const anyOf = (...fs) => i => fs.some(f => f(i));
const withJunk = f => i => (i.r === 'junk' && i.v <= 0.5) || f(i); // themed bag + a bit of generic junk
const junkMax = (max, f = () => true) => i => (i.r === 'junk' ? i.v <= max : true) && f(i);

const BAG_GROUPS = [
  { id: 'cheap', n: 'Für kleines Geld' },
  { id: 'theme', n: 'Themenbeutel' },
  { id: 'classic', n: 'Große Säcke' },
];

// Each bag: floor tier (the "usual" pull) + upper tiers with relative weights.
// The floor/upper split is solved at runtime so the expected value is `target` × price (× luck setting).
// Optional `filter` limits the item pool (tiers without items are dropped automatically).
const BAGS = [
  // ---------------------------------------------------------------- cheap
  {
    id: 'trinket', group: 'cheap', name: 'Trödeltüte', price: 1, icon: 'paper-bag-crumpled', color: '#8a7f6a',
    desc: 'Für eine Goldmünze: Krimskrams vom Grabbeltisch. Ganz selten ist doch etwas Magisches dabei.',
    floor: 'junk', upper: { common: 1, uncommon: 0.08 }, cursed: 0.08, target: 0.9, filter: junkMax(1),
  },
  {
    id: 'provisions', group: 'cheap', name: 'Proviantbeutel', price: 2, icon: 'roast-chicken', color: '#c58b4a',
    desc: 'Essen, Trinken und Lagerbedarf. Manchmal ein verzauberter Krug.',
    floor: 'junk', upper: { common: 1, uncommon: 0.08 }, cursed: 0.04, target: 0.9,
    filter: junkMax(2, anyOf(byType(/^(Food|Adventuring Gear)/i),
      byName(/\brations?\b|food|bread|cheese|\bale\b|wine|tankard|feast|cook|spice|honey|apple|meat|fish|\bmug|flask|waterskin|pot\b|kettle|cauldron|candle|tinder|bedroll|blanket|\btents?\b|soap/i))),
  },
  {
    id: 'pocket', group: 'cheap', name: 'Taschendieb-Beute', price: 3, icon: 'lockpicks', color: '#9c8f6b',
    desc: 'Was so in fremden Taschen steckt: Münzen, Schlüssel, Liebesbriefe, Würfel.',
    floor: 'junk', upper: { common: 1, uncommon: 0.1, rare: 0.006 }, cursed: 0.06, target: 0.9,
    filter: junkMax(5, anyOf(byType(/^(Trinket|Currency|Gaming|Paper|Curiosity|Toy)/i),
      byName(/coin|\bkeys?\b|\bring\b|purse|pouch|lockpick|dice|\bdie\b|cards?\b|charm|locket|brooch|\bgem|button|letter|\bmap|\bcomb\b|mirror|whistle|token|figurine/i))),
  },
  {
    id: 'beggar', group: 'cheap', name: 'Bettlersäckchen', price: 10, icon: 'paper-bag-folded', color: '#9a8c6e',
    desc: 'Ein fleckiger Jutebeutel. Meistens Trödel – aber manchmal glitzert etwas.',
    floor: 'junk', upper: { common: 1, uncommon: 0.18, rare: 0.02 }, cursed: 0.06, target: 0.92,
  },
  {
    id: 'gear', group: 'cheap', name: 'Ausrüstungskiste', price: 15, icon: 'toolbox', color: '#7f8c99',
    desc: 'Nur ganz normale Ausrüstung: Werkzeug, Waffen, Rüstung, Lagerbedarf. Keine Magie, kein Fluch.',
    floor: 'junk', upper: { common: 1, uncommon: 0.25, rare: 0.04 }, cursed: 0, target: 0.92,
    filter: i => i.s === 'srd-gear',
  },
  {
    id: 'apprentice', group: 'cheap', name: 'Lehrlingsbeutel', price: 25, icon: 'spell-book', color: '#6f8fd9',
    desc: 'Übungsmaterial für junge Magier: Tränke, Schriftrollen, Tinte, angekokelte Bücher.',
    floor: 'junk', upper: { common: 1, uncommon: 0.15, rare: 0.01 }, cursed: 0.04, target: 0.92,
    filter: anyOf(byType(/^(Potion|Scroll|Wand|Paper)/i),
      byName(/scroll|potion|book|tome|\bink|quill|candle|\bwand\b|spell|arcane|parchment|paper|component|focus|crystal|\borb/i)),
  },
  {
    id: 'adventurer', group: 'cheap', name: 'Abenteurerbeutel', price: 75, icon: 'swap-bag', color: '#5e98d9',
    desc: 'Was andere Abenteurer so zurückgelassen haben. Viel Ausrüstung, ein bisschen Magie.',
    floor: 'junk', upper: { common: 1, uncommon: 0.4, rare: 0.06, veryrare: 0.004 }, cursed: 0.05, target: 0.93,
  },
  // ---------------------------------------------------------------- themed
  {
    id: 'healer', group: 'theme', name: 'Heilerbeutel', price: 50, icon: 'health-potion', color: '#e45a5a',
    desc: 'Verbände, Kräuter, Heiltränke. Für die Gruppe, die immer zu wenig davon hat.',
    floor: 'junk', upper: { common: 1, uncommon: 0.4, rare: 0.06, veryrare: 0.006, legendary: 0.0004 }, cursed: 0.03, target: 0.93,
    filter: withJunk(byName(/heal|cure|restor|life|health|vital|regenerat|salve|bandage|herb|antitoxin|mending|periapt|healer|medic|surgeon|balm|ointment|remedy|tonic/i)),
  },
  {
    id: 'potions', group: 'theme', name: 'Alchemistenkoffer', price: 60, icon: 'bubbling-flask', color: '#3fc1a0',
    desc: 'Klirrende Fläschchen aller Farben. Einige davon sollte man lieber nicht trinken.',
    floor: 'junk', upper: { common: 1, uncommon: 0.35, rare: 0.06, veryrare: 0.006, legendary: 0.0004 }, cursed: 0.05, target: 0.93,
    filter: withJunk(anyOf(byType(/^Potion/i), byName(/potion|elixir|philter|oil of|draught|vial|flask|bottle|alchemist|antitoxin|acid|poison|brew|tonic/i))),
  },
  {
    id: 'scrolls', group: 'theme', name: 'Schriftrollenköcher', price: 120, icon: 'tied-scroll', color: '#d9c38a',
    desc: 'Schriftrollen, Bücher, Karten und Notizen – manche davon voller Zauber.',
    floor: 'junk', upper: { common: 1, uncommon: 0.4, rare: 0.07, veryrare: 0.008, legendary: 0.0005 }, cursed: 0.05, target: 0.93,
    filter: anyOf(byType(/^(Scroll|Paper)/i), byName(/scroll|book|tome|manual|grimoire|codex|libram|\bmap\b|letter|page|\bink|quill|parchment|paper|chronicle|lexicon|journal|atlas/i)),
  },
  {
    id: 'weapons', group: 'theme', name: 'Waffenkiste', price: 150, icon: 'crossed-swords', color: '#c0603a',
    desc: 'Klingen, Äxte, Bögen und Munition. Von rostig bis legendär.',
    floor: 'junk', upper: { common: 1, uncommon: 0.6, rare: 0.1, veryrare: 0.01, legendary: 0.0006 }, cursed: 0.05, target: 0.93,
    filter: byType(/^(Weapon|Ammunition|Dagger)/i),
  },
  {
    id: 'armor', group: 'theme', name: 'Rüstungssack', price: 200, icon: 'breastplate', color: '#8aa0b8',
    desc: 'Rüstungen und Schilde – vom Lederwams bis zur Drachenschuppe.',
    floor: 'junk', upper: { common: 1, uncommon: 0.6, rare: 0.12, veryrare: 0.012, legendary: 0.0008 }, cursed: 0.05, target: 0.93,
    filter: byType(/^Armor/i),
  },
  {
    id: 'bard', group: 'theme', name: 'Bardenbeutel', price: 200, icon: 'lyre', color: '#e07ab0',
    desc: 'Instrumente, Masken, Kostüme und alles, was eine gute Geschichte braucht.',
    floor: 'junk', upper: { common: 1, uncommon: 0.4, rare: 0.07, veryrare: 0.008, legendary: 0.0005 }, cursed: 0.05, target: 0.93,
    filter: byName(/lute|harp|lyre|flute|pipes?\b|drum|fiddle|instrument|guitar|mandolin|bagpipe|bandore|cittern|(?<!t)horn(?!et)|song|music|bard|stage|mask|ballad|perform|danc|fashion|\bhat\b|ocarina|bell|whistle|chime|costume|disguise|lyric|\bverse|melod|\btune/i),
  },
  {
    id: 'rogue', group: 'theme', name: 'Schurkenbeutel', price: 250, icon: 'cloak-dagger', color: '#6d6d8a',
    desc: 'Dolche, Dietriche, Umhänge und Gifte. Am besten nicht fragen, woher.',
    floor: 'junk', upper: { common: 1, uncommon: 0.4, rare: 0.07, veryrare: 0.008, legendary: 0.0005 }, cursed: 0.06, target: 0.93,
    filter: byName(/dagger|knife|cloak|shadow|thie|\block|\bkey\b|boots|gloves|mask|dust|poison|silent|stealth|(?<!k)night|invisib|disguise|\brope|grappl|caltrop|ball bearing|whisper|spy|smoke|vanish|assassin|rogue|razor|garrote|sneak/i),
  },
  {
    id: 'sea', group: 'theme', name: 'Seemannskiste', price: 300, icon: 'anchor', color: '#2f8fbf',
    desc: 'Salzverkrustet und nach Fisch riechend. Schätze von Schiffen und aus der Tiefe.',
    floor: 'junk', upper: { common: 1, uncommon: 0.4, rare: 0.07, veryrare: 0.008, legendary: 0.0005 }, cursed: 0.06, target: 0.93,
    filter: byName(/\bsea|(?<!er|end|dom|or|wor|hard)ship|water|wave|trident|fish|tide|coral|kraken|pearl|anchor|storm|sail|ocean|drown|marine|mariner|\bnet\b|harpoon|captain|pirate|whale|shark|swim|diving|nautil|figurehead|boat|deep|shell|bottle/i),
  },
  {
    id: 'druid', group: 'theme', name: 'Druidenbündel', price: 250, icon: 'oak-leaf', color: '#4caf50',
    desc: 'Samen, Federn, Knochen und Geschenke des Waldes.',
    floor: 'junk', upper: { common: 1, uncommon: 0.4, rare: 0.07, veryrare: 0.008, legendary: 0.0005 }, cursed: 0.05, target: 0.93,
    filter: byName(/plant|tree|leaf|seed|bean|flower|thorn|\broot|\bvine|beast|wolf|\bbear(?!e|i)|moon|druid|\boak|wood|forest|nature|feather|fur\b|claw|animal|bird|\bowl|raven|serpent|snake|spider|\bbees?\b|honey|herb|mushroom|ranger|sylvan|antler|\bstag\b|hawk|eagle|toad|frog/i),
  },
  {
    id: 'jewelry', group: 'theme', name: 'Schmuckschatulle', price: 400, icon: 'ring-box', color: '#c08cff',
    desc: 'Ringe, Amulette, Kronen und Edelsteine. Glänzt fast immer.',
    floor: 'uncommon', upper: { rare: 1, veryrare: 0.12, legendary: 0.008, artifact: 0.0003 }, cursed: 0.05, target: 0.94,
    filter: anyOf(byType(/^Ring/i), byName(/\bring\b|amulet|necklace|periapt|medallion|pendant|brooch|crown|circlet|tiara|diadem|earring|bracelet|locket|\bgem|jewel|pearl|ruby|sapphire|emerald|diamond|ioun|scarab|torc|talisman/i)),
  },
  {
    id: 'holy', group: 'theme', name: 'Reliquienschrein', price: 500, icon: 'holy-grail', color: '#ffe08a',
    desc: 'Geweihte Gegenstände aus Tempeln und Klöstern. Strahlt sanft.',
    floor: 'uncommon', upper: { rare: 1, veryrare: 0.12, legendary: 0.008, artifact: 0.0003 }, cursed: 0.03, target: 0.94,
    filter: byName(/holy|divine|sacred|bless|angel|\bsun|radiant|celestial|prayer|temple|saint|relic|halo|avenger|defender|faith|\bgod|cleric|paladin|devout|healing|restoration|light(?!n)|exalted|dawn|heaven|pure/i),
  },
  {
    id: 'dwarf', group: 'theme', name: 'Zwergenschmiede', price: 500, icon: 'dwarf-helmet', color: '#b8733a',
    desc: 'Hämmer, Äxte, Rüstungen und Runensteine aus den Tiefen der Berge.',
    floor: 'uncommon', upper: { rare: 1, veryrare: 0.12, legendary: 0.008, artifact: 0.0003 }, cursed: 0.04, target: 0.94,
    filter: byName(/dwar|forge|hammer|\baxe|anvil|stone|mountain|mithral|adamantine|\biron|steel|tankard|beard|\bpick|\bmine|rune|giant|\bmaul|(?<!lock)smith|\bore\b/i),
  },
  {
    id: 'elf', group: 'theme', name: 'Elfenkiste', price: 500, icon: 'elf-helmet', color: '#7ee0c3',
    desc: 'Feine Arbeit aus dem Feywild und den alten Wäldern.',
    floor: 'uncommon', upper: { rare: 1, veryrare: 0.12, legendary: 0.008, artifact: 0.0003 }, cursed: 0.04, target: 0.94,
    filter: byName(/\belf|elven|fey\b|moon|\bstar|silver|fairy|faerie|glamour|pixie|sylvan|\bbow\b|longbow|arrow|leaf|cloak|dream|\bmist(?!l)|twilight|dawn|song|feywild/i),
  },
  {
    id: 'elemental', group: 'theme', name: 'Elementarbeutel', price: 600, icon: 'unstable-orb', color: '#ff7b2e',
    desc: 'Feuer, Eis, Sturm und Erde – eingefangen in Gegenständen.',
    floor: 'uncommon', upper: { rare: 1, veryrare: 0.12, legendary: 0.008, artifact: 0.0003 }, cursed: 0.04, target: 0.94,
    filter: byName(/fire|flame|frost|\bice|cold|storm|lightning|thunder|elemental|earth|\bair\b|wind(?!ow)|lava|\bember|burn|blaze|snow|winter|volcan|inferno|spark|magma|tempest|efreet|djinn|salamander/i),
  },
  {
    id: 'necro', group: 'theme', name: 'Nekromantensack', price: 700, icon: 'death-skull', color: '#9b6ad6',
    desc: 'Knochen, Seelen und dunkle Magie. Deutlich mehr Flüche als üblich.',
    floor: 'uncommon', upper: { rare: 1, veryrare: 0.12, legendary: 0.008, artifact: 0.0003 }, cursed: 0.2, target: 0.94,
    filter: anyOf(i => i.c, byName(/skull|bone|death|grave|soul|undead|necro|blood|shadow|lich|vampir|corpse|ghost|spirit|tomb|crypt|dread|(?<!k)night|dark|doom|curse|black|grim|reaper|hunger|\bash|zombie|wraith|vile/i)),
  },
  {
    id: 'staves', group: 'theme', name: 'Zauberstabbündel', price: 800, icon: 'wizard-staff', color: '#a070ff',
    desc: 'Zauberstäbe, Stäbe und Zepter. Vorsicht beim Auspacken.',
    floor: 'uncommon', upper: { rare: 1, veryrare: 0.12, legendary: 0.008, artifact: 0.0003 }, cursed: 0.05, target: 0.94,
    filter: anyOf(byType(/^(Wand|Staff|Rod)/i), byName(/\b(wand|staff|rod|scepter|sceptre)\b/i)),
  },
  // ---------------------------------------------------------------- big
  {
    id: 'merchant', group: 'classic', name: 'Händlersack', price: 300, icon: 'knapsack', color: '#4b69ff',
    desc: 'Solide Ware vom Markt. Fast immer etwas Magisches drin.',
    floor: 'common', upper: { uncommon: 1, rare: 0.22, veryrare: 0.025, legendary: 0.0012 }, cursed: 0.05, target: 0.94,
  },
  {
    id: 'cursed', group: 'classic', name: 'Verfluchter Sack', price: 666, icon: 'skull-in-jar', color: '#62d633', cursedBag: true,
    desc: 'Er flüstert. Fast die Hälfte aller Gegenstände darin ist verflucht – der Rest ist dafür oft ein Jackpot.',
    floor: 'common', upper: { uncommon: 1, rare: 0.45, veryrare: 0.07, legendary: 0.006, artifact: 0.0004 }, cursed: 0.45, target: 0.97,
  },
  {
    id: 'mage', group: 'classic', name: 'Zauberwirkerbeutel', price: 1500, icon: 'shoulder-bag', color: '#8847ff',
    desc: 'Aus dem Nachlass eines verschwundenen Magiers. Es knistert, wenn man ihn schüttelt.',
    floor: 'uncommon', upper: { rare: 1, veryrare: 0.12, legendary: 0.006 }, cursed: 0.05, target: 0.95,
  },
  {
    id: 'noble', group: 'classic', name: 'Adelsschatulle', price: 8000, icon: 'locked-chest', color: '#d32ce6',
    desc: 'Aus einem Adelshaus „geborgen“. Fragen Sie nicht, wie.',
    floor: 'rare', upper: { veryrare: 1, legendary: 0.08, artifact: 0.002 }, cursed: 0.05, target: 0.95,
  },
  {
    id: 'dragon', group: 'classic', name: 'Drachenhort-Sack', price: 40000, icon: 'dragon-head', color: '#eb4b4b',
    desc: 'Direkt aus dem Hort eines alten Roten Drachen. Riecht verbrannt.',
    floor: 'rare', upper: { veryrare: 1, legendary: 0.3, artifact: 0.012 }, cursed: 0.05, target: 0.95,
  },
  {
    id: 'divine', group: 'classic', name: 'Götterbeutel', price: 100000, icon: 'jewel-crown', color: '#ffd700',
    desc: 'Ein Beutel aus Sternenstoff. Selbst Zebulon fasst ihn nur mit Handschuhen an.',
    floor: 'veryrare', upper: { legendary: 1, artifact: 0.12 }, cursed: 0.05, target: 0.96,
  },
];

const MERCHANT_LINES = [
  '„Treten Sie näher! Jeder Sack ein Abenteuer, jeder Fluch eine Geschichte!“',
  '„Rückgabe? Ha! Was im Sack ist, bleibt bei Ihnen.“',
  '„Dieser Sack hat gestern einen Zwerg zum Weinen gebracht. Vor Freude! … Glaube ich.“',
  '„Verflucht? Nein, nein. Das nennt man ‚Charakter‘.“',
  '„Gold rein, Glück raus. So einfach ist das.“',
  '„Mein letzter Kunde hat ein Artefakt gezogen. Oder war es ein Socken? Egal.“',
  '„Ich kaufe auch zurück! Zu fairen Preisen. Meistens.“',
  '„Psst … der Götterbeutel. Nur für echte Helden. Oder reiche.“',
];
const WIN_LINES = {
  junk: ['„Ah. Nun. Auch Müll hat seinen Platz in der Welt.“', '„Kopf hoch, der nächste wird besser!“', '„Das … das ist ein Socken, ja.“'],
  common: ['„Solide Ware! Nicht schlecht.“', '„Brauchbar! Ehrlich verdientes Glück.“'],
  uncommon: ['„Oho, da glitzert was!“', '„Gute Wahl, gute Ziehung!“'],
  rare: ['„Bei meinem Bart – ein seltenes Stück!“', '„Das hätte ich selbst behalten sollen …“'],
  veryrare: ['„WAS?! Das ist mehr wert als mein Karren!“', '„Die Götter lächeln Ihnen zu!“'],
  legendary: ['„LEGENDÄR! Darüber werden Barden singen!“', '„Ich … ich brauche einen Moment.“'],
  artifact: ['„Ein ARTEFAKT?! Ich schließe den Laden. Für immer.“', '„Das … sollte gar nicht in dem Sack sein.“'],
  cursed: ['„Ach je. Das … das war nicht für Sie bestimmt.“', '„Ich hab doch gesagt, er flüstert.“', '„Keine Rückgabe! Besonders nicht bei DEM.“'],
};

// ======================================================================= utils
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const rnd = () => (crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296);
const choice = a => a[Math.floor(rnd() * a.length)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtInt = n => Math.round(n).toLocaleString('de-DE');

// exact to the copper, because this is what gets paid out at the table
function fmtMoney(v) {
  const cp = Math.round(v * 100);
  if (!cp) return 'wertlos';
  const gm = Math.floor(cp / 100), sm = Math.floor(cp % 100 / 10), km = cp % 10;
  return [gm && `${fmtInt(gm)} GM`, sm && `${sm} SM`, km && `${km} KM`].filter(Boolean).join(' ');
}
function fmtShort(v) {
  if (v >= 1e6) return (v / 1e6).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' Mio';
  if (v >= 10000) return fmtInt(v / 1000) + 'k GM';
  return fmtMoney(v);
}
function tierOf(item) { return item.c ? 'cursed' : item.r; }
function colorOf(item) { return TIER[tierOf(item)].c; }

function iconSvg(name, gradId, cls = '') {
  const paths = ICONS[name] || ICONS['magic-swirl'] || [];
  return `<svg class="${cls}" viewBox="0 0 512 512" aria-hidden="true">${paths.map(d => `<path fill="url(#${gradId})" d="${d}"/>`).join('')}</svg>`;
}
function itemSvg(item) { return iconSvg(item.i, 'g-' + tierOf(item)); }

function setupGradients() {
  let html = '';
  for (const [k, t] of Object.entries(TIER)) {
    html += `<linearGradient id="g-${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.g[0]}"/><stop offset="1" stop-color="${t.g[1]}"/></linearGradient>`;
  }
  html += `<linearGradient id="g-goldbag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset="1" stop-color="#c8891c"/></linearGradient>`;
  for (const b of BAGS) {
    html += `<linearGradient id="g-bag-${b.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="${b.color}"/></linearGradient>`;
  }
  $('#grad-defs').innerHTML = html;
}

const TYPE_DE = [
  [/^wondrous item/i, 'Wundersamer Gegenstand'], [/^weapon/i, 'Waffe'], [/^armor/i, 'Rüstung'], [/^potion/i, 'Trank'],
  [/^ring/i, 'Ring'], [/^rod/i, 'Zepter'], [/^staff/i, 'Stab'], [/^wand/i, 'Zauberstab'], [/^scroll/i, 'Schriftrolle'],
  [/^ammunition/i, 'Munition'], [/^adventuring gear/i, 'Abenteuerausrüstung'], [/^tools/i, 'Werkzeug'],
  [/^food/i, 'Essen'], [/^trinket/i, 'Krimskrams'], [/^clothing/i, 'Kleidung'], [/^paper/i, 'Papierkram'],
  [/^curiosity/i, 'Kuriosität'], [/^creature/i, 'Kreatur'], [/^toy/i, 'Spielzeug'], [/^currency/i, 'Währung'],
  [/^gaming set/i, 'Spielset'],
];
function typeDe(t) {
  for (const [rx, de] of TYPE_DE) if (rx.test(t)) return t.replace(rx, de);
  return t;
}
function attuneDe(a) {
  if (!a) return '';
  const m = a.match(/requires attunement(?: by (.*))?/i);
  if (!m) return a;
  return 'Einstimmung erforderlich' + (m[1] ? ` (${m[1]})` : '');
}

// mini markdown: paragraphs, lists, tables, headings, bold, italic
function md(src) {
  const inline = s => esc(s)
    .replace(/\\\*/g, '&#42;')
    .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^\w*])\*(?!\s)(.+?)\*(?!\w)/g, '$1<em>$2</em>')
    .replace(/(^|[^\w])_(?!\s)(.+?)_(?!\w)/g, '$1<em>$2</em>');
  const lines = String(src || '').split('\n');
  let out = '', para = [], list = [], table = [];
  const flushP = () => { if (para.length) { out += `<p>${inline(para.join(' '))}</p>`; para = []; } };
  const flushL = () => { if (list.length) { out += `<ul>${list.map(l => `<li>${inline(l)}</li>`).join('')}</ul>`; list = []; } };
  const flushT = () => {
    if (!table.length) return;
    const rows = table.filter(r => !/^\|?\s*:?-{2,}/.test(r)).map(r => r.replace(/^\||\|$/g, '').split('|').map(c => c.trim()));
    out += '<table>' + rows.map((r, i) => '<tr>' + r.map(c => i === 0 ? `<th>${inline(c)}</th>` : `<td>${inline(c)}</td>`).join('') + '</tr>').join('') + '</table>';
    table = [];
  };
  for (const raw of lines) {
    const l = raw.trim();
    if (!l) { flushP(); flushL(); flushT(); continue; }
    if (l.startsWith('|')) { flushP(); flushL(); table.push(l); continue; }
    flushT();
    if (/^[*-]\s+/.test(l)) { flushP(); list.push(l.replace(/^[*-]\s+/, '')); continue; }
    flushL();
    const h = l.match(/^#{1,6}\s+(.*)/);
    if (h) { flushP(); out += `<h4>${inline(h[1])}</h4>`; continue; }
    para.push(l);
  }
  flushP(); flushL(); flushT();
  return out;
}

// ======================================================================= state
const STORE = 'dnd-beutelhaendler-v1';
let S = load();
function newPlayer(name) { return { id: uid(), name, inv: [] }; }
// Reads a stored or imported save. Returns null if it is not one; fills gaps so the rest of the app can rely on the shape.
function parseSave(text) {
  let s;
  try { s = JSON.parse(text); } catch (e) { return null; }
  if (!Array.isArray(s?.players) || !s.players.length) return null;
  const key = x => String(x ?? '').replace(/\W/g, ''); // ids end up in HTML attributes
  return {
    players: s.players.map(p => ({
      id: key(p?.id) || uid(), name: String(p?.name || 'Spieler').slice(0, 40),
      inv: (Array.isArray(p?.inv) ? p.inv : []).filter(e => e?.n || e?.id != null)
        .map(e => ({ u: key(e.u) || uid(), id: e.id, n: e.n, ts: Number(e.ts) || 0, bag: e.bag })),
    })),
    current: key(s.current), sound: s.sound !== false, fast: !!s.fast, luck: Number(s.luck) || 1,
  };
}
function load() {
  let text = null;
  try { text = beutelLesen(); } catch (e) { /* storage blocked */ }
  const saved = parseSave(text);
  if (text && !saved) try { localStorage.setItem(STORE + '-defekt', text); } catch (e) { /* keep an unreadable save for rescue */ }
  return saved || { players: [newPlayer('Spieler 1')], current: '', sound: true, fast: false, luck: 1 };
}
let saveFailed = false;
function save() {
  try { beutelSchreiben(JSON.stringify(S)); saveFailed = false; } catch (e) {
    if (!saveFailed) toast('Achtung: Der Browser speichert nichts. Das Inventar geht beim Schließen verloren!');
    saveFailed = true;
  }
}
function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }
function player() {
  let p = S.players.find(x => x.id === S.current);
  if (!p) { p = S.players[0]; S.current = p.id; }
  return p;
}
const BY_ID = new Map(ITEMS.map(i => [i.id, i]));
const BY_NAME = new Map(ITEMS.map(i => [i.n, i]));
function invItem(e) { return BY_NAME.get(e.n) || (e.n ? null : BY_ID.get(e.id)); }
function owned(p) { return p.inv.map(e => ({ e, i: invItem(e) })).filter(x => x.i); }

// ======================================================================= odds model
function mean(arr) { return arr.length ? arr.reduce((s, i) => s + i.v, 0) / arr.length : 0; }
function bagModel(bag) {
  if (bag._m) return bag._m;
  const f = bag.filter || (() => true);
  const normal = {}, cursed = {}, m = {}, cr = {};
  for (const t of [bag.floor, ...Object.keys(bag.upper)]) {
    normal[t] = ITEMS.filter(i => i.r === t && !i.c && f(i));
    cursed[t] = ITEMS.filter(i => i.r === t && i.c && f(i));
  }
  // drop tiers this bag has no regular items for
  const MIN_POOL = 3; // tiers with fewer items would repeat the same few things all the time
  let tiers = [bag.floor, ...Object.keys(bag.upper)].filter(t => normal[t].length >= MIN_POOL);
  if (!tiers.length) tiers = [bag.floor, ...Object.keys(bag.upper)].filter(t => normal[t].length);
  const floor = tiers[0], upper = tiers.slice(1);
  for (const t of tiers) {
    // no cursed item of this tier in the theme? fall back to the nearest lower tier that has one
    for (let k = TIERS.indexOf(t) - 1; !cursed[t].length && k >= 0; k--) {
      cursed[t] = ITEMS.filter(i => i.r === TIERS[k] && i.c && f(i));
    }
    cr[t] = cursed[t].length ? bag.cursed : 0;
    m[t] = (1 - cr[t]) * mean(normal[t]) + cr[t] * mean(cursed[t]);
  }
  const target = bag.price * bag.target * (S.luck || 1);
  // split of the upper tiers; tilt > 1 favours the better ones (each tier by one more factor)
  const split = tilt => {
    const w = upper.map((t, i) => bag.upper[t] * tilt ** i), W = w.reduce((s, x) => s + x, 0);
    return { w: w.map(x => x / W), v: w.reduce((s, x, i) => s + x / W * m[upper[i]], 0) };
  };
  const MAX_Q = 0.95; // the floor tier never disappears completely
  let up = split(1);
  if (upper.length && m[floor] + MAX_Q * (up.v - m[floor]) < target) {
    // generous luck setting: fewer floor items alone cannot reach the target, so shift towards the better tiers
    let lo = 1, hi = 1000;
    for (let i = 0; i < 50; i++) {
      const mid = Math.sqrt(lo * hi);
      if (m[floor] + MAX_Q * (split(mid).v - m[floor]) < target) lo = mid; else hi = mid;
    }
    up = split(hi);
  }
  const q = upper.length ? Math.min(MAX_Q, Math.max(0.0005, (target - m[floor]) / (up.v - m[floor]))) : 0;
  const p = { [floor]: 1 - q };
  upper.forEach((t, i) => { p[t] = q * up.w[i]; });
  const ev = tiers.reduce((s, t) => s + p[t] * m[t], 0);
  const cursedChance = tiers.reduce((s, t) => s + p[t] * cr[t], 0);
  const share = pool => (pool.length ? pool.filter(i => i.v >= bag.price).length / pool.length : 0);
  const winChance = tiers.reduce((s, t) => s + p[t] * ((1 - cr[t]) * share(normal[t]) + cr[t] * share(cursed[t])), 0);
  bag._m = { tiers, p, cr, normal, cursed, ev, cursedChance, winChance };
  return bag._m;
}
function roll(bag) {
  const M = bagModel(bag);
  let x = rnd(), tier = M.tiers[0];
  for (const t of M.tiers) { if (x < M.p[t]) { tier = t; break; } x -= M.p[t]; }
  const pool = (rnd() < M.cr[tier]) ? M.cursed[tier] : M.normal[tier];
  return choice(pool.length ? pool : M.normal[tier]);
}
function rollTierUp(bag, item) {
  // for near-miss fillers: something from a higher tier than the winner
  const M = bagModel(bag);
  const higher = M.tiers.filter(t => TIERS.indexOf(t) > TIERS.indexOf(item.r) && M.normal[t].length);
  if (!higher.length) return roll(bag);
  return choice(M.normal[higher[0]]);
}

// ======================================================================= sound
let AC = null;
function ac() {
  if (!S.sound) return null;
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
function tone(freq, start, dur, type = 'sine', vol = 0.15, slideTo = null) {
  const a = ac(); if (!a) return;
  const t0 = a.currentTime + start;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination);
  o.start(t0); o.stop(t0 + dur + 0.05);
}
function noise(start, dur, vol = 0.1, filterFreq = 1200) {
  const a = ac(); if (!a) return;
  const t0 = a.currentTime + start;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filterFreq;
  const g = a.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t0);
}
const SFX = {
  tick() { tone(1500 + rnd() * 300, 0, 0.035, 'square', 0.05); },
  open() { noise(0, 0.5, 0.25, 700); tone(220, 0, 0.3, 'triangle', 0.08, 440); },
  coin() { tone(1318, 0, 0.12, 'sine', 0.12); tone(1760, 0.08, 0.22, 'sine', 0.12); },
  reveal(t) {
    const N = { junk: [196], common: [392, 523], uncommon: [392, 523, 659], rare: [440, 554, 659, 880],
      veryrare: [523, 659, 784, 1046, 1318], legendary: [523, 659, 784, 1046, 1318, 1568],
      artifact: [392, 523, 659, 784, 1046, 1318, 1568, 2093] }[t];
    if (t === 'cursed') {
      tone(110, 0, 1.6, 'sawtooth', 0.12, 55); tone(116, 0, 1.6, 'sawtooth', 0.1, 52);
      tone(233, 0.2, 1.2, 'square', 0.04, 110); noise(0, 1.2, 0.2, 300);
      return;
    }
    if (t === 'junk') { tone(196, 0, 0.35, 'triangle', 0.15, 98); tone(147, 0.25, 0.5, 'triangle', 0.12, 73); return; }
    N.forEach((f, i) => tone(f, i * 0.09, 0.5 + i * 0.05, 'triangle', 0.12));
    if (TIERS.indexOf(t) >= TIERS.indexOf('veryrare')) {
      N.forEach(f => tone(f * 2, N.length * 0.09, 1.4, 'sine', 0.05));
      noise(N.length * 0.09, 1.2, 0.06, 6000);
    }
  },
};

// ======================================================================= rendering helpers
const BTN = 'role="button" tabindex="0"'; // clickable non-buttons: reachable by keyboard, see keydown handler
function cardHtml(item, { name = false, value = false, extra = '', kept = false } = {}) {
  const t = tierOf(item);
  return `<div class="card ${item.c ? 'cursed' : ''}" style="--c:${TIER[t].c}" data-id="${item.id}" ${extra}>
    ${item.c ? `<span class="card-curse" title="Verflucht">${iconSvg('death-skull', 'g-cursed', 'curse-ic')}</span>` : ''}
    ${kept ? '<span class="card-kept" title="Im Inventar">✓</span>' : ''}
    ${value ? `<span class="card-val">${fmtShort(item.v)}</span>` : ''}
    ${itemSvg(item)}
    ${name ? `<div class="card-name">${esc(item.n)}</div>` : ''}
  </div>`;
}
function detailHtml(item, actions = '') {
  const t = tierOf(item);
  const src = SOURCES[item.s] || item.s;
  return `<div class="detail" style="--c:${TIER[t].c}">
    <div class="detail-head">
      <div class="thumb">${itemSvg(item)}</div>
      <div>
        <div class="detail-name">${esc(item.n)}</div>
        <div class="badges">
          <span class="badge tier" style="--c:${TIER[item.r].c}">${TIER[item.r].n}</span>
          ${item.c ? `<span class="badge curse">${iconSvg('death-skull', 'g-cursed', 'curse-ic')} Verflucht</span>` : ''}
          <span class="badge value">Wert: ${fmtMoney(item.v)}</span>
        </div>
        <div class="detail-meta">${esc(typeDe(item.t))}${item.a ? ' · ' + esc(attuneDe(item.a)) : ''}</div>
        <div class="detail-meta">Quelle: ${esc(src)}</div>
      </div>
    </div>
    <div class="detail-desc">${md(item.d)}</div>
    ${item.c ? '<div class="lang-note">Verfluchte Ware: Händler zahlen nur den halben Preis (schon im Wert eingerechnet).</div>' : ''}
    ${actions ? `<div class="detail-actions">${actions}</div>` : ''}
  </div>`;
}

let toastTimer = null;
function toast(msg, undo) {
  const t = $('#toast');
  const hide = () => t.classList.remove('show');
  t.textContent = msg;
  if (undo) {
    const b = document.createElement('button');
    b.className = 'toast-undo'; b.textContent = 'Rückgängig';
    b.onclick = () => { b.remove(); hide(); undo(); };
    t.append(b);
  }
  t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(hide, undo ? 8000 : 2600);
}

const isOpen = sel => !$(sel).classList.contains('hidden');
// keep keyboard focus out of the page behind an open overlay
function syncInert() { const on = isOpen('#modal') || isOpen('#reveal'); $('.topbar').inert = on; $('main').inert = on; }
let opener = null; // keyboard users get their focus back after closing
function openModal(html) {
  const el = document.activeElement;
  if (!isOpen('#modal')) opener = el?.matches(':focus-visible') ? el : null;
  $('#modal-box').innerHTML = `<button class="modal-close" data-close aria-label="Schließen">×</button>` + html;
  $('#modal').classList.remove('hidden');
  syncInert();
  $('#modal-box').scrollTop = 0;
  $('#modal-box').focus();
}
function closeModal() {
  $('#modal').classList.add('hidden');
  pack = null;
  syncInert();
  if (opener?.isConnected) opener.focus();
}

// ======================================================================= header / players
function renderHeader() {
  const p = player();
  $('#player-select').innerHTML = S.players.map(x => `<option value="${x.id}" ${x.id === p.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('');
  $('#inv-count').textContent = owned(p).length;
  for (const [id, on] of [['#t-sound', S.sound], ['#t-fast', S.fast]]) {
    $(id).className = 'toggle ' + (on ? 'on' : 'off');
    $(id).setAttribute('aria-pressed', on);
  }
  $('#luck').value = String(S.luck || 1);
}
// while the strip spins, nothing may change the player, the odds or the view
function setSpinning(on) {
  spinning = on;
  $$('#player-select, #player-add, #player-edit, #luck, .tab, .back').forEach(el => { el.disabled = on; });
  renderOpenBtn();
}

function playerModal() {
  const p = player();
  openModal(`<h2>Spieler bearbeiten</h2>
    <div class="gold-form">
      <input type="text" id="pname-input" value="${esc(p.name)}" maxlength="40" aria-label="Name">
      <div class="row">
        <button class="btn primary" data-pl="rename">Umbenennen</button>
        <button class="btn danger" data-pl="delete" ${S.players.length < 2 ? 'disabled' : ''}>Spieler löschen</button>
        <button class="btn danger" data-pl="reset">Inventar leeren</button>
      </div>
      <h3>Sicherung aller Spieler</h3>
      <div class="muted">Die Inventare liegen nur in diesem Browser. Eine Sicherung schützt sie beim Löschen der Browserdaten oder beim Umzug auf ein anderes Gerät.</div>
      <div class="row">
        <button class="btn" data-act="export">Sicherung speichern</button>
        <button class="btn" data-act="import">Sicherung laden</button>
      </div>
    </div>`);
}
function exportSave() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' }));
  a.download = `beutelhaendler-${new Date().toLocaleDateString('sv')}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function pickSave() {
  const f = document.createElement('input');
  f.type = 'file'; f.accept = '.json,application/json';
  f.onchange = async () => importSave(await f.files[0].text());
  f.click();
}
function importSave(text) {
  const next = parseSave(text), old = S;
  if (!next) { toast('Das ist keine Sicherung vom Beutelhändler.'); return; }
  const use = state => { S = state; save(); applyLuck(); refreshAll(); };
  use(next); closeModal();
  toast(`Sicherung geladen: ${S.players.length} Spieler`, () => use(old));
}

// ======================================================================= navigation
let currentView = 'shop', currentBag = null;
function nav(view) {
  if (spinning) return;
  currentView = view;
  $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
  $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.nav === view || (view === 'bag' && t.dataset.nav === 'shop')));
  if (view === 'inv') renderInv();
  if (view === 'codex') renderCodex(true);
  if (view === 'shop') $('#merchant-line').textContent = choice(MERCHANT_LINES);
  window.scrollTo({ top: 0 });
}

// ======================================================================= shop
function renderShop() {
  $('#brand-icon').innerHTML = iconSvg('swap-bag', 'g-goldbag');
  $('#merchant-portrait').innerHTML = iconSvg('imp', 'g-goldbag');
  $('#merchant-line').textContent = choice(MERCHANT_LINES);
  $('#bag-grid').innerHTML = BAG_GROUPS.map(g => `<h2 class="group-title">${esc(g.n)}</h2>
    <div class="bag-grid">${BAGS.filter(b => b.group === g.id).sort((a, c) => a.price - c.price).map(bagCard).join('')}</div>`).join('');
}
function bagCard(b) {
    const M = bagModel(b);
    const top = [...M.tiers].sort((x, y) => TIERS.indexOf(y) - TIERS.indexOf(x))[0];
    return `<div class="bag-card ${b.cursedBag ? 'cursed-bag' : ''}" style="--bc:${b.color}" data-bag="${b.id}" ${BTN} aria-label="${esc(b.name)}, ${fmtInt(b.price)} GM">
      <div class="bag-art">${iconSvg(b.icon, 'g-bag-' + b.id)}</div>
      <h3>${esc(b.name)}</h3>
      <p>${esc(b.desc)}</p>
      <div class="bag-foot">
        <div class="price"><span class="coin"></span>${fmtInt(b.price)} GM</div>
        <div class="tier-tags" title="Bis zu: ${TIER[top].n}">${M.tiers.map(t => `<i style="--tc:${TIER[t].c}"></i>`).join('')}${M.cursedChance > 0 ? `<i style="--tc:${TIER.cursed.c}"></i>` : ''}</div>
      </div>
    </div>`;
}

// ======================================================================= bag view
const STRIP_LEN = 64, WIN_IDX = 56;
function showBag(id) {
  currentBag = BAGS.find(b => b.id === id);
  const b = currentBag, M = bagModel(b);
  $('#bag-name').textContent = b.name;
  $('#bag-desc').textContent = b.desc;
  $('#bag-title-icon').innerHTML = iconSvg(b.icon, 'g-bag-' + b.id);
  $('#bag-ev').textContent = `Im Schnitt ${M.ev < 10 ? fmtMoney(M.ev) : fmtInt(M.ev) + ' GM'} wert (${Math.round(M.ev / b.price * 100)} % vom Preis) · Chance auf den Preis oder mehr: ${fmtPct(M.winChance * 100)}`;
  fillStrip(Array.from({ length: STRIP_LEN }, () => roll(b)));
  resetStrip();
  renderOpenBtn();
  renderContents();
  renderRecent();
  nav('bag');
}
function renderOpenBtn() {
  const b = currentBag; if (!b) return;
  const btn = $('#open-btn');
  btn.disabled = spinning;
  btn.textContent = spinning ? 'Öffnet …' : 'Öffnen';
  $('#pack-btn').disabled = spinning;
  $('#pack-btn').textContent = `${PACK} auf einmal · ${fmtInt(b.price * PACK)} GM`;
  $('#open-note').innerHTML = spinning ? 'Klick auf den Streifen überspringt die Animation' :
    `Preis am Tisch: ${fmtInt(b.price)} GM · beliebig oft<span class="kbd"> · Leertaste zum Öffnen</span>`;
}
let contentPools = [];
function renderContents() {
  const b = currentBag, M = bagModel(b);
  const rows = [...M.tiers].sort((x, y) => TIERS.indexOf(y) - TIERS.indexOf(x))
    .map(t => ({ T: TIER[t], pct: M.p[t] * (1 - M.cr[t]) * 100, pool: M.normal[t] }));
  if (M.cursedChance > 0) {
    // several tiers can fall back to the same cursed pool, so list every item only once
    const pool = [...new Set(M.tiers.flatMap(t => (M.cr[t] ? M.cursed[t] : [])))];
    rows[b.cursedBag ? 'unshift' : 'push']({ T: TIER.cursed, pct: M.cursedChance * 100, pool });
  }
  contentPools = rows.map(r => [...r.pool].sort((a, c) => c.v - a.v));
  $('#bag-contents').innerHTML = rows.map((r, i) => tierBlock(r.T, r.pct, i)).join('');
}
function fmtPct(p) {
  const f = d => p.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d }) + ' %';
  if (p >= 10) return f(1);
  if (p >= 1) return f(2);
  if (p >= 0.01) return f(3);
  return '1 : ' + fmtInt(100 / p);
}
const contentCard = i => cardHtml(i, { name: true, value: true, extra: BTN });
function tierBlock(T, pct, idx) {
  const SHOW = 23, pool = contentPools[idx];
  const more = pool.length > SHOW ? `<button class="tier-more" data-more="${idx}">+ ${fmtInt(pool.length - SHOW)} weitere</button>` : '';
  return `<div class="tier-block" style="--c:${T.c}">
    <div class="tier-row"><span class="tn">${T.n}</span><span class="tc">${fmtInt(pool.length)} ${pool.length === 1 ? 'Gegenstand' : 'Gegenstände'}</span><span class="tp">${fmtPct(pct)}</span></div>
    <div class="tier-items">${pool.slice(0, SHOW).map(contentCard).join('')}${more}</div>
  </div>`;
}

function fillStrip(list) {
  $('#strip').innerHTML = list.map(i => cardHtml(i)).join('');
}
function geom() {
  const cs = getComputedStyle(document.documentElement);
  const cw = parseFloat(cs.getPropertyValue('--card-w'));
  const gap = parseFloat(cs.getPropertyValue('--gap'));
  return { cw, gap, step: cw + gap, W: $('#spinner-window').clientWidth };
}
function resetStrip() {
  const strip = $('#strip');
  strip.getAnimations().forEach(a => a.cancel());
  const { step, W, cw } = geom();
  // start with a few cards left of center so the strip looks "full"
  strip.style.transform = `translateX(${Math.round(W / 2 - 6 * step - cw / 2)}px)`;
}

// A pull is only a suggestion for the table: it reaches an inventory when someone clicks "Ins Inventar", otherwise it is gone.
function draw(b, n) {
  return Array.from({ length: n }, () => {
    const item = roll(b);
    return { item, entry: { u: uid(), id: item.id, n: item.n, ts: Date.now(), bag: b.id } };
  });
}
const isKept = w => S.players.some(p => p.inv.some(e => e.u === w.entry.u));
function keep(wins) {
  const p = player(), fresh = wins.filter(w => !isKept(w));
  p.inv.unshift(...fresh.map(w => w.entry));
  save(); SFX.coin(); refreshAll();
  toast(`${fresh.length === 1 ? fresh[0].item.n : `${fresh.length} Gegenstände`} ins Inventar von ${p.name} gelegt`);
}
function keepBtn(act, label = 'Ins Inventar') {
  return `<button class="btn gold-btn" data-act="${act}">${label}${S.players.length > 1 ? ` von ${esc(player().name)}` : ''}</button>`;
}

// The last pulls of this session, so an item closed too early is not lost. Not saved.
let recent = [];
function remember(wins) {
  recent = [...wins, ...recent].slice(0, 24);
  renderRecent();
}
function renderRecent() {
  $('#recent').classList.toggle('hidden', !recent.length);
  $('#recent-list').innerHTML = recent.map((w, i) => cardHtml(w.item, { name: true, value: true, extra: `data-recent="${i}" ${BTN}`, kept: isKept(w) })).join('');
}
function showRecent(i) {
  const w = recent[i], bag = BAGS.find(b => b.id === w.entry.bag);
  modalWin = w;
  openModal(detailHtml(w.item, `<span class="muted" style="align-self:center">Aus: ${esc(bag.name)}</span><span class="spacer"></span>
    ${isKept(w) ? KEPT : keepBtn('keep-modal')}<button class="btn" data-close>Schließen</button>`));
}
let modalWin = null; // the pull shown in the modal
const KEPT = '<span class="kept-note">✓ Im Inventar</span>';

let spinning = false, spinAnim = null;
async function spin() {
  if (spinning || !currentBag) return;
  const b = currentBag;
  const [won] = draw(b, 1), win = won.item;
  setSpinning(true);

  const list = Array.from({ length: STRIP_LEN }, () => roll(b));
  list[WIN_IDX] = win;
  if (rnd() < 0.45) list[WIN_IDX + (rnd() < 0.5 ? 1 : -1)] = rollTierUp(b, win); // near miss
  fillStrip(list);
  resetStrip();
  SFX.open();

  const strip = $('#strip');
  const pad = parseFloat(getComputedStyle(strip).paddingLeft);
  const jitter = (rnd() - 0.5) * 0.84; // where on the winning card the marker stops, in card widths
  const endPos = () => {
    const { cw, step, W } = geom();
    return `translateX(${Math.round(W / 2 - (WIN_IDX * step + cw / 2 + jitter * cw) - pad)}px)`;
  };
  const dur = S.fast ? 1600 : 6500 + rnd() * 1200;
  spinAnim = strip.animate([{ transform: strip.style.transform }, { transform: endPos() }],
    { duration: dur, easing: 'cubic-bezier(0.08, 0.72, 0.12, 1)', fill: 'forwards' });

  let lastIdx = null, raf;
  const { step, W } = geom();
  const tickLoop = () => {
    const m = new DOMMatrixReadOnly(getComputedStyle(strip).transform);
    const idx = Math.floor((W / 2 - m.m41 - pad + 4) / step);
    if (idx !== lastIdx) { if (lastIdx !== null) SFX.tick(); lastIdx = idx; }
    raf = requestAnimationFrame(tickLoop);
  };
  raf = requestAnimationFrame(tickLoop);
  try { await spinAnim.finished; } catch (e) { /* cancelled */ }
  cancelAnimationFrame(raf);
  strip.style.transform = endPos(); // measured again: the window may have been resized meanwhile
  spinAnim.cancel(); spinAnim = null;

  strip.children[WIN_IDX].classList.add('win');
  await new Promise(r => setTimeout(r, S.fast ? 250 : 750));
  setSpinning(false);
  remember([won]);
  showReveal(won);
}

// ======================================================================= several bags at once
const PACK = 5;
let pack = null; // { bag, slots: [{ item, entry, open }], shown: index of the item with visible details }
function openPack() {
  if (spinning || !currentBag) return;
  pack = { bag: currentBag, slots: draw(currentBag, PACK), shown: -1 };
  SFX.open();
  renderPack();
}
function renderPack() {
  const { bag, slots, shown } = pack;
  const closed = slots.filter(s => !s.open).length;
  const s = slots[shown];
  const html = `<h2>${PACK} × ${esc(bag.name)}</h2>
    <div class="pack">${slots.map((x, i) => `<div class="pack-slot ${x.open ? 'open' : ''} ${i === shown ? 'shown' : ''}"
      data-slot="${i}" ${BTN} style="--c:${x.open ? colorOf(x.item) : bag.color}" aria-label="${x.open ? esc(x.item.n) : `Sack ${i + 1} öffnen`}">
      ${x.open ? cardHtml(x.item, { name: true, value: true, kept: isKept(x) }) : iconSvg(bag.icon, 'g-bag-' + bag.id)}</div>`).join('')}</div>
    <div class="pack-bar">
      <span class="muted">${closed ? 'Klicke auf einen Sack, um ihn zu öffnen' : `Zusammen wert: <b>${fmtMoney(slots.reduce((sum, x) => sum + x.item.v, 0))}</b> · Klick auf einen Gegenstand zeigt die Infos`}</span><span class="spacer"></span>
      ${closed ? '<button class="btn" data-act="pack-all">Alle öffnen</button>' : slots.every(isKept) ? KEPT : keepBtn('keep-pack', 'Alle ins Inventar')}
      <button class="btn" data-close>Schließen</button>
      ${closed ? '' : `<button class="btn primary" data-act="pack-again">Nochmal ${PACK}</button>`}
    </div>
    ${s ? detailHtml(s.item, `<span class="spacer"></span>${isKept(s) ? KEPT : keepBtn('keep-slot')}`) : ''}`;
  openModal(html);
}
function clickSlot(i) {
  const s = pack.slots[i];
  if (s.open) pack.shown = pack.shown === i ? -1 : i;
  else { s.open = true; remember([s]); SFX.reveal(tierOf(s.item)); }
  renderPack();
  $(`[data-slot="${i}"]`).focus();
}

// ======================================================================= reveal
let revealCtx = null; // the pull being revealed: { item, entry }
function showReveal(won) {
  revealCtx = won;
  const { item } = won;
  const t = tierOf(item);
  const box = $('#reveal-box');
  box.className = 'reveal-box' + (item.c ? ' cursed' : '');
  box.style.setProperty('--c', TIER[t].c);
  $('#reveal-art').innerHTML = itemSvg(item);
  $('#reveal-info').classList.add('hidden');
  $('#reveal-info').innerHTML = '';
  $('#reveal').classList.remove('hidden');
  syncInert();
  SFX.reveal(t);
  if (item.c) {
    document.body.classList.remove('cursed-flash'); void document.body.offsetWidth; document.body.classList.add('cursed-flash');
    setTimeout(() => document.body.classList.remove('cursed-flash'), 1500);
  }
  const lvl = TIERS.indexOf(item.r);
  if (!item.c && lvl >= TIERS.indexOf('rare')) burst(TIER[t].c, lvl >= TIERS.indexOf('legendary') ? 90 : lvl >= TIERS.indexOf('veryrare') ? 55 : 30);
  if (item.c) burst(TIER.cursed.c, 40);
}
function burst(color, n) {
  const host = $('#particles'); host.innerHTML = '';
  for (let i = 0; i < n; i++) {
    const el = document.createElement('i');
    const a = rnd() * Math.PI * 2, d = 140 + rnd() * 320;
    el.style.setProperty('--dx', Math.cos(a) * d + 'px');
    el.style.setProperty('--dy', Math.sin(a) * d + 'px');
    el.style.setProperty('--pc', rnd() < 0.25 ? '#fff' : color);
    el.style.animationDelay = (rnd() * 0.25) + 's';
    const s = 4 + rnd() * 8; el.style.width = el.style.height = s + 'px';
    host.appendChild(el);
  }
}
function revealInfo() {
  if (!revealCtx) return;
  const { item } = revealCtx;
  const box = $('#reveal-box');
  if (box.classList.contains('opened')) return;
  box.classList.add('opened');
  const line = choice(WIN_LINES[tierOf(item)]);
  const actions = `
    <span class="muted" style="align-self:center;font-style:italic">${esc(line)}</span><span class="spacer"></span>
    ${keepBtn('keep-won')}
    <button class="btn" data-act="close">Schließen</button>
    <button class="btn primary" data-act="again">Nochmal öffnen</button>`;
  const info = $('#reveal-info');
  info.innerHTML = detailHtml(item, actions);
  info.classList.remove('hidden');
  $('[data-act="close"]', info).focus({ preventScroll: true }); // space/enter closes, the next space opens again
}
function closeReveal() {
  $('#reveal').classList.add('hidden');
  syncInert();
  $('#reveal-box').classList.remove('opened');
  $('#particles').innerHTML = '';
  revealCtx = null;
  renderHeader(); renderOpenBtn();
}

// ======================================================================= removing
function removeItems(us, label) {
  const p = player(), gone = [];
  p.inv.forEach((e, idx) => { if (us.includes(e.u)) gone.push({ e, idx }); });
  if (!gone.length) return;
  p.inv = p.inv.filter(e => !us.includes(e.u));
  save(); refreshAll();
  toast(`${label} entfernt`, () => {
    const q = S.players.find(x => x.id === p.id); if (!q) return;
    gone.forEach(g => q.inv.splice(g.idx, 0, g.e));
    save(); refreshAll();
  });
}

// ======================================================================= inventory
function renderInv() {
  const p = player();
  $('#inv-title').textContent = `Inventar von ${p.name}`;
  const entries = owned(p);
  const sort = $('#inv-sort').value;
  if (sort === 'value') entries.sort((a, b) => b.i.v - a.i.v);
  else if (sort === 'rarity') entries.sort((a, b) => (TIERS.indexOf(b.i.r) - TIERS.indexOf(a.i.r)) || (b.i.v - a.i.v));
  const total = entries.reduce((s, x) => s + x.i.v, 0);
  $('#inv-stats').innerHTML = `<span>Gegenstände: <b>${entries.length}</b></span><span>Gesamtwert: <b>${fmtInt(total)} GM</b></span>`;
  const q = $('#inv-search').value.trim().toLowerCase();
  const shown = entries.filter(x => matches(x.i, q));
  $('#inv-grid').innerHTML = shown.map(x => cardHtml(x.i, { name: true, value: true, extra: `data-u="${x.e.u}" ${BTN}` })).join('');
  $('#inv-empty').textContent = entries.length ? 'Nichts gefunden.' : 'Noch nichts erbeutet. Ab zum Händler!';
  $('#inv-empty').classList.toggle('hidden', shown.length > 0);
  $('#drop-junk').classList.toggle('hidden', !entries.some(x => isJunk(x.i)));
}
const isJunk = i => i.r === 'junk' && !i.c; // cursed junk is a story, not trash
function matches(i, q) {
  return !q || i.n.toLowerCase().includes(q) || i.t.toLowerCase().includes(q) || typeDe(i.t).toLowerCase().includes(q)
    || (q.length > 3 && i.d.toLowerCase().includes(q));
}
function invDetail(u) {
  const p = player();
  const e = p.inv.find(x => x.u === u); if (!e) return;
  const item = invItem(e);
  const bag = BAGS.find(b => b.id === e.bag);
  const when = new Date(e.ts).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' });
  openModal(detailHtml(item, `<span class="muted" style="align-self:center">Aus: ${esc(bag ? bag.name : '?')} · ${when}</span><span class="spacer"></span>
    <button class="btn danger" data-act="remove" data-u="${u}">Entfernen</button>
    ${S.players.length > 1 ? `<select id="give-to" aria-label="Empfänger">${S.players.filter(x => x.id !== p.id).map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select>
    <button class="btn" data-act="give" data-u="${u}">Übergeben</button>` : ''}`));
}

// ======================================================================= codex
let codexLimit = 120;
function renderCodex(reset) {
  if (reset) codexLimit = 120;
  const q = $('#codex-search').value.trim().toLowerCase();
  const tier = $('#codex-tier').value, src = $('#codex-source').value, sort = $('#codex-sort').value;
  let list = ITEMS.filter(i => {
    if (tier === 'cursed' ? !i.c : (tier && i.r !== tier)) return false;
    if (src && i.s !== src) return false;
    return matches(i, q);
  });
  if (sort === 'value') list.sort((a, b) => b.v - a.v);
  else if (sort === 'rarity') list.sort((a, b) => (TIERS.indexOf(b.r) - TIERS.indexOf(a.r)) || a.n.localeCompare(b.n));
  else list.sort((a, b) => a.n.localeCompare(b.n));
  $('#codex-count').textContent = `· ${fmtInt(list.length)} von ${fmtInt(ITEMS.length)}`;
  $('#codex-grid').innerHTML = list.slice(0, codexLimit).map(contentCard).join('') || '<div class="empty">Nichts gefunden.</div>';
  $('#codex-more').classList.toggle('hidden', list.length <= codexLimit);
}

// ======================================================================= events
function bind() {
  document.addEventListener('click', ev => {
    const t = ev.target;
    const navEl = t.closest('[data-nav]');
    if (navEl) { nav(navEl.dataset.nav); return; }
    const bagEl = t.closest('[data-bag]');
    if (bagEl) { showBag(bagEl.dataset.bag); return; }

    // overlays
    if (t.closest('[data-close]') || t.id === 'modal') { closeModal(); return; }
    if (t.closest('#reveal-art, #reveal-hint')) { revealInfo(); return; }
    if (t.id === 'reveal' && $('#reveal-box').classList.contains('opened')) { closeReveal(); return; }
    if (t.closest('#spinner-window')) { spinAnim?.finish(); return; }
    const slot = t.closest('[data-slot]');
    if (slot) { clickSlot(Number(slot.dataset.slot)); return; }
    const more = t.closest('[data-more]');
    if (more) {
      const grid = more.parentElement, shown = grid.children.length - 1;
      more.outerHTML = contentPools[more.dataset.more].slice(shown).map(contentCard).join('');
      return;
    }
    const act = t.closest('[data-act]');
    if (act) { onAction(act.dataset.act, act); return; }
    const pl = t.closest('[data-pl]');
    if (pl) {
      const p = player();
      const kind = pl.dataset.pl;
      // destructive actions need a second click (native dialogs are blocked in sandboxed frames)
      if ((kind === 'delete' || kind === 'reset') && !pl.classList.contains('armed')) {
        pl.classList.add('armed'); pl.textContent = 'Wirklich? Nochmal klicken'; return;
      }
      if (kind === 'create') {
        const name = $('#pname-input').value.trim().slice(0, 40) || `Spieler ${S.players.length + 1}`;
        const np = newPlayer(name);
        S.players.push(np); S.current = np.id;
      }
      if (kind === 'rename') { p.name = $('#pname-input').value.trim().slice(0, 40) || p.name; }
      if (kind === 'delete' && S.players.length > 1) {
        S.players = S.players.filter(x => x.id !== p.id); S.current = S.players[0].id;
      }
      if (kind === 'reset') p.inv = [];
      save(); closeModal(); refreshAll();
      return;
    }

    // cards
    const card = t.closest('.card');
    if (card) {
      if (card.dataset.recent) { showRecent(card.dataset.recent); return; }
      if (card.dataset.u) { invDetail(card.dataset.u); return; }
      const item = BY_ID.get(Number(card.dataset.id));
      if (item) openModal(detailHtml(item));
    }
  });

  $('#player-select').addEventListener('change', e => { S.current = e.target.value; save(); refreshAll(); });
  $('#player-add').addEventListener('click', () => {
    openModal(`<h2>Neuer Spieler</h2>
      <div class="gold-form">
        <label>Name des Charakters<input type="text" id="pname-input" maxlength="40" value="Spieler ${S.players.length + 1}"></label>
        <div class="row"><button class="btn primary" data-pl="create">Anlegen</button></div>
      </div>`);
    setTimeout(() => $('#pname-input')?.select(), 30);
  });
  $('#player-edit').addEventListener('click', playerModal);
  $('#t-sound').addEventListener('click', () => { S.sound = !S.sound; save(); renderHeader(); if (S.sound) SFX.coin(); });
  $('#t-fast').addEventListener('click', () => { S.fast = !S.fast; save(); renderHeader(); toast(S.fast ? 'Schnelles Öffnen an' : 'Schnelles Öffnen aus'); });
  $('#open-btn').addEventListener('click', spin);
  $('#pack-btn').addEventListener('click', openPack);
  $('#luck').addEventListener('change', e => {
    S.luck = Number(e.target.value) || 1; save();
    applyLuck();
    toast(e.target.selectedOptions[0].textContent);
  });
  $('#inv-sort').addEventListener('change', renderInv);
  $('#drop-junk').addEventListener('click', () => {
    const junk = owned(player()).filter(x => isJunk(x.i));
    removeItems(junk.map(x => x.e.u), `${junk.length} × Müll`);
  });
  let deb;
  $('#inv-search').addEventListener('input', () => { clearTimeout(deb); deb = setTimeout(renderInv, 150); });
  $('#codex-search').addEventListener('input', () => { clearTimeout(deb); deb = setTimeout(() => renderCodex(true), 150); });
  ['#codex-tier', '#codex-source', '#codex-sort'].forEach(s => $(s).addEventListener('change', () => renderCodex(true)));
  $('#codex-more').addEventListener('click', () => { codexLimit += 120; renderCodex(false); });

  document.addEventListener('keydown', e => {
    const el = document.activeElement;
    if (e.key === 'Escape') {
      if (isOpen('#modal')) closeModal();
      else if (isOpen('#reveal')) closeReveal();
      return;
    }
    if (e.key === 'Enter' && el.id === 'pname-input') { $('[data-pl="create"], [data-pl="rename"]')?.click(); return; }
    if ((e.key !== ' ' && e.key !== 'Enter') || el.matches('input, select, textarea')) return;
    const once = fn => { e.preventDefault(); if (!e.repeat) fn(); }; // holding the key must not buy bag after bag
    if (isOpen('#reveal') && !$('#reveal-box').classList.contains('opened')) once(revealInfo);
    else if (el.matches('[role="button"]:focus-visible')) once(() => el.click());
    else if (el.matches('button:focus-visible')) { if (e.repeat) e.preventDefault(); } // the browser clicks it
    else if (isOpen('#reveal') || isOpen('#modal')) { if (el.matches('button') && e.repeat) e.preventDefault(); }
    else if (currentView === 'bag' && e.key === ' ') once(spin);
  });
  // second window on the same save: take over its changes instead of overwriting them later
  window.addEventListener('storage', e => {
    if (e.key !== STORE || !e.newValue) return;
    const { current, luck } = S;
    S = load(); S.current = current;
    if (S.luck !== luck) applyLuck();
    if (!spinning) refreshAll();
  });
  window.addEventListener('resize', () => { if (!spinning && currentView === 'bag') resetStrip(); });
}

function onAction(act, el) {
  const p = player();
  if (act === 'close') { closeReveal(); return; }
  if (act === 'keep-won') { const won = revealCtx; closeReveal(); keep([won]); return; }
  if (act === 'keep-modal') { closeModal(); keep([modalWin]); return; }
  if (act === 'keep-slot') { keep([pack.slots[pack.shown]]); return; }
  if (act === 'keep-pack') { keep(pack.slots); return; }
  if (act === 'again') {
    closeReveal();
    spin();
    return;
  }
  if (act === 'remove') {
    const e = p.inv.find(x => x.u === el.dataset.u);
    closeModal();
    if (e) removeItems([e.u], invItem(e).n);
    return;
  }
  if (act === 'pack-again') { openPack(); return; }
  if (act === 'pack-all') {
    const rest = pack.slots.filter(s => !s.open);
    const best = [...rest].sort((a, b) => TIERS.indexOf(b.item.r) - TIERS.indexOf(a.item.r))[0];
    rest.forEach(s => { s.open = true; });
    remember(rest);
    SFX.reveal(tierOf(best.item));
    renderPack();
    return;
  }
  if (act === 'export') { exportSave(); return; }
  if (act === 'import') { pickSave(); return; }
  if (act === 'give') {
    const to = S.players.find(x => x.id === $('#give-to').value);
    const idx = p.inv.findIndex(e => e.u === el.dataset.u);
    if (to && idx >= 0) {
      const [e] = p.inv.splice(idx, 1); to.inv.unshift(e); save();
      toast(`An ${to.name} übergeben`);
      closeModal(); renderHeader(); renderInv();
    }
  }
}

function refreshAll() {
  renderHeader();
  if (currentView === 'inv') renderInv();
  if (currentView === 'bag') renderOpenBtn();
  renderRecent();
  if (pack) renderPack();
}
function applyLuck() {
  BAGS.forEach(b => { delete b._m; });
  renderShop();
  if (currentView === 'bag' && !spinning) showBag(currentBag.id);
}

function initCodexFilters() {
  $('#codex-tier').innerHTML = '<option value="">Alle Seltenheiten</option>' +
    [...TIERS].reverse().map(t => `<option value="${t}">${TIER[t].n}</option>`).join('') + '<option value="cursed">☠ Verflucht</option>';
  const srcs = [...new Set(ITEMS.map(i => i.s))];
  $('#codex-source').innerHTML = '<option value="">Alle Quellen</option>' + srcs.map(s => `<option value="${s}">${esc(SOURCES[s] || s)}</option>`).join('');
}

// ======================================================================= boot
setupGradients();
player();
initCodexFilters();
renderShop();
renderHeader();
bind();
save(); // warns right away if the browser refuses to store anything
