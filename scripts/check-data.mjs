// Checks that the names the site depends on match PokeAPI:
//   - every Pokémon, move and item form in maps/, and every Pokémon in the Pokédex
//     lists (filters/), exists
//   - filters/index.json and the files in filters/ match
//   - every Pokémon, move and ability name from Pokémon Showdown turns into a name
//     PokeAPI knows, using the site's own conversion code from js/shared.js
//   - those Pokémon and moves turn into the right ones: same dex number and types
//   - a Pokémon holding its Mega Stone (or Red Orb, Rusted Sword...) in a team import
//     turns into the same form as in Showdown
//   - every Pokémon name in Smogon's latest usage stats turns into a PokeAPI Pokémon
//   - the site knows every PokeAPI game (version group) and generation, so no moves
//     or Pokémon are left out when PokeAPI adds a new game
//   - every entry in KNOWN_GAPS below is still needed
//
// Run it from the repo root (needs Node 18 or newer, and an internet connection):
//   node scripts/check-data.mjs
// Exit code: 0 when everything matches, 1 when something doesn't (each problem is
// listed), 2 when a site could not be reached (then nothing was checked).
// .github/workflows/check-data.yml runs it every week.

import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";

const POKEAPI = "https://pokeapi.co/api/v2";
const SHOWDOWN_DATA = "https://play.pokemonshowdown.com/data";
const SMOGON_STATS = "https://www.smogon.com/stats";

// Give up on a request after this long, and wait this long before the one retry.
const REQUEST_TIMEOUT_MS = 60000;
const RETRY_DELAY_MS = 5000;

// Names that are known not to match, and why. Keep this list short: the check fails
// when an entry here starts to match, so it can be removed.
const TERA_OGERPON =
  "only Ogerpon's Tera forms have it, and no PokéAPI Pokémon does";
const KNOWN_GAPS = {
  "Embody Aspect (Cornerstone)": TERA_OGERPON,
  "Embody Aspect (Hearthflame)": TERA_OGERPON,
  "Embody Aspect (Teal)": TERA_OGERPON,
  "Embody Aspect (Wellspring)": TERA_OGERPON,
};

// Pokémon whose forms PokeAPI doesn't have, so maps/pokemon.json maps every form to the
// base Pokémon ("Arceus-Fire" -> arceus). The form's type comes from the held item, so
// it differs from the base Pokémon's, and the type comparison skips these forms.
const FORMS_WITHOUT_OWN_ENTRY = {
  Arceus: "its type comes from its Plate",
  Silvally: "its type comes from its Memory",
};

// Words in a Showdown form name, and the word PokeAPI's name for that form has instead.
// A Pokémon's name must have the word on both sides or on neither. This catches mix-ups
// with the same dex number and types, like Meowstic-F -> meowstic-male, or
// Meowstic-F-Mega -> meowstic-female.
const FORM_WORDS = {
  mega: "mega",
  primal: "primal",
  gmax: "gmax",
  totem: "totem",
  f: "female",
  alola: "alola",
  galar: "galar",
  hisui: "hisui",
  paldea: "paldea",
};
// Pokémon whose PokeAPI name leaves out one of those words, and why that's right.
const FORM_WORD_EXCEPTIONS = {
  "Marowak-Alola-Totem": "PokéAPI's marowak-totem is the Alolan one",
};

let problemCount = 0;

function report(title, problems) {
  if (problems.length === 0) {
    console.log("ok    " + title);
    return;
  }
  problemCount += problems.length;
  console.log("FAIL  " + title + " (" + problems.length + ")");
  for (const problem of problems) {
    console.log("        " + problem);
  }
}

function readJSON(path) {
  return JSON.parse(readFileSync(path, "utf-8"));
}

function wait(milliseconds) {
  return new Promise(function (resolve) {
    setTimeout(resolve, milliseconds);
  });
}

// Downloads a URL, trying a second time if the first try fails or times out.
// Throws when both fail.
async function fetchWithRetry(url) {
  let lastError = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (response.ok) {
        return response;
      }
      lastError = new Error("it answered with status " + response.status);
    } catch (error) {
      lastError = error;
    }
    if (attempt === 1) {
      await wait(RETRY_DELAY_MS);
    }
  }
  throw new Error("could not download " + url + ": " + lastError.message);
}

