// Checks that the names the site depends on match PokeAPI:
//   - every Pokémon in js/slug-map.json and in the Pokédex lists (filters/) exists
//   - filters/index.json and the files in filters/ match
//   - every Pokémon, move and ability name from Pokémon Showdown turns into a name
//     PokeAPI knows, using the site's own conversion code from js/shared.js
//     (Smogon's usage stats use the same Pokémon names as Showdown)
//
// Run it from the repo root (needs Node 18 or newer, and an internet connection):
//   node scripts/check-data.mjs
// It prints every name that doesn't match, and exits with code 1 if any don't.

import { readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";

const POKEAPI = "https://pokeapi.co/api/v2";
const SHOWDOWN_DATA = "https://play.pokemonshowdown.com/data";

// Names that are known not to match, and why. Keep this list short.
const TERA_OGERPON =
  "only Ogerpon's Tera forms have it, and no PokéAPI Pokémon does";
const KNOWN_GAPS = {
  "Embody Aspect (Cornerstone)": TERA_OGERPON,
  "Embody Aspect (Hearthflame)": TERA_OGERPON,
  "Embody Aspect (Teal)": TERA_OGERPON,
  "Embody Aspect (Wellspring)": TERA_OGERPON,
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

async function fetchJSON(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(url + " answered with status " + response.status);
  }
  return response.json();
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

// Runs js/shared.js the way a page would, with just enough of a page around it to
// load: it finds no header or footer, and no saved settings. Returns its globals,
// so the checks below use the site's real conversion functions.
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
  return page;
}

function isKnownGap(name) {
  return Object.hasOwn(KNOWN_GAPS, name);
}

// Showdown's ids are its names in lowercase, without spaces or punctuation.
function showdownId(name) {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

// ---- Load everything ----

const site = loadSiteCode();
const slugMap = readJSON("js/slug-map.json");

console.log("fetching name lists from PokéAPI and Pokémon Showdown...");
const [pokemonNames, moveNames, abilityNames, showdownPokedex, showdownMoves] =
  await Promise.all([
    fetchPokeapiNames("pokemon"),
    fetchPokeapiNames("move"),
    fetchPokeapiNames("ability"),
    fetchJSON(SHOWDOWN_DATA + "/pokedex.json"),
    fetchJSON(SHOWDOWN_DATA + "/moves.json"),
  ]);
console.log(
  `PokéAPI: ${pokemonNames.size} Pokémon, ${moveNames.size} moves, ${abilityNames.size} abilities\n`,
);

// Showdown also lists fan-made Pokémon (CAP), custom test Pokémon, Pokéstar Studios
// props and MissingNo. Those have no number above 0, or are marked CAP or Custom.
// Cosmetic forms (like Gastrodon-East) are short entries with only a name and their
// base species, so they are judged by their base species.
function isRealPokemon(entry) {
  let species = entry;
  if (entry.isCosmeticForme) {
    const baseSpecies = showdownPokedex[showdownId(entry.baseSpecies)];
    if (baseSpecies !== undefined) {
      species = baseSpecies;
    }
  }
  if (species.num <= 0) {
    return false;
  }
  if (species.isNonstandard === "CAP" || species.isNonstandard === "Custom") {
    return false;
  }
  return true;
}
const showdownSpecies = Object.values(showdownPokedex).filter(isRealPokemon);

// ---- js/slug-map.json ----

const badMapTargets = [];
for (const [smogonName, target] of Object.entries(slugMap)) {
  if (smogonName.startsWith("_")) {
    continue; // a comment
  }
  let targets = [target];
  if (Array.isArray(target)) {
    targets = target;
  }
  if (targets.length === 0) {
    badMapTargets.push(`"${smogonName}" maps to an empty list`);
  }
  for (const slug of targets) {
    if (!pokemonNames.has(slug)) {
      badMapTargets.push(`"${smogonName}" -> ${slug} (not a PokéAPI Pokémon)`);
    }
  }
}
report("js/slug-map.json: every Pokémon it maps to exists", badMapTargets);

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
// this checks team import and usage stats. Usage stats need the exact PokeAPI name.
const unmatchedSpecies = [];
for (const entry of showdownSpecies) {
  if (isKnownGap(entry.name)) {
    continue;
  }
  const smogonName = site.plainSpeciesName(entry.name);
  const slugs = site.smogonNameToSlugs(smogonName, slugMap);
  const missing = slugs.filter(function (slug) {
    return !pokemonNames.has(slug);
  });
  if (slugs.length === 0 || missing.length > 0) {
    unmatchedSpecies.push(
      `${entry.name} -> ${slugs.join(", ")} (add or fix it in js/slug-map.json)`,
    );
  }
}
report(
  `Showdown Pokémon: all ${showdownSpecies.length} turn into a PokéAPI Pokémon`,
  unmatchedSpecies,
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
for (const move of teamMoves) {
  if (isKnownGap(move.name)) {
    continue;
  }
  const slug = site.showdownMoveToSlug(move.name);
  if (!moveNames.has(slug)) {
    unmatchedMoves.push(
      `${move.name} -> ${slug} (add it to SHOWDOWN_MOVE_SLUGS in js/shared.js)`,
    );
  }
}
report(
  `Showdown moves: all ${teamMoves.length} turn into a PokéAPI move`,
  unmatchedMoves,
);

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
  if (isKnownGap(ability)) {
    continue;
  }
  const slug = site.showdownAbilityToSlug(ability);
  if (slug !== "" && !abilityNames.has(slug)) {
    unmatchedAbilities.push(`${ability} -> ${slug}`);
  }
}
report(
  `Showdown abilities: all ${showdownAbilities.size} turn into a PokéAPI ability`,
  unmatchedAbilities,
);

// ---- Result ----

const knownGaps = Object.entries(KNOWN_GAPS);
if (knownGaps.length > 0) {
  console.log("\nNot checked (see KNOWN_GAPS):");
  for (const [name, reason] of knownGaps) {
    console.log(`        ${name}: ${reason}`);
  }
}

if (problemCount > 0) {
  console.log(`\n${problemCount} name(s) don't match.`);
  process.exitCode = 1;
} else {
  console.log("\nEverything matches.");
}