async function fetchJSON(url) {
  const response = await fetchWithRetry(url);
  return response.json();
}

async function fetchText(url) {
  const response = await fetchWithRetry(url);
  return response.text();
}

// All names in one of PokeAPI's lists, e.g. "pokemon" or "move".
async function fetchPokeapiNames(listName) {
  const list = await fetchJSON(POKEAPI + "/" + listName + "?limit=100000");
  const names = new Set();
  for (const entry of list.results) {
    names.add(entry.name);
  }
  return names;
}

// PokeAPI's species, with their national dex numbers: Map<name, number>.
async function fetchSpeciesNumbers() {
  const list = await fetchJSON(POKEAPI + "/pokemon-species?limit=100000");
  const numbers = new Map();
  for (const entry of list.results) {
    // The number is the last part of the URL: .../pokemon-species/25/
    const number = parseInt(entry.url.split("/").slice(-2, -1)[0], 10);
    numbers.set(entry.name, number);
  }
  return numbers;
}

// Every Pokémon's and every move's type, from PokeAPI's type pages (one per type).
// Returns { pokemonTypes: Map<name, [type1, type2]>, moveTypes: Map<name, type> }.
async function fetchTypes(typeNames) {
  const pokemonTypes = new Map();
  const moveTypes = new Map();
  for (const typeName of typeNames) {
    const typePage = await fetchJSON(POKEAPI + "/type/" + typeName);
    for (const entry of typePage.pokemon) {
      const name = entry.pokemon.name;
      if (!pokemonTypes.has(name)) {
        pokemonTypes.set(name, []);
      }
      // Slot 1 is the first type, slot 2 the second.
      pokemonTypes.get(name)[entry.slot - 1] = typeName;
    }
    for (const move of typePage.moves) {
      moveTypes.set(move.name, typeName);
    }
  }
  return { pokemonTypes, moveTypes };
}

// Every Pokémon name in Smogon's usage stats for the latest month.
// Returns { month, formatCount, names: Set<name> }.
// Each format has a file per rating cutoff ("gen9ou-0", "gen9ou-1500"...). The "-0" file
// counts every battle, so it lists every Pokémon used in that format.
async function fetchLatestUsageNames(parseUsageFile) {
  const monthsPage = await fetchText(SMOGON_STATS + "/");
  const months = [];
  for (const match of monthsPage.matchAll(/href="(\d{4}-\d{2})\/"/g)) {
    months.push(match[1]);
  }
  months.sort();
  const month = months[months.length - 1];

  const formatsPage = await fetchText(SMOGON_STATS + "/" + month + "/");
  const formatIds = new Set();
  for (const match of formatsPage.matchAll(/href="([^"/]+-0)\.txt(\.gz)?"/g)) {
    formatIds.add(match[1]);
  }

  const names = new Set();
  for (const formatId of formatIds) {
    // The listing links to .txt.gz files, but the plain .txt URL works too (format.js
    // does the same).
    const usageText = await fetchText(
      SMOGON_STATS + "/" + month + "/" + formatId + ".txt",
    );
    for (const name of parseUsageFile(usageText).keys()) {
      names.add(name);
    }
  }
  return { month, formatCount: formatIds.size, names };
}

// Runs js/shared.js the way a page would, with just enough of a page around it to
// load: it finds no header or footer, and no saved settings. Returns its globals, so
// the checks below use the site's real conversion functions. (const and let values,
// like ALL_TYPES, are not on the returned object: read them with siteValue.)
// js/format.js starts downloading Smogon's month list as soon as it loads, so only its
// parseUsageFile function is taken from it.
function loadSiteCode() {
  const page = {
    console: console,
    URL: URL,
    location: { pathname: "/scripts/check-data.mjs" },
    document: {
      currentScript: { src: "https://dexgrep.com/js/shared.js" },
      getElementById: function () {
        return null;
      },
      addEventListener: function () {},
      body: { classList: { add: function () {} } },
    },
  };
  vm.createContext(page);
  vm.runInContext(readFileSync("js/shared.js", "utf-8"), page, {
    filename: "js/shared.js",
  });

  const formatSource = readFileSync("js/format.js", "utf-8");
  const start = formatSource.indexOf("function parseUsageFile(");
  const end = formatSource.indexOf("\n}\n", start);
  if (start === -1 || end === -1) {
    throw new Error("parseUsageFile was not found in js/format.js");
  }
  vm.runInContext(formatSource.slice(start, end + 2), page, {
    filename: "js/format.js",
  });
  return page;
}

function siteValue(site, name) {
  return vm.runInContext(name, site);
}

// Showdown's ids are its names in lowercase, without spaces or punctuation.
function showdownId(name) {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function hasNoMatchingSlug(slugs, existingNames) {
  if (slugs.length === 0) {
    return true;
  }
  for (const slug of slugs) {
    if (!existingNames.has(slug)) {
      return true;
    }
  }
  return false;
}

// ---- Load everything ----

const site = loadSiteCode();
const maps = {
  pokemon: readJSON("maps/pokemon.json"),
  moves: readJSON("maps/moves.json"),
  items: readJSON("maps/items.json"),
};

console.log("downloading from PokéAPI, Pokémon Showdown and Smogon...");
let pokemonNames;
let moveNames;
let abilityNames;
let versionGroupNames;
let generationNames;
let speciesNumbers;
let pokemonTypes;
let moveTypes;
let showdownPokedex;
let showdownMoves;
let usage;
try {
  [
    pokemonNames,
    moveNames,
    abilityNames,
    versionGroupNames,
    generationNames,
    speciesNumbers,
    showdownPokedex,
    showdownMoves,
  ] = await Promise.all([
    fetchPokeapiNames("pokemon"),
    fetchPokeapiNames("move"),
    fetchPokeapiNames("ability"),
    fetchPokeapiNames("version-group"),
    fetchPokeapiNames("generation"),
    fetchSpeciesNumbers(),
    fetchJSON(SHOWDOWN_DATA + "/pokedex.json"),
    fetchJSON(SHOWDOWN_DATA + "/moves.json"),
  ]);
  const types = await fetchTypes(siteValue(site, "ALL_TYPES"));
  pokemonTypes = types.pokemonTypes;
  moveTypes = types.moveTypes;
  usage = await fetchLatestUsageNames(site.parseUsageFile);
} catch (error) {
  console.log("\n" + error.message);
  console.log(
    "Nothing was checked. This is a problem reaching one of the sites, not with our data: try again later.",
  );
  process.exit(2);
}
console.log(
  `PokéAPI: ${pokemonNames.size} Pokémon, ${moveNames.size} moves, ${abilityNames.size} abilities\n`,
);

// ---- Known gaps ----

// Each name in KNOWN_GAPS is either still a gap (skipped), or now matches (so it should
// be removed from KNOWN_GAPS). Both are recorded by the checks below.
const gapsStillMissing = new Set();
const gapsNowMatching = new Set();

// Returns true when a name that doesn't match should be reported. Call it for every name
// checked, with whether it matches.
function isProblem(name, matches) {
  if (Object.hasOwn(KNOWN_GAPS, name)) {
    if (matches) {
      gapsNowMatching.add(name);
    } else {
      gapsStillMissing.add(name);
    }
    return false;
  }
  return !matches;
}

// ---- Showdown Pokémon ----

// Showdown also lists fan-made Pokémon (CAP), custom test Pokémon, Pokéstar Studios
// props and MissingNo. Those have no number above 0, or are marked CAP or Custom.
// Cosmetic forms (like Gastrodon-East) are short entries with only a name and their
// base species, so they are judged by their base species.
function speciesData(entry) {
  if (entry.isCosmeticForme) {
    const baseSpecies = showdownPokedex[showdownId(entry.baseSpecies)];
    if (baseSpecies !== undefined) {
      return baseSpecies;
    }
  }
  return entry;
}

function isRealPokemon(entry) {
  const species = speciesData(entry);
  if (species.num <= 0) {
    return false;
  }
  if (species.isNonstandard === "CAP" || species.isNonstandard === "Custom") {
    return false;
  }
  return true;
}
const showdownSpecies = Object.values(showdownPokedex).filter(isRealPokemon);

// ---- maps/ ----

const badPokemonTargets = [];
for (const [smogonName, target] of Object.entries(maps.pokemon)) {
  if (smogonName.startsWith("_")) {
    continue; // a comment
  }
  let targets = [target];
  if (Array.isArray(target)) {
    targets = target;
  }
  if (targets.length === 0) {
    badPokemonTargets.push(`"${smogonName}" maps to an empty list`);
  }
  for (const slug of targets) {
    if (!pokemonNames.has(slug)) {
      badPokemonTargets.push(
        `"${smogonName}" -> ${slug} (not a PokéAPI Pokémon)`,
      );
    }
  }
}
report("maps/pokemon.json: every Pokémon it maps to exists", badPokemonTargets);

const badMoveTargets = [];
for (const [showdownName, slug] of Object.entries(maps.moves)) {
  if (!moveNames.has(slug)) {
    badMoveTargets.push(`"${showdownName}" -> ${slug} (not a PokéAPI move)`);
  }
}
report("maps/moves.json: every move it maps to exists", badMoveTargets);

const badItemForms = [];
for (const [item, itemForm] of Object.entries(maps.items)) {
  for (const slug of itemForm.holders.concat([itemForm.form])) {
    if (!pokemonNames.has(slug)) {
      badItemForms.push(`"${item}": ${slug} (not a PokéAPI Pokémon)`);
    }
  }
}
report("maps/items.json: every Pokémon it names exists", badItemForms);

// ---- filters/ ----

const filterIndex = readJSON("filters/index.json");
const indexProblems = [];
const listedIds = new Set();
for (const entry of filterIndex) {
  if (!entry.id || !entry.name || !entry.category) {
    indexProblems.push(
      `${JSON.stringify(entry)} needs an id, name and category`,
    );
  }
  if (listedIds.has(entry.id)) {
    indexProblems.push(`"${entry.id}" is listed twice`);
  }
  listedIds.add(entry.id);
}
const filterFiles = readdirSync("filters").filter(function (file) {
  return file.endsWith(".json") && file !== "index.json";
});
for (const file of filterFiles) {
  const id = file.replace(/\.json$/, "");
  if (!listedIds.has(id)) {
    indexProblems.push(`filters/${file} is not listed in filters/index.json`);
  }
}
for (const id of listedIds) {
  if (!filterFiles.includes(id + ".json")) {
    indexProblems.push(`"${id}" is listed, but filters/${id}.json is missing`);
  }
}
report("filters/index.json matches the files in filters/", indexProblems);

for (const file of filterFiles) {
  const names = readJSON("filters/" + file);
  const problems = [];
  const seen = new Set();
  for (const name of names) {
    if (seen.has(name)) {
      problems.push(`${name} is listed twice`);
    }
    seen.add(name);
    if (!pokemonNames.has(name)) {
      problems.push(`${name} (not a PokéAPI Pokémon)`);
    }
  }
  report(`filters/${file}: ${names.length} Pokémon, all exist`, problems);
}

// ---- Pokémon Showdown names ----

// Pokémon: Showdown writes "Flabébé" and "Farfetch’d", Smogon's usage stats write
// "Flabebe" and "Farfetch'd". plainSpeciesName turns the first into the second, so
// this checks team import. (Usage stats are checked below.)
const unmatchedSpecies = [];
for (const entry of showdownSpecies) {
  const smogonName = site.plainSpeciesName(entry.name);
  const slugs = site.smogonNameToSlugs(smogonName, maps.pokemon);
  const matches = !hasNoMatchingSlug(slugs, pokemonNames);
  if (isProblem(entry.name, matches)) {
    unmatchedSpecies.push(
      `${entry.name} -> ${slugs.join(", ")} (add or fix it in maps/pokemon.json)`,
    );
  }
}
report(
  `Showdown Pokémon: all ${showdownSpecies.length} turn into a PokéAPI Pokémon`,
  unmatchedSpecies,
);

// Every PokeAPI Pokémon name starts with its species' name ("charizard-mega-x" is a
// charizard), so the species is the longest start of the name that is a species name.
// ("mr-mime-galar": "mr" is not a species, "mr-mime" is.)
function speciesOfPokemon(pokemonName) {
  const parts = pokemonName.split("-");
  for (let length = parts.length; length > 0; length--) {
    const start = parts.slice(0, length).join("-");
    if (speciesNumbers.has(start)) {
      return start;
    }
  }
  return null;
}

// Returns the FORM_WORDS that a Showdown form name has but the PokeAPI name doesn't, or
// the other way round, e.g. ["f"] for Meowstic-F -> meowstic-male.
function mismatchedFormWords(entry, slug) {
  let formeWords = [];
  if (entry.forme !== undefined) {
    formeWords = entry.forme.toLowerCase().split("-");
  }
  const slugWords = slug.split("-");
  const mismatched = [];
  for (const [showdownWord, pokeapiWord] of Object.entries(FORM_WORDS)) {
    const inShowdown = formeWords.includes(showdownWord);
    const inPokeapi = slugWords.includes(pokeapiWord);
    if (inShowdown !== inPokeapi) {
      mismatched.push(showdownWord);
    }
  }
  return mismatched;
}

// Existing isn't enough: "Meowstic-F" -> meowstic-male would pass the check above.
// So the Pokémon a name turns into must have the same national dex number as in
// Showdown, and the first of them (the one team import uses) the same types and form
// words (FORM_WORDS).
// A name can turn into more Pokémon on purpose: "Darmanitan" is both darmanitan-standard
// and darmanitan-zen, which has other types. That's why only the first is checked for
// types and form words.
const typesNotChecked = new Set();
const wrongSpecies = [];
for (const entry of showdownSpecies) {
  const smogonName = site.plainSpeciesName(entry.name);
  const slugs = site.smogonNameToSlugs(smogonName, maps.pokemon);
  const species = speciesData(entry);
  for (const slug of slugs) {
    const pokeapiSpecies = speciesOfPokemon(slug);
    if (pokeapiSpecies === null) {
      continue; // not a PokéAPI Pokémon: already reported above
    }
    const number = speciesNumbers.get(pokeapiSpecies);
    if (number !== species.num) {
      wrongSpecies.push(
        `${entry.name} (#${species.num}) -> ${slug} (#${number})`,
      );
    }
  }

  const firstSlug = slugs[0];
  if (firstSlug === undefined || !pokemonTypes.has(firstSlug)) {
    continue;
  }
  const formWords = mismatchedFormWords(entry, firstSlug);
  if (
    formWords.length > 0 &&
    !Object.hasOwn(FORM_WORD_EXCEPTIONS, entry.name)
  ) {
    wrongSpecies.push(
      `${entry.name} -> ${firstSlug} (only one of them says: ${formWords.join(", ")})`,
    );
  }
  const isFormWithoutEntry =
    Object.hasOwn(FORMS_WITHOUT_OWN_ENTRY, entry.baseSpecies) &&
    entry.name !== entry.baseSpecies;
  if (isFormWithoutEntry) {
    typesNotChecked.add(entry.baseSpecies);
    continue;
  }
  const showdownTypes = species.types
    .map(function (type) {
      return type.toLowerCase();
    })
    .join("/");
  const pokeapiTypes = pokemonTypes.get(firstSlug).join("/");
  if (showdownTypes !== pokeapiTypes) {
    wrongSpecies.push(
      `${entry.name} (${showdownTypes}) -> ${firstSlug} (${pokeapiTypes})`,
    );
  }
}
report(
  "Showdown Pokémon: each turns into the right one (dex number, types, form)",
  wrongSpecies,
);

// A Pokémon that changes form in battle because of its held item: in a team it is
// written as the Pokémon before the change ("Charizard @ Charizardite X"), and team
// import turns it into the form ("charizard-mega-x"). This runs the site's team import
// on each of them. Showdown names the item each form needs (requiredItem), and the
// Pokémon that can change (battleOnly, or else the base species).
// Other forms that need an item, like Arceus-Fire or Ogerpon-Wellspring, are chosen
// in the team builder and written under their own name, so they are not checked here.
function changesFormInBattle(entry) {
  if (entry.requiredItem === undefined) {
    return false;
  }
  if (entry.battleOnly !== undefined) {
    return true;
  }
  if (entry.forme === undefined) {
    return false;
  }
  return entry.forme.startsWith("Mega") || entry.forme === "Primal";
}

// Team import looks Pokémon up in the site's database, so fill it with every PokeAPI
// Pokémon. Names and forms are all it needs here.
const database = {};
for (const name of pokemonNames) {
  let baseName = speciesOfPokemon(name);
  let form = "";
  if (baseName === null) {
    baseName = name;
  } else if (name !== baseName) {
    form = name.slice(baseName.length + 1);
  }
  database[name] = { baseName, form, abilities: [], moves: {} };
}
site.databaseForCheck = database;
vm.runInContext("pokemonDatabase = databaseForCheck", site);

const battleForms = showdownSpecies.filter(changesFormInBattle);
const wrongBattleForms = [];
for (const entry of battleForms) {
  let holders = [entry.baseSpecies];
  if (Array.isArray(entry.battleOnly)) {
    holders = entry.battleOnly;
  } else if (entry.battleOnly !== undefined) {
    holders = [entry.battleOnly];
  }
  const expectedSlug = site.smogonNameToSlugs(
    site.plainSpeciesName(entry.name),
    maps.pokemon,
  )[0];
  for (const holder of holders) {
    const set = {
      species: holder,
      item: entry.requiredItem,
      ability: "",
      moves: [],
    };
    const imported = site.resolveShowdownSet(set, maps);
    if (isProblem(entry.name, imported.name === expectedSlug)) {
      wrongBattleForms.push(
        `${holder} @ ${entry.requiredItem} -> ${imported.name}, should be ${expectedSlug} (add the item to maps/items.json, or see battleFormForItem in js/shared.js)`,
      );
    }
  }
}
report(
  `Team import: all ${battleForms.length} Mega, Primal and other held-item forms are found`,
  wrongBattleForms,
);

// Moves: Z-Moves and Max Moves never appear in a team, and CAP moves only exist
// in Showdown.
const teamMoves = Object.values(showdownMoves).filter(function (move) {
  if (move.isZ || move.isMax) {
    return false;
  }
  if (move.isNonstandard === "CAP") {
    return false;
  }
  return true;
});
const unmatchedMoves = [];
const wrongMoveTypes = [];
for (const move of teamMoves) {
  const slug = site.showdownMoveToSlug(move.name, maps.moves);
  const matches = moveNames.has(slug);
  if (isProblem(move.name, matches)) {
    unmatchedMoves.push(`${move.name} -> ${slug} (add it to maps/moves.json)`);
  }
  // PokeAPI has a single Normal type Hidden Power, Showdown one per type. Team import
  // tells the user when it counts Hidden Power as Normal.
  if (!matches || move.name.startsWith("Hidden Power")) {
    continue;
  }
  const showdownType = move.type.toLowerCase();
  const pokeapiType = moveTypes.get(slug);
  if (pokeapiType !== undefined && pokeapiType !== showdownType) {
    wrongMoveTypes.push(
      `${move.name} (${showdownType}) -> ${slug} (${pokeapiType})`,
    );
  }
}
report(
  `Showdown moves: all ${teamMoves.length} turn into a PokéAPI move`,
  unmatchedMoves,
);
report("Showdown moves: each has the same type on PokéAPI", wrongMoveTypes);

// Abilities: every ability one of the Pokémon above can have. (Cosmetic forms list
// no abilities: they have their base species' abilities.)
const showdownAbilities = new Set();
for (const entry of showdownSpecies) {
  if (entry.isCosmeticForme) {
    continue;
  }
  for (const ability of Object.values(entry.abilities)) {
    showdownAbilities.add(ability);
  }
}
const unmatchedAbilities = [];
for (const ability of showdownAbilities) {
  const slug = site.showdownAbilityToSlug(ability);
  const matches = slug === "" || abilityNames.has(slug);
  if (isProblem(ability, matches)) {
    unmatchedAbilities.push(`${ability} -> ${slug}`);
  }
}
report(
  `Showdown abilities: all ${showdownAbilities.size} turn into a PokéAPI ability`,
  unmatchedAbilities,
);

// ---- Smogon usage stats ----

// The usage stats are read with the site's own code (parseUsageFile in js/format.js),
// and their names are converted like the site does: with smogonNameToSlugs only.
// Showdown's fan-made and test Pokémon (see isRealPokemon) also show up in a few
// formats, and are skipped.
const unmatchedUsageNames = [];
let skippedUsageNames = 0;
for (const name of usage.names) {
  const showdownEntry = showdownPokedex[showdownId(name)];
  if (showdownEntry !== undefined && !isRealPokemon(showdownEntry)) {
    skippedUsageNames++;
    continue;
  }
  const slugs = site.smogonNameToSlugs(name, maps.pokemon);
  if (isProblem(name, !hasNoMatchingSlug(slugs, pokemonNames))) {
    unmatchedUsageNames.push(
      `${name} -> ${slugs.join(", ")} (add or fix it in maps/pokemon.json)`,
    );
  }
}
report(
  `Smogon usage stats ${usage.month} (${usage.formatCount} formats): all ${usage.names.size - skippedUsageNames} Pokémon turn into a PokéAPI Pokémon`,
  unmatchedUsageNames,
);

// ---- Games and generations ----

// Moves are sorted into generations by the game (version group) they are learned in.
// A game missing from VERSION_GROUP_TO_GEN is ignored, so its moves, and Pokémon only
// in that game, would quietly go missing.
const versionGroupToGen = siteValue(site, "VERSION_GROUP_TO_GEN");
const generationNumber = siteValue(site, "GENERATION_NUMBER");
const generationMaxDex = siteValue(site, "GENERATION_MAX_DEX");
const unknownGames = [];
for (const name of versionGroupNames) {
  if (!Object.hasOwn(versionGroupToGen, name)) {
    unknownGames.push(
      `${name} (add it to VERSION_GROUP_TO_GEN in js/shared.js)`,
    );
  }
}
for (const name of generationNames) {
  if (!Object.hasOwn(generationNumber, name)) {
    unknownGames.push(
      `${name} (add it to GENERATION_NUMBER and GENERATION_MAX_DEX in js/shared.js)`,
    );
  } else if (!Object.hasOwn(generationMaxDex, generationNumber[name])) {
    unknownGames.push(`${name} (add it to GENERATION_MAX_DEX in js/shared.js)`);
  }
}
report("js/shared.js knows every PokéAPI game and generation", unknownGames);

// ---- Known gaps still needed ----

const staleGaps = [];
for (const name of Object.keys(KNOWN_GAPS)) {
  if (gapsNowMatching.has(name)) {
    staleGaps.push(`${name} matches now: remove it from KNOWN_GAPS`);
  } else if (!gapsStillMissing.has(name)) {
    staleGaps.push(
      `${name} is no longer in Showdown or Smogon: remove it from KNOWN_GAPS`,
    );
  }
}
report("KNOWN_GAPS: every entry is still needed", staleGaps);

// ---- Result ----

console.log("\nNot checked:");
for (const [name, reason] of Object.entries(KNOWN_GAPS)) {
  console.log(`        ${name}: ${reason} (KNOWN_GAPS)`);
}
for (const [name, reason] of Object.entries(FORM_WORD_EXCEPTIONS)) {
  console.log(`        ${name}'s form words: ${reason} (FORM_WORD_EXCEPTIONS)`);
}
for (const name of typesNotChecked) {
  console.log(
    `        ${name} forms' types: ${FORMS_WITHOUT_OWN_ENTRY[name]}, and PokéAPI has no ${name} forms (FORMS_WITHOUT_OWN_ENTRY)`,
  );
}

if (problemCount > 0) {
  console.log(`\n${problemCount} problem(s) found.`);
  process.exitCode = 1;
} else {
  console.log("\nEverything matches.");
}
