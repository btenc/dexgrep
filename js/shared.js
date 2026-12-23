// Constants

const SITE_UPDATED = "2026-12-23";

// The site's root folder (one level up from js/), as a full URL. Used to link to files such
// as images from any page, since pages live both at the root and in pages/.
// document.currentScript is only available while this file first runs, so it is read here.
const SITE_ROOT_URL = new URL("../", document.currentScript.src).href;

// Gen 6+ (current): 18 types including Fairy.
// prettier-ignore
const TYPE_CHART = {
  normal:   { rock: 0.5, ghost: 0, steel: 0.5 },
  fire:     { fire: 0.5, water: 0.5, grass: 2, ice: 2, bug: 2, rock: 0.5, dragon: 0.5, steel: 2 },
  water:    { fire: 2, water: 0.5, grass: 0.5, ground: 2, rock: 2, dragon: 0.5 },
  electric: { water: 2, electric: 0.5, grass: 0.5, ground: 0, flying: 2, dragon: 0.5 },
  grass:    { fire: 0.5, water: 2, grass: 0.5, poison: 0.5, ground: 2, flying: 0.5, bug: 0.5, rock: 2, dragon: 0.5, steel: 0.5 },
  ice:      { fire: 0.5, water: 0.5, grass: 2, ice: 0.5, ground: 2, flying: 2, dragon: 2, steel: 0.5 },
  fighting: { normal: 2, ice: 2, poison: 0.5, flying: 0.5, psychic: 0.5, bug: 0.5, rock: 2, ghost: 0, dark: 2, steel: 2, fairy: 0.5 },
  poison:   { grass: 2, poison: 0.5, ground: 0.5, rock: 0.5, ghost: 0.5, steel: 0, fairy: 2 },
  ground:   { fire: 2, electric: 2, grass: 0.5, poison: 2, flying: 0, bug: 0.5, rock: 2, steel: 2 },
  flying:   { electric: 0.5, grass: 2, fighting: 2, bug: 2, rock: 0.5, steel: 0.5 },
  psychic:  { fighting: 2, poison: 2, psychic: 0.5, dark: 0, steel: 0.5 },
  bug:      { fire: 0.5, grass: 2, fighting: 0.5, poison: 0.5, flying: 0.5, psychic: 2, ghost: 0.5, dark: 2, steel: 0.5, fairy: 0.5 },
  rock:     { fire: 2, ice: 2, fighting: 0.5, ground: 0.5, flying: 2, bug: 2, steel: 0.5 },
  ghost:    { normal: 0, ghost: 2, psychic: 2, dark: 0.5 },
  dragon:   { dragon: 2, steel: 0.5, fairy: 0 },
  dark:     { fighting: 0.5, psychic: 2, ghost: 2, dark: 0.5, fairy: 0.5 },
  steel:    { electric: 0.5, fairy: 2, fire: 0.5, ice: 2, rock: 2, steel: 0.5, water: 0.5 },
  fairy:    { fire: 0.5, fighting: 2, poison: 0.5, dragon: 2, dark: 2, steel: 0.5 },
};

// Gen 2–5: no Fairy type.
// Steel also resisted Ghost and Dark in these gens (resistance was removed in Gen 6).
// prettier-ignore
const TYPE_CHART_GEN2_5 = {
  normal:   { rock: 0.5, ghost: 0, steel: 0.5 },
  fire:     { fire: 0.5, water: 0.5, grass: 2, ice: 2, bug: 2, rock: 0.5, dragon: 0.5, steel: 2 },
  water:    { fire: 2, water: 0.5, grass: 0.5, ground: 2, rock: 2, dragon: 0.5 },
  electric: { water: 2, electric: 0.5, grass: 0.5, ground: 0, flying: 2, dragon: 0.5 },
  grass:    { fire: 0.5, water: 2, grass: 0.5, poison: 0.5, ground: 2, flying: 0.5, bug: 0.5, rock: 2, dragon: 0.5, steel: 0.5 },
  ice:      { fire: 0.5, water: 0.5, grass: 2, ice: 0.5, ground: 2, flying: 2, dragon: 2, steel: 0.5 },
  fighting: { normal: 2, ice: 2, poison: 0.5, flying: 0.5, psychic: 0.5, bug: 0.5, rock: 2, ghost: 0, dark: 2, steel: 2 },
  poison:   { grass: 2, poison: 0.5, ground: 0.5, rock: 0.5, ghost: 0.5, steel: 0 },
  ground:   { fire: 2, electric: 2, grass: 0.5, poison: 2, flying: 0, bug: 0.5, rock: 2, steel: 2 },
  flying:   { electric: 0.5, grass: 2, fighting: 2, bug: 2, rock: 0.5, steel: 0.5 },
  psychic:  { fighting: 2, poison: 2, psychic: 0.5, dark: 0, steel: 0.5 },
  bug:      { fire: 0.5, grass: 2, fighting: 0.5, poison: 0.5, flying: 0.5, psychic: 2, ghost: 0.5, dark: 2, steel: 0.5 },
  rock:     { fire: 2, ice: 2, fighting: 0.5, ground: 0.5, flying: 2, bug: 2, steel: 0.5 },
  ghost:    { normal: 0, ghost: 2, psychic: 2, dark: 0.5, steel: 0.5 },
  dragon:   { dragon: 2, steel: 0.5 },
  dark:     { fighting: 0.5, psychic: 2, ghost: 2, dark: 0.5, steel: 0.5 },
  steel:    { electric: 0.5, fire: 0.5, ice: 2, rock: 2, steel: 0.5, water: 0.5 },
};

// Gen 1: Dark, Steel, and Fairy types did not exist.
// Poison was 2x against Bug; Bug was 2x against Poison (both changed in Gen 2).
// Ghost could not hit Psychic (0x) (a well-known programming bug in the original games).
// prettier-ignore
const TYPE_CHART_GEN1 = {
  normal:   { rock: 0.5, ghost: 0 },
  fire:     { fire: 0.5, water: 0.5, grass: 2, ice: 2, bug: 2, rock: 0.5, dragon: 0.5 },
  water:    { fire: 2, water: 0.5, grass: 0.5, ground: 2, rock: 2, dragon: 0.5 },
  electric: { water: 2, electric: 0.5, grass: 0.5, ground: 0, flying: 2, dragon: 0.5 },
  grass:    { fire: 0.5, water: 2, grass: 0.5, poison: 0.5, ground: 2, flying: 0.5, bug: 0.5, rock: 2, dragon: 0.5 },
  ice:      { water: 0.5, grass: 2, ice: 0.5, ground: 2, flying: 2, dragon: 2 },
  fighting: { normal: 2, ice: 2, poison: 0.5, flying: 0.5, psychic: 0.5, bug: 0.5, rock: 2, ghost: 0 },
  poison:   { grass: 2, poison: 0.5, ground: 0.5, rock: 0.5, ghost: 0.5, bug: 2 },
  ground:   { fire: 2, electric: 2, grass: 0.5, poison: 2, flying: 0, bug: 0.5, rock: 2 },
  flying:   { electric: 0.5, grass: 2, fighting: 2, bug: 2, rock: 0.5 },
  psychic:  { fighting: 2, poison: 2, psychic: 0.5 },
  bug:      { fire: 0.5, grass: 2, fighting: 0.5, poison: 2, flying: 0.5, psychic: 2, ghost: 0.5 },
  rock:     { fire: 2, ice: 2, fighting: 0.5, ground: 0.5, flying: 2, bug: 2 },
  ghost:    { normal: 0, psychic: 0, ghost: 2 },
  dragon:   { dragon: 2 },
};

// prettier-ignore
const ALL_TYPES = [
  "normal", "fire", "water", "electric", "grass", "ice",
  "fighting", "poison", "ground", "flying", "psychic", "bug",
  "rock", "ghost", "dragon", "dark", "steel", "fairy",
];

// prettier-ignore
const TYPE_SHORT = {
  normal: "nor", fire: "fir",  water: "wat", electric: "ele", grass: "gra",  ice: "ice",
  fighting: "fgt", poison: "poi", ground: "gnd", flying: "fly", psychic: "psy", bug: "bug",
  rock: "roc",  ghost: "gho", dragon: "dra", dark: "dar",  steel: "stl", fairy: "fai",
};

const ABILITY_TYPE_IMMUNITIES = {
  levitate: "ground",
  "volt-absorb": "electric",
  "lightning-rod": "electric",
  "motor-drive": "electric",
  "water-absorb": "water",
  "storm-drain": "water",
  "sap-sipper": "grass",
  "earth-eater": "ground",
  "well-baked-body": "fire",
  "flash-fire": "fire",
  "dry-skin": "water",
  eelevate: "ground",
  // Primal Groudon and Primal Kyogre: their weather makes Water / Fire moves fail.
  "desolate-land": "water",
  "primordial-sea": "fire",
};

// Lightning Rod and Storm Drain only redirected moves until gen 5, which added the immunity.
const ABILITY_IMMUNITY_FIRST_GEN = {
  "lightning-rod": 5,
  "storm-drain": 5,
};

const ABILITY_TYPE_HALVINGS = {
  "thick-fat": ["fire", "ice"],
  heatproof: ["fire"],
  "purifying-salt": ["ghost"],
  "water-bubble": ["fire"],
};

const ABILITY_TYPE_BOOSTS = {
  "dry-skin": { fire: 1.25 },
  fluffy: { fire: 2 },
};

const TYPE_MATCHUP_ABILITIES = new Set([
  ...Object.keys(ABILITY_TYPE_IMMUNITIES),
  ...Object.keys(ABILITY_TYPE_HALVINGS),
  ...Object.keys(ABILITY_TYPE_BOOSTS),
  "wonder-guard",
  "delta-stream",
]);

// True if the ability changes type matchups in the given generation (0 = current).
function abilityAffectsMatchups(ability, gen) {
  if (!TYPE_MATCHUP_ABILITIES.has(ability)) {
    return false;
  }
  const firstGen = ABILITY_IMMUNITY_FIRST_GEN[ability];
  if (firstGen !== undefined && gen && gen < firstGen) {
    return false;
  }
  return true;
}

// Generation data

// Champions is its own generation tier, kept separate from the numbered mainline
// generations. Each move stores which generations can learn it as bits in a
// 32-bit integer, where generation N is bit (N - 1):
//   gen 1  -> bit 0
//   gen 9  -> bit 8
//   gen 31 -> bit 30
// JavaScript bitwise math is signed 32-bit, so bit 31 is the sign bit and must
// stay unused (setting it would make the value negative). Bit 30 is therefore the
// highest usable bit, and it maps to generation 31, so that is the number we give
// Champions. This also keeps bits 9 through 29 (generations 10 through 30) free
// for future mainline generations. The value is not a real "31st generation"; it
// is just the top reserved bit.
const CHAMPIONS_GEN = 31;

// Maps PokeAPI version group names to their generation number.
// prettier-ignore
const VERSION_GROUP_TO_GEN = {
  // Gen 1
  "red-blue": 1, "yellow": 1, "red-green-japan": 1, "blue-japan": 1,
  // Gen 2
  "gold-silver": 2, "crystal": 2,
  // Gen 3
  "ruby-sapphire": 3, "emerald": 3, "firered-leafgreen": 3, "colosseum": 3, "xd": 3,
  // Gen 4
  "diamond-pearl": 4, "platinum": 4, "heartgold-soulsilver": 4,
  // Gen 5
  "black-white": 5, "black-2-white-2": 5,
  // Gen 6
  "x-y": 6, "omega-ruby-alpha-sapphire": 6,
  // Gen 7
  "sun-moon": 7, "ultra-sun-ultra-moon": 7, "lets-go-pikachu-lets-go-eevee": 7,
  // Gen 8
  "sword-shield": 8, "the-isle-of-armor": 8, "the-crown-tundra": 8,
  "brilliant-diamond-shining-pearl": 8, "legends-arceus": 8,
  // Gen 9
  "scarlet-violet": 9, "the-teal-mask": 9, "the-indigo-disk": 9,
  "legends-za": 9, "mega-dimension": 9,
  // Champions (own tier; shares gen 9 mechanics)
  "champions": CHAMPIONS_GEN,
};

// Human-readable label for a generation number (champions is not a numeric gen).
function genLabel(gen) {
  if (gen === CHAMPIONS_GEN) {
    return "champions";
  }
  return `gen ${gen}`;
}

// Maps PokeAPI generation names (used in past_types / past_abilities / past_stats) to numbers.
// prettier-ignore
const GENERATION_NUMBER = {
  "generation-i": 1, "generation-ii": 2, "generation-iii": 3,
  "generation-iv": 4, "generation-v": 5,  "generation-vi": 6,
  "generation-vii": 7, "generation-viii": 8, "generation-ix": 9,
};

// The highest national dex ID introduced in each generation.
// prettier-ignore
const GENERATION_MAX_DEX = {
  1: 151, 2: 251, 3: 386, 4: 493,
  5: 649, 6: 721, 7: 809, 8: 905, 9: 1025,
  [CHAMPIONS_GEN]: Infinity, // champions is not tied to the gen 9 roster, so no dex limit
};

// Populated asynchronously by filters.js from filters/index.json.
// Each entry: { name, category, gen, pokemon: Set<pokeapiSlug> }
const FILTER_DATA = {};
let filtersLoadFailed = false;

// Utilities

// localStorage helpers.
// Every access to localStorage goes through these, because the browser throws an error
// (instead of returning null) when site storage is blocked or full. Without the try/catch,
// one blocked read at page load would stop the whole script.

// Reads a plain string value. Returns null if the key is missing or storage is unavailable.
function storageGetString(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

// Writes a plain string value. Returns true if it was saved, false otherwise.
function storageSetString(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (error) {
    console.warn(`could not save "${key}" to localStorage:`, error.message);
    return false;
  }
}

// Reads a JSON value. Returns null if the key is missing, unreadable, or not valid JSON.
function storageGet(key) {
  const text = storageGetString(key);
  if (text === null) {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// Writes a JSON value. Returns true if it was saved, false otherwise (for example when full).
function storageSet(key, value) {
  return storageSetString(key, JSON.stringify(value));
}

function storageRemove(key) {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.warn(`could not remove "${key}" from localStorage:`, error.message);
  }
}

// Returns every key in localStorage, or an empty list if storage is unavailable.
function storageKeys() {
  try {
    return Object.keys(localStorage);
  } catch {
    return [];
  }
}

async function fetchJSON(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error("HTTP " + res.status);
  }
  return res.json();
}

// Converts user input to a PokeAPI style slug (e.g. "Will O Wisp" -> "will-o-wisp")
function normalizeSlug(str) {
  return str.trim().toLowerCase().replace(/\s+/g, "-");
}

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// Converts a generation value from a <select> or the URL into a supported generation number.
// Returns 0 (no generation mechanics) for anything that is not a known generation, so a
// hand-edited URL such as ?gen=50 cannot break the generation bitmask math.
// GENERATION_MAX_DEX has one entry for every supported generation, including champions.
function parseGen(value) {
  const gen = parseInt(value, 10);
  if (GENERATION_MAX_DEX[gen] === undefined) {
    return 0;
  }
  return gen;
}

// Generation selector
// Every tool page has the same #gen-select dropdown. Its options are filled in here
// (see renderGenSelectOptions), and the chosen generation is kept in selectedGen.

let selectedGen = 0; // 0 = no generation mechanics; 1-9 = specific generation; CHAMPIONS_GEN (31) = champions tier

// The dropdown's options, in order. Generation 0 is "none", shown by an empty value.
const GEN_SELECT_OPTIONS = [
  { gen: 0, label: "none" },
  { gen: 1, label: "gen 1 (RBY)" },
  { gen: 2, label: "gen 2 (GSC)" },
  { gen: 3, label: "gen 3 (RSE)" },
  { gen: 4, label: "gen 4 (DPP)" },
  { gen: 5, label: "gen 5 (BW)" },
  { gen: 6, label: "gen 6 (XY)" },
  { gen: 7, label: "gen 7 (SM)" },
  { gen: 8, label: "gen 8 (SwSh)" },
  { gen: 9, label: "gen 9 (SV)" },
  { gen: CHAMPIONS_GEN, label: "champions" },
];

// The dropdown's value for a generation: "" for 0 (none), otherwise the number.
function genSelectValue(gen) {
  if (gen === 0) {
    return "";
  }
  return String(gen);
}

// Fills in the page's #gen-select dropdown, if it has one.
function renderGenSelectOptions() {
  const genSelect = document.getElementById("gen-select");
  if (genSelect === null) {
    return;
  }
  genSelect.innerHTML = GEN_SELECT_OPTIONS.map(function (option) {
    return `<option value="${genSelectValue(option.gen)}">${option.label}</option>`;
  }).join("");
}

// Selects a generation, and shows it in the dropdown.
function setSelectedGen(gen) {
  selectedGen = gen;
  document.getElementById("gen-select").value = genSelectValue(gen);
}

// Keeps selectedGen in step with the dropdown when the user changes it.
// afterChange is optional: a function to run after, e.g. to update the parts of the
// form that depend on the generation.
function bindGenSelect(afterChange) {
  const genSelect = document.getElementById("gen-select");
  genSelect.addEventListener("change", function () {
    selectedGen = parseGen(genSelect.value);
    if (afterChange !== undefined) {
      afterChange();
    }
  });
}

// HTML template helpers

// Returns the attribute name when the condition is true, otherwise an empty string.
// Example: `<option ${attributeIf(isSelected, "selected")}>` becomes `<option selected>`.
function attributeIf(condition, attributeName) {
  if (condition) {
    return attributeName;
  }
  return "";
}

// Returns a small label such as "or" or "AND" to place between entries in a row.
// The first entry (index 0) gets no label in front of it.
function separatorLabel(index, word) {
  if (index === 0) {
    return "";
  }
  return `<small>${word}</small>`;
}

// Event delegation
//
// Rendered rows are rebuilt with innerHTML every time they change, so instead of attaching
// listeners to each element (or using inline onclick="..." attributes), each container gets
// one set of listeners. Elements inside the container describe what they do with data
// attributes:
//
//   <button data-action="remove-row" data-row="2">x</button>
//
// `actions` maps each data-action name to a function that is called as
// action(element, row, item), where row and item are the numbers from data-row and
// data-item (NaN when the element does not have them).
//
// Buttons run on click. Text inputs run on every keystroke ("input"), so the saved state is
// always up to date, even when Enter is pressed before the field loses focus. Selects and
// checkboxes run on "change".

function runDelegatedAction(actions, element) {
  const actionName = element.dataset.action;
  if (actionName === undefined) {
    return;
  }
  const action = actions[actionName];
  if (action === undefined) {
    console.warn("no handler for data-action:", actionName);
    return;
  }
  const row = Number(element.dataset.row);
  const item = Number(element.dataset.item);
  action(element, row, item);
}

function isTextInput(element) {
  return element.tagName === "INPUT" && element.type !== "checkbox";
}

function bindActions(container, actions) {
  container.addEventListener("click", function (event) {
    const button = event.target.closest("button[data-action]");
    if (button !== null) {
      runDelegatedAction(actions, button);
    }
  });

  container.addEventListener("input", function (event) {
    if (isTextInput(event.target)) {
      runDelegatedAction(actions, event.target);
    }
  });

  container.addEventListener("change", function (event) {
    if (!isTextInput(event.target)) {
      runDelegatedAction(actions, event.target);
    }
  });
}

// Attaches a click handler to the element with the given id.
// The handler is called with no arguments.
function bindClick(elementId, handler) {
  document.getElementById(elementId).addEventListener("click", function () {
    handler();
  });
}

// Command line
//
// Each tool shows the query it ran as a command, which can also be edited and run:
//
//   $ dexgrep --gen 9 --moves thunderbolt.stab --sort spatk.desc
//
// The command is just another way of writing the share URL: every "--key value" pair is
// one URL query parameter (?gen=9&moves=thunderbolt.stab&sort=spatk.desc). So running a
// typed command only means turning it into URL params and loading them, the same way a
// shared link is loaded. URL values never contain spaces (they use , : and . as
// separators), so the command can simply be split on spaces.
//
// Each page using this has an <input id="command-input"> and a <small id="command-error">.

const COMMAND_NAME = "dexgrep";

// "champions" is easier to read and type than its internal generation number (31).
const CHAMPIONS_COMMAND_VALUE = "champions";

// Turns URL params into command text, e.g. "dexgrep --gen 9 --moves thunderbolt".
function commandFromParams(params) {
  const words = [COMMAND_NAME];
  for (const [key, value] of params) {
    let shownValue = value;
    if (key === "gen" && value === String(CHAMPIONS_GEN)) {
      shownValue = CHAMPIONS_COMMAND_VALUE;
    }
    // A space would split the value into two words. Spaces in names become "-" when
    // the query runs anyway (see normalizeSlug), so this doesn't change the meaning.
    shownValue = shownValue.trim().replace(/\s+/g, "-");
    words.push("--" + key, shownValue);
  }
  return words.join(" ");
}

// Turns command text back into URL params. allowedKeys lists the options the page knows.
// Returns { params } when the command is valid, or { error } describing the problem.
// Checking the values themselves is left to the page, exactly as with a shared URL.
function paramsFromCommand(text, allowedKeys) {
  // Phone keyboards often "fix" what is typed: capitalizing the first letter, and (on
  // iPhones) turning "--" into a long dash. So long dashes are turned back into "--",
  // and "dexgrep", option names and "champions" are matched in any letter case.
  // Other values are left exactly as typed.
  const cleanedText = text.replace(/[\u2013\u2014]/g, "--");
  const words = cleanedText.trim().split(/\s+/);
  const params = new URLSearchParams();

  // A leading "$" and the "dexgrep" name are allowed, but not required.
  let index = 0;
  if (words[index] === "$") {
    index += 1;
  }
  if (
    words[index] !== undefined &&
    words[index].toLowerCase() === COMMAND_NAME
  ) {
    index += 1;
  }

  while (index < words.length) {
    const word = words[index];

    if (word === "") {
      // An empty command splits into [""]. Nothing to read.
      index += 1;
      continue;
    }

    if (!word.startsWith("--")) {
      return { error: `unexpected '${word}' (options look like --key value)` };
    }

    const key = word.slice(2).toLowerCase();
    if (!allowedKeys.includes(key)) {
      const optionList = allowedKeys.map((allowedKey) => "--" + allowedKey);
      return {
        error: `unknown option '${word}' (options: ${optionList.join(" ")})`,
      };
    }

    const value = words[index + 1];
    if (value === undefined || value.startsWith("--")) {
      return { error: `missing value after '${word}'` };
    }

    let paramValue = value;
    if (key === "gen" && value.toLowerCase() === CHAMPIONS_COMMAND_VALUE) {
      paramValue = String(CHAMPIONS_GEN);
    }
    params.append(key, paramValue);
    index += 2;
  }

  return { params };
}

// Keeping the form and the command line in sync
//
//   form -> command:  after any change to the form, the command is rebuilt from the
//                     form's current state (see bindFormToCommand).
//   command -> form:  while typing, a complete and valid command is copied into the
//                     form without running it. Enter runs it (see bindCommandInput).
//
// Neither direction triggers the other: the form is only changed by code while the user
// types a command (which fires no events), and the command is only rewritten after the
// user changes the form.

// Returns a copy of params with only the allowedKeys in it. Used to show a page's URL
// as a command without unrelated parameters (such as tracking ids added by other sites).
function knownParams(params, allowedKeys) {
  const known = new URLSearchParams();
  for (const [key, value] of params) {
    if (allowedKeys.includes(key)) {
      known.append(key, value);
    }
  }
  return known;
}

// For a shared link or typed command: says which of its options could not be used,
// e.g. ["--format 2026-11:gen9vgc..."]. Does nothing when the list is empty.
function showLeftOutOptions(options) {
  if (options.length > 0) {
    showCommandError(
      `left out ${options.join(", ")} (not found, or its data failed to load)`,
    );
  }
}

// Shows the command for the given params, and clears any old error. An empty form
// leaves the line empty, so its placeholder (an example command) shows, as on a fresh page.
function showCommand(params) {
  let command = "";
  if (params.toString() !== "") {
    command = commandFromParams(params);
  }
  document.getElementById("command-input").value = command;
  document.getElementById("command-error").textContent = "";
}

function showCommandError(message) {
  document.getElementById("command-error").textContent =
    COMMAND_NAME + ": " + message;
}

// buildParams() returns the URL params for the form's current state.
// The listeners are on the document, so they run after the form's own listeners
// (which are on the form elements and containers) have already updated the state.
function bindFormToCommand(buildParams) {
  function updateCommand(event) {
    if (event.target.id === "command-input") {
      return;
    }
    showCommand(buildParams());
  }
  document.addEventListener("input", updateCommand);
  document.addEventListener("change", updateCommand);
  // Of all clicks, only button clicks change the form ("+ row", "x", "example", the sort
  // headers...). Ignoring other clicks means clicking on a blank part of the page doesn't
  // replace a command that is still being typed.
  document.addEventListener("click", function (event) {
    if (event.target.closest("button") !== null) {
      updateCommand(event);
    }
  });
}

// previewCommand(params) copies a typed command into the form without running it.
// runCommand(params) does the same and then runs the query (on Enter).
// Errors are only shown on Enter, so they don't flash up while a word is half typed.
function bindCommandInput(allowedKeys, previewCommand, runCommand) {
  const input = document.getElementById("command-input");

  input.addEventListener("input", function () {
    document.getElementById("command-error").textContent = "";
    const result = paramsFromCommand(input.value, allowedKeys);
    if (result.error === undefined) {
      previewCommand(result.params);
    }
  });

  input.addEventListener("keydown", function (event) {
    if (event.key !== "Enter") {
      return;
    }
    // Stop the page-wide Enter handler (bindEnterKey) from also running the query.
    event.stopPropagation();

    const notReadyMessage = dataNotReadyMessage();
    if (notReadyMessage !== "") {
      showCommandError(notReadyMessage);
      return;
    }

    const result = paramsFromCommand(input.value, allowedKeys);
    if (result.error !== undefined) {
      showCommandError(result.error);
      return;
    }
    runCommand(result.params);
  });
}

// Restoring a shared link or a typed command has to wait for data to load (such as its
// Smogon format). If another one starts meanwhile (Enter pressed again), only the newest
// may go on to run: the form now holds the newer one, whose format is still loading.
// startRestore() gives a restore its number. After each wait, a restore checks
// isLatestRestore(number) and stops if a newer one has started.
let latestRestore = 0;

function startRestore() {
  latestRestore += 1;
  return latestRestore;
}

function isLatestRestore(restoreNumber) {
  return restoreNumber === latestRestore;
}

// URL helpers

function setURLParams(params) {
  const qs = params.toString().replace(/%2C/gi, ",").replace(/%3A/gi, ":");
  if (qs) {
    history.replaceState(null, "", "?" + qs);
  } else {
    clearURLParams();
  }
}

function clearURLParams() {
  history.replaceState(null, "", window.location.pathname);
}

// Saves the form into the URL query string and the command line, after it is run.
// buildParams() returns the URL params for the form's current state.
function saveFormToURL(buildParams) {
  const params = buildParams();
  setURLParams(params);
  showCommand(params);
}

// Binds the Enter key to a callback, ignoring presses on buttons, selects, and links
// (Enter already activates those), and in text boxes (Enter starts a new line there).
function bindEnterKey(callback) {
  const IGNORED_TAGS = ["BUTTON", "SELECT", "A", "TEXTAREA"];
  document.addEventListener("keydown", function (event) {
    if (event.key !== "Enter") {
      return;
    }
    if (IGNORED_TAGS.includes(event.target.tagName)) {
      return;
    }
    callback();
  });
}

// Briefly shows a message on a button, then puts its label back.
function flashButtonText(button, message) {
  // The real label is remembered only the first time. Otherwise pressing the button
  // again while a message shows would remember the message, and the button would keep it.
  if (button.dataset.label === undefined) {
    button.dataset.label = button.textContent;
  }
  button.textContent = message;
  setTimeout(function () {
    button.textContent = button.dataset.label;
  }, 1500);
}

// Wires up a page's share button (#share-button). It shares what the form (and the
// command line) shows now, even if it hasn't been run yet. buildParams() returns the URL
// params for the form, as for bindFormToCommand.
function bindShareButton(buildParams) {
  const shareButton = document.getElementById("share-button");
  shareButton.addEventListener("click", function () {
    setURLParams(buildParams());
    shareCurrentURL(shareButton);
  });
}

// Share the current page URL via the native share sheet, or copy to clipboard as fallback.
// `button` is the triggering element (used for "copied!" feedback on clipboard fallback).
function shareCurrentURL(button) {
  const url = window.location.href;
  if (navigator.share) {
    // Closing the share sheet without sharing also rejects, so errors are ignored.
    navigator.share({ title: document.title, url }).catch(function () {});
    return;
  }
  // The clipboard is only available on https pages (and localhost).
  if (navigator.clipboard === undefined) {
    flashButtonText(button, "copy failed");
    return;
  }
  navigator.clipboard.writeText(url).then(
    function () {
      flashButtonText(button, "copied!");
    },
    function () {
      flashButtonText(button, "copy failed");
    },
  );
}

// Type Effectiveness

// Returns the appropriate type chart for a given generation (0 = current gen 9).
function getTypeChart(gen) {
  if (!gen || gen >= 6) return TYPE_CHART;
  if (gen === 1) return TYPE_CHART_GEN1;
  return TYPE_CHART_GEN2_5; // gen 2–5
}

// Returns the subset of ALL_TYPES that existed in the given generation.
// Used to restrict type matchup calculations and display to relevant types only.
function typesExistingInGen(gen) {
  if (!gen || gen >= 6) return ALL_TYPES;
  if (gen === 1)
    return ALL_TYPES.filter(
      (t) => t !== "dark" && t !== "steel" && t !== "fairy",
    );
  return ALL_TYPES.filter((t) => t !== "fairy"); // gen 2–5: no fairy
}

// Raw chart effectiveness of an attack type against a list of defending types.
// Does not account for abilities. Uses the type chart appropriate for the given gen.
function chartEffectiveness(attackType, types, gen = 0) {
  const chart = getTypeChart(gen);
  const row = chart[attackType] || {};
  let mult = 1;
  for (const t of types) {
    // Types missing from the row take normal (1x) damage.
    if (row[t] !== undefined) {
      mult *= row[t];
    }
  }
  return mult;
}

// Full type effectiveness including ability modifiers.
// The pokemon object should already have gen-adjusted types and abilities before being passed here;
// gen is used only to select the correct type chart for chartEffectiveness.
function typeEffectiveness(attackType, pokemon, gen = 0) {
  for (const ability of pokemon.abilities) {
    if (
      ABILITY_TYPE_IMMUNITIES[ability] === attackType &&
      abilityAffectsMatchups(ability, gen)
    ) {
      return 0;
    }
  }

  let mult = chartEffectiveness(attackType, pokemon.types, gen);

  for (const ability of pokemon.abilities) {
    if ((ABILITY_TYPE_HALVINGS[ability] || []).includes(attackType)) {
      mult *= 0.5;
    }
    if (
      ABILITY_TYPE_BOOSTS[ability] &&
      ABILITY_TYPE_BOOSTS[ability][attackType]
    ) {
      mult *= ABILITY_TYPE_BOOSTS[ability][attackType];
    }
  }

  // Delta Stream (Mega Rayquaza): a move that would be super effective against the
  // Flying type is neutral against it instead (Ice does 2x to Dragon/Flying, not 4x).
  if (
    pokemon.abilities.includes("delta-stream") &&
    pokemon.types.includes("flying") &&
    chartEffectiveness(attackType, ["flying"], gen) === 2
  ) {
    mult *= 0.5;
  }

  // Wonder Guard: only super-effective moves land (checked after other modifiers)
  if (pokemon.abilities.includes("wonder-guard") && mult < 2) {
    return 0; // common shedninja L
  }

  return mult;
}

function abilityChangesMatchup(attackType, pokemon, gen = 0) {
  return (
    chartEffectiveness(attackType, pokemon.types, gen) !==
    typeEffectiveness(attackType, pokemon, gen)
  );
}

// Groups all attacking types by their effectiveness against the given pokemon.
// Only checks types that existed in the given generation.
function typeMatchups(pokemon, gen = 0) {
  const groups = { immune: [], quarter: [], half: [], double: [], quad: [] };
  for (const type of typesExistingInGen(gen)) {
    const eff = typeEffectiveness(type, pokemon, gen);
    if (eff === 0) {
      groups.immune.push(type);
    } else if (eff <= 0.25) {
      groups.quarter.push(type);
    } else if (eff <= 0.5) {
      groups.half.push(type);
    } else if (eff >= 4) {
      groups.quad.push(type);
    } else if (eff >= 2) {
      groups.double.push(type);
    }
  }
  return groups;
}

// Display utilities

function typeBadge(type) {
  return `<span class="tb t-${type}">${type}</span>`;
}

// Header cells for a grid with one column per type (short, colored type names).
function typeHeaderCells(types) {
  return types
    .map(
      (type) =>
        `<th class="t-${type}" title="${type}">${TYPE_SHORT[type]}</th>`,
    )
    .join("");
}

// A table row with one cell across every column, shown in place of results,
// e.g. "calculate to see results".
function tableMessageRow(columnCount, message) {
  return `<tr><td colspan="${columnCount}">${escapeHTML(message)}</td></tr>`;
}

// Fills a team grid (the matchups and coverage tables): a "pokémon" column, then one
// column per type. The type columns change with the generation, so the table is built
// here instead of in the page's HTML. bodyRows is the HTML of its rows.
function renderTeamGrid(elementId, types, bodyRows) {
  document.getElementById(elementId).innerHTML = `
    <table>
      <thead><tr><th class="sticky-col">pokémon</th>${typeHeaderCells(types)}</tr></thead>
      <tbody>${bodyRows}</tbody>
    </table>
  `;
}

// A count row at the bottom of a team grid, such as "# weak": one count per type column.
// classForCount(count) gives each cell's color class (see the two functions below).
function teamGridCountRow(label, counts, classForCount) {
  const cells = counts
    .map(function (count) {
      return `<td class="${classForCount(count)}">${count}</td>`;
    })
    .join("");
  return `<tr class="agg-row"><td class="sticky-col">${escapeHTML(label)}</td>${cells}</tr>`;
}

// Count colors for something bad, such as a shared weakness: redder the more team
// members it applies to (1, 2, or 3 or more). No color for 0.
function badCountClass(count) {
  if (count === 0) {
    return "";
  }
  if (count === 1) {
    return "agg-w1";
  }
  if (count === 2) {
    return "agg-w2";
  }
  return "agg-w3";
}

// Count colors for something good, such as a resistance: greener the more team members
// it applies to (1, 2, or 3 or more). No color for 0.
function goodCountClass(count) {
  if (count === 0) {
    return "";
  }
  if (count === 1) {
    return "agg-r1";
  }
  if (count === 2) {
    return "agg-r2";
  }
  return "agg-r3";
}

function effClass(mult) {
  if (mult === 0) return "eff-0";
  if (mult <= 0.25) return "eff-025";
  if (mult <= 0.5) return "eff-05";
  if (mult >= 4) return "eff-4";
  if (mult >= 2) return "eff-2";
  return "";
}

function effLabel(mult) {
  if (mult === 0) return "0";
  if (mult <= 0.25) return "¼";
  if (mult <= 0.5) return "½";
  if (mult >= 4) return "4";
  if (mult >= 2) return "2";
  return "";
}

// Pokemon data utilities

function bst(pokemon) {
  return Object.values(pokemon.stats).reduce((sum, n) => sum + n, 0);
}

function statValue(pokemon, key) {
  if (key === "id") return pokemon.id;
  if (key === "bst") return bst(pokemon);
  return pokemon.stats[key] || 0;
}

// PokeAPI

const POKEAPI = "https://pokeapi.co/api/v2";
// Increment this to bust all locally cached Pokémon data (e.g. after a schema change).
const CACHE_KEY = "dg5";

// prettier-ignore
const POKEAPI_STAT_KEYS = {
  hp: "hp", attack: "atk", defense: "def",
  "special-attack": "spatk", "special-defense": "spdef", speed: "speed",
};

let cachedMoveTypes = storageGet(CACHE_KEY + "_mt") || {}; // move name -> type
// move name -> damage class: "physical", "special" or "status" (status moves don't hit)
let cachedMoveClasses = storageGet(CACHE_KEY + "_mc") || {};
let pokemonDatabase = {};
let isReady = false;
// True when the Pokémon data could not be loaded at all (for example when offline).
let dataLoadFailed = false;

// Returns why the Pokémon data can't be used yet, or "" when it is ready.
function dataNotReadyMessage() {
  if (isReady) {
    return "";
  }
  if (dataLoadFailed) {
    return "pokémon data failed to load - reload the page to try again";
  }
  return "still loading pokémon data, try again in a moment";
}

// Every move and ability name in pokemonDatabase. Filled in by buildDataLists() once the
// data is loaded, and used to validate what the user typed.
let knownMoveNames = new Set();
let knownAbilityNames = new Set();

// Generation-aware Pokemon helpers

// Returns true if a move (stored as a generation bitmask) was learnable in the given generation.
// The bitmask has bit N-1 set for each generation N where the move was available.
function moveAvailableInGen(genBits, gen) {
  return (genBits & (1 << (gen - 1))) !== 0;
}

// Returns the generation bitmask of a move the Pokémon can learn, or 0 if it can't learn it.
function moveGenBits(pokemon, moveName) {
  const genBits = pokemon.moves[moveName];
  if (genBits === undefined) {
    return 0;
  }
  return genBits;
}

// Returns the Pokemon's types as they were in the given generation.
// pastTypes entries are sorted ascending by upToGen, so the first entry whose
// upToGen >= gen gives us the types that applied at that point in history.
function pokemonTypesForGen(pokemon, gen) {
  if (!gen) return pokemon.types;
  for (const { upToGen, types } of pokemon.pastTypes) {
    if (gen <= upToGen) return types;
  }
  return pokemon.types;
}

// Returns the Pokemon's ability list as it was in the given generation.
// Abilities were introduced in gen 3, so gens 1 and 2 always return an empty list.
// For gen 3+, we start from the current ability slots and apply past overrides.
// Entries are sorted ascending so the closest applicable entry (smallest upToGen >= gen)
// wins for each slot (later entries for the same slot are ignored).
function pokemonAbilitiesForGen(pokemon, gen) {
  if (!gen) return pokemon.abilities;
  if (gen <= 2) return [];

  const slotMap = { ...pokemon.abilitySlots };
  const appliedSlots = new Set();

  for (const { upToGen, slotOverrides } of pokemon.pastAbilities) {
    if (gen <= upToGen) {
      for (const [slot, name] of Object.entries(slotOverrides)) {
        if (!appliedSlots.has(slot)) {
          slotMap[slot] = name; // name is null if this slot didn't exist yet
          appliedSlots.add(slot);
        }
      }
    }
  }

  return Object.keys(slotMap)
    .sort((a, b) => Number(a) - Number(b))
    .map((slot) => slotMap[slot])
    .filter(Boolean);
}

// Returns the Pokemon's base stats as they were in the given generation.
// Entries are sorted ascending so the closest applicable entry (smallest upToGen >= gen)
// wins for each stat (later entries for the same stat are ignored).
function pokemonStatsForGen(pokemon, gen) {
  if (!gen) return pokemon.stats;
  const stats = { ...pokemon.stats };
  const appliedStats = new Set();

  for (const { upToGen, statOverrides } of pokemon.pastStats) {
    if (gen <= upToGen) {
      for (const [stat, value] of Object.entries(statOverrides)) {
        if (!appliedStats.has(stat)) {
          stats[stat] = value;
          appliedStats.add(stat);
        }
      }
    }
  }
  return stats;
}

// Returns a copy of the Pokemon with its types, abilities, and stats set to their
// values for the given generation. Callers should use this result everywhere instead
// of the raw pokemon object when a generation is selected.
function pokemonForGen(pokemon, gen) {
  if (!gen) return pokemon;
  return {
    ...pokemon,
    types: pokemonTypesForGen(pokemon, gen),
    abilities: pokemonAbilitiesForGen(pokemon, gen),
    stats: pokemonStatsForGen(pokemon, gen),
  };
}

// Returns true if the given pokemon existed in the given generation.
// Checks dex number range, then learnset data for alternate forms.
// Falls back to hard minimums for known form types with no learnset in PokeAPI.
function pokemonExistsInGen(pokemon, gen) {
  if (!gen) return true;
  if (pokemon.id > GENERATION_MAX_DEX[gen]) return false;
  if (pokemon.form) {
    const moveBits = Object.values(pokemon.moves);
    if (moveBits.length > 0) {
      // Bitmask of every generation up to `gen`. At CHAMPIONS_GEN (31) this is
      // (1 << 31) - 1, which in signed 32-bit math is 0x7FFFFFFF: bits 0 through
      // 30, i.e. all real generations including champions. A form counts as
      // existing if it can learn any move within that range.
      const mask = (1 << gen) - 1;
      if (!moveBits.some((bits) => (bits & mask) !== 0)) return false;
    } else {
      if (pokemon.form === "gmax" && gen < 8) return false;
      if (pokemon.form.startsWith("mega") && gen < 6) return false;
    }
  }
  return true;
}

// Filter and lookup utilities

function pokeapiName(pokemon) {
  if (pokemon.form) {
    return pokemon.baseName + "-" + pokemon.form;
  }
  return pokemon.baseName;
}

// Name maps
//
// Smogon and Pokémon Showdown names mostly turn into PokeAPI names by a simple rule:
// lowercase, with spaces replaced by "-" ("Rotom-Wash" -> "rotom-wash"). The files in
// maps/ list the names the rule gets wrong:
//   maps/pokemon.json  Pokémon names ("Mr. Mime" -> "mr-mime", "Aegislash" -> both
//                      "aegislash-shield" and "aegislash-blade"), used by usage stats
//                      and team import
//   maps/moves.json    move names ("Vise Grip" -> "vice-grip"), used by team import
//   maps/items.json    held items, other than Mega Stones, that change a Pokémon's form
//                      in battle ("Red Orb": Groudon -> "groudon-primal"), used by
//                      team import
// scripts/check-data.mjs checks all three against PokeAPI, Showdown and Smogon.

const NAME_MAP_FILES = {
  pokemon: "maps/pokemon.json",
  moves: "maps/moves.json",
  items: "maps/items.json",
};
let nameMaps = null;

// Downloads one map from maps/, or returns null if it can't.
async function loadNameMap(path) {
  try {
    return await fetchJSON(SITE_ROOT_URL + path);
  } catch (error) {
    console.warn("could not load " + path + ":", error.message);
    return null;
  }
}

// Returns all three maps: { pokemon, moves, items }, downloading them the first time.
// A map that can't be downloaded is empty, so its names fall back to the simple rule.
// The failure isn't remembered, so the next call tries to download it again.
async function loadNameMaps() {
  if (nameMaps !== null) {
    return nameMaps;
  }
  const keys = Object.keys(NAME_MAP_FILES);
  const downloaded = await Promise.all(
    keys.map(function (key) {
      return loadNameMap(NAME_MAP_FILES[key]);
    }),
  );
  const maps = {};
  let allLoaded = true;
  keys.forEach(function (key, index) {
    if (downloaded[index] === null) {
      maps[key] = {};
      allLoaded = false;
    } else {
      maps[key] = downloaded[index];
    }
  });
  if (allLoaded) {
    nameMaps = maps;
  }
  return maps;
}

// Converts a Smogon display name to one or more PokeAPI slugs, using maps/pokemon.json.
// Returns an array: usually one slug, sometimes two (e.g. gender forms), never zero
// (unless the name is explicitly mapped to null in maps/pokemon.json, meaning we have
// no mapping for it yet).
function smogonNameToSlugs(name, map) {
  if (Object.hasOwn(map, name)) {
    const mapped = map[name];
    if (mapped === null) {
      return []; // known gap - needs an entry in maps/pokemon.json
    }
    if (Array.isArray(mapped)) {
      return mapped;
    }
    return [mapped];
  }
  // Default: lowercase, with spaces replaced by hyphens
  return [normalizeSlug(name)];
}

// Fetches a move's type and damage class from PokeAPI, unless they are already cached.
async function cacheMoveData(name) {
  if (cachedMoveTypes[name] && cachedMoveClasses[name]) {
    return;
  }
  const data = await fetchJSON(`${POKEAPI}/move/${name}`);
  cachedMoveTypes[name] = data.type.name;
  cachedMoveClasses[name] = data.damage_class.name;
  storageSet(CACHE_KEY + "_mt", cachedMoveTypes);
  storageSet(CACHE_KEY + "_mc", cachedMoveClasses);
}

function parsePokemon(data) {
  // Base stats
  const stats = {};
  for (const s of data.stats) {
    if (POKEAPI_STAT_KEYS[s.stat.name]) {
      stats[POKEAPI_STAT_KEYS[s.stat.name]] = s.base_stat;
    }
  }

  // Current abilities stored as both a flat array (for compatibility) and a slot-keyed
  // map. The slot map is needed to apply per-generation ability overrides correctly.
  const abilities = [];
  const abilitySlots = {};
  const sortedAbilities = [...data.abilities].sort((a, b) => a.slot - b.slot);
  for (const a of sortedAbilities) {
    if (a.ability) {
      abilities.push(a.ability.name);
      abilitySlots[a.slot] = a.ability.name;
    }
  }

  // Moves stored as a generation bitmask: bit N-1 is set if the move was learnable
  // in generation N. This lets us efficiently check move availability per gen.
  const moves = {};
  for (const m of data.moves) {
    let genBits = 0;
    for (const vgd of m.version_group_details) {
      const gen = VERSION_GROUP_TO_GEN[vgd.version_group.name];
      if (gen) {
        genBits |= 1 << (gen - 1);
      }
    }
    if (genBits > 0) {
      moves[m.move.name] = genBits;
    }
  }

  // Past types: each entry means "the Pokemon used these types up to and including
  // this generation." Sorted ascending so pokemonTypesForGen can find the first match.
  const pastTypes = (data.past_types || [])
    .map((entry) => ({
      upToGen: GENERATION_NUMBER[entry.generation.name],
      types: entry.types.map((t) => t.type.name),
    }))
    .filter((e) => e.upToGen)
    .sort((a, b) => a.upToGen - b.upToGen);

  // Past abilities: each entry records which ability slots were different (or absent)
  // up to and including that generation. Only the changed slots are listed per entry.
  // Sorted ascending so pokemonAbilitiesForGen can find the closest applicable entry.
  const pastAbilities = (data.past_abilities || [])
    .map((entry) => ({
      upToGen: GENERATION_NUMBER[entry.generation.name],
      slotOverrides: Object.fromEntries(
        entry.abilities.map(function (slotEntry) {
          // A null ability means this slot did not exist yet in that generation.
          let abilityName = null;
          if (slotEntry.ability) {
            abilityName = slotEntry.ability.name;
          }
          return [slotEntry.slot, abilityName];
        }),
      ),
    }))
    .filter((e) => e.upToGen)
    .sort((a, b) => a.upToGen - b.upToGen);

  // Past stats: each entry means "the Pokemon had these base stats up to and
  // including this generation." The gen 1 "special" stat (before the spatk/spdef
  // split in gen 2) is mapped to both spatk and spdef.
  // Sorted ascending so pokemonStatsForGen can find the closest applicable entry.
  const pastStats = (data.past_stats || [])
    .map((entry) => {
      const upToGen = GENERATION_NUMBER[entry.generation.name];
      if (!upToGen) return null;
      const statOverrides = {};
      for (const s of entry.stats) {
        if (s.stat.name === "special") {
          statOverrides.spatk = s.base_stat;
          statOverrides.spdef = s.base_stat;
        } else if (POKEAPI_STAT_KEYS[s.stat.name]) {
          statOverrides[POKEAPI_STAT_KEYS[s.stat.name]] = s.base_stat;
        }
      }
      return { upToGen, statOverrides };
    })
    .filter(Boolean)
    .sort((a, b) => a.upToGen - b.upToGen);

  const baseName = data.species.name;
  const apiName = data.name;
  let form;
  if (apiName === baseName) {
    form = "";
  } else if (apiName.startsWith(baseName + "-")) {
    form = apiName.slice(baseName.length + 1);
  } else {
    form = apiName;
  }

  // Use the species URL ID so forms/megas share their base national dex number
  const id = parseInt(data.species.url.split("/").slice(-2, -1)[0], 10);

  return {
    id,
    baseName,
    form,
    types: data.types.map((t) => t.type.name),
    abilities,
    abilitySlots,
    stats,
    moves,
    pastTypes,
    pastAbilities,
    pastStats,
  };
}

function setStatus(text) {
  const el = document.getElementById("status");
  if (el) {
    el.textContent = text;
  }
}

function setProgress(value) {
  const el = document.getElementById("prog");
  if (el) {
    el.value = value;
  }
}

function readyStatus() {
  const date = storageGet(CACHE_KEY + "_date");
  let text = `ready - ${Object.keys(pokemonDatabase).length} pokémon`;
  if (date) text += ` - cached ${date}`;
  return text;
}

// pokemonDatabase is keyed by each Pokémon's PokeAPI id. Copy that id onto the Pokémon
// object itself, so code that only has the object (such as spriteImage) can use it.
// This is done on load instead of in parsePokemon, so already-cached data works too.
function addApiIds() {
  for (const [key, pokemon] of Object.entries(pokemonDatabase)) {
    pokemon.apiId = Number(key);
  }
}

function onReady() {
  isReady = true;
  addApiIds();
  buildDataLists();
  setProgress(100);
  document.body.classList.remove("loading");
  setStatus(readyStatus());
}

// How many Pokémon are requested from PokeAPI at the same time.
const POKEMON_FETCH_BATCH_SIZE = 40;

// Fetches every Pokémon in fetchList (in batches) and stores it in pokemonDatabase.
// statusLabel is shown in the status bar, e.g. "fetching 120/1350...".
// Returns the entries that failed to load, so the caller can retry them.
async function fetchPokemonList(fetchList, statusLabel) {
  const failed = [];
  let done = 0;

  for (
    let start = 0;
    start < fetchList.length;
    start += POKEMON_FETCH_BATCH_SIZE
  ) {
    const batch = fetchList.slice(start, start + POKEMON_FETCH_BATCH_SIZE);

    await Promise.all(
      batch.map(async function (entry) {
        try {
          const data = await fetchJSON(entry.url);
          pokemonDatabase[entry.id] = parsePokemon(data);
        } catch (error) {
          console.warn("failed to fetch", entry.name, error.message);
          failed.push(entry);
        }
      }),
    );

    done += batch.length;
    setProgress((done / fetchList.length) * 100);
    setStatus(`${statusLabel} ${done}/${fetchList.length}...`);
  }

  return failed;
}

// Returns the given date as "YYYY-MM-DD", in the user's own time zone.
// (toISOString() would give the date in UTC, which is a day ahead in US evenings.)
function localDateText(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Returns the current local date and time as "YYYY-MM-DD HH:MM".
function currentDateTimeText() {
  const now = new Date();
  const time = now.toTimeString().slice(0, 5);
  return localDateText(now) + " " + time;
}

// Called when no Pokémon data could be loaded. The tools can't run without it, so
// loading stops and the status bar says what happened.
function onLoadFailed(reason) {
  dataLoadFailed = true;
  document.body.classList.remove("loading");
  setStatus(`error: ${reason} - reload the page to try again`);
}

// Loads the Pokémon data, from the browser cache or from PokeAPI.
// When it finishes, isReady is true, or dataLoadFailed is true if nothing could be loaded.
// Network failures are shown in the status bar instead of being thrown.
async function loadData() {
  document.body.classList.add("loading");
  setStatus("loading...");

  // If the cache key is missing or outdated, wipe all dg* data and force a fresh fetch.
  // "cache_key" is stored as a plain string (not JSON), so it uses the string helpers.
  const storedCacheKey = storageGetString("cache_key");
  if (storedCacheKey !== CACHE_KEY) {
    for (const key of storageKeys()) {
      if (key.startsWith("dg")) {
        storageRemove(key);
      }
    }
    storageSetString("cache_key", CACHE_KEY);
  }

  const cached = storageGet(CACHE_KEY + "_db");
  if (cached) {
    pokemonDatabase = cached;
    onReady();
    return;
  }

  let listResponse;
  try {
    listResponse = await fetchJSON(`${POKEAPI}/pokemon?limit=100000`);
  } catch (error) {
    onLoadFailed(`could not reach PokéAPI (${error.message})`);
    return;
  }
  const fetchList = listResponse.results.map(function (entry) {
    return {
      name: entry.name,
      url: entry.url,
      id: parseInt(entry.url.split("/").slice(-2, -1)[0], 10),
    };
  });

  let failed = await fetchPokemonList(fetchList, "fetching");

  // Failures are usually temporary (for example PokeAPI rate limiting), so retry them once.
  if (failed.length > 0) {
    failed = await fetchPokemonList(failed, "retrying");
  }

  if (Object.keys(pokemonDatabase).length === 0) {
    onLoadFailed("no pokémon could be loaded from PokéAPI");
    return;
  }

  onReady();

  // Never cache an incomplete database: it would stay cached until the user refreshes,
  // and refreshing is limited to once a day.
  if (failed.length > 0) {
    setStatus(
      `${failed.length} pokémon failed to load, so data was not cached - reload the page to try again`,
    );
    return;
  }

  const savedDatabase = storageSet(CACHE_KEY + "_db", pokemonDatabase);
  if (!savedDatabase) {
    setStatus(
      "ready, but data could not be cached (browser storage is full or disabled), so it will be downloaded again next visit",
    );
    return;
  }

  // Only record the cache date once the database itself has been saved.
  storageSet(CACHE_KEY + "_date", currentDateTimeText());
  setStatus(readyStatus());
}

function buildDataLists() {
  const abilities = new Set();
  const moves = new Set();
  const pokemonNames = new Set();
  for (const pokemon of Object.values(pokemonDatabase)) {
    for (const ability of pokemon.abilities) {
      abilities.add(ability);
    }
    for (const move of Object.keys(pokemon.moves)) {
      moves.add(move);
    }
    pokemonNames.add(pokeapiName(pokemon));
  }

  knownAbilityNames = abilities;
  knownMoveNames = moves;

  function makeDataList(id, items) {
    const existing = document.getElementById(id);
    if (existing) existing.remove();
    const dl = document.createElement("datalist");
    dl.id = id;
    dl.innerHTML = [...items]
      .sort()
      .map((v) => `<option value="${escapeHTML(v)}">`)
      .join("");
    document.body.appendChild(dl);
  }

  makeDataList("ability-datalist", abilities);
  makeDataList("move-datalist", moves);
  makeDataList("pokemon-datalist", pokemonNames);
}

// Validation helpers (return slugs not found in the database)

function unknownMoveNames(slugs) {
  return slugs.filter(function (slug) {
    return !knownMoveNames.has(slug);
  });
}

function unknownAbilityNames(slugs) {
  return slugs.filter(function (slug) {
    return !knownAbilityNames.has(slug);
  });
}

// Returns the known moves in moveNames that no Pokémon could learn in the given
// generation (for example shadow-ball in gen 1). With no generation selected (0), every
// known move is available. Unknown names are left to unknownMoveNames.
// Champions is skipped: PokéAPI has Champions moves for only some of its Pokémon,
// so a move nobody learns there may still be in the game (e.g. glaive-rush).
function movesNotInGen(moveNames, gen) {
  if (!gen) {
    return [];
  }
  if (gen === CHAMPIONS_GEN) {
    return [];
  }
  const allPokemon = Object.values(pokemonDatabase);
  return moveNames.filter(function (name) {
    if (!knownMoveNames.has(name)) {
      return false;
    }
    const anyPokemonLearnsIt = allPokemon.some(function (pokemon) {
      return moveAvailableInGen(moveGenBits(pokemon, name), gen);
    });
    return !anyPokemonLearnsIt;
  });
}

// Looks up a pokemon by name or API slug (e.g. "charizard-mega-x").
// Exact API name takes priority over base name; both resolved in one pass.
function findPokemonByName(nameInput) {
  const slug = normalizeSlug(nameInput);
  if (!slug) {
    return null;
  }
  let baseMatch = null;
  for (const p of Object.values(pokemonDatabase)) {
    if (pokeapiName(p) === slug) {
      return p;
    }
    if (!baseMatch && p.baseName === slug) {
      baseMatch = p;
    }
  }
  return baseMatch;
}

function refreshData() {
  const today = localDateText(new Date());
  const refreshLog = storageGet("refresh_log") || {};
  const usedToday = refreshLog[today] || 0;
  if (usedToday >= 1) {
    alert("Refresh limit reached (1 per day). Try again tomorrow.");
    return;
  }
  if (!confirm("Clear cached Pokémon data and re-fetch from PokéAPI?")) {
    return;
  }
  // Only today's count is kept, so the log doesn't grow with every day it is used.
  storageSet("refresh_log", { [today]: usedToday + 1 });
  for (const key of storageKeys()) {
    if (key.startsWith(CACHE_KEY)) {
      storageRemove(key);
    }
  }
  window.location.reload();
}

// Display settings (dark mode, sprites)
// Each setting is a checkbox in the header. Turning it on adds a class to <body> (the CSS
// does the rest) and remembers the choice in localStorage.
// Older visits saved "dark" as the string "1", which storageGet reads as the number 1,
// so both old and new values count as "on".

const DARK_SETTING = { storageKey: "dark", bodyClass: "dark" };
const SPRITES_SETTING = { storageKey: "sprites", bodyClass: "show-sprites" };

function isSettingOn(setting) {
  return Boolean(storageGet(setting.storageKey));
}

function changeSetting(setting, on) {
  document.body.classList.toggle(setting.bodyClass, on);
  if (on) {
    storageSet(setting.storageKey, true);
  } else {
    storageRemove(setting.storageKey);
  }
}

// Returns the header checkbox for a setting, already checked if the setting is on.
function settingCheckbox(setting, checkboxId, label) {
  const checked = attributeIf(isSettingOn(setting), "checked");
  return `<label class="setting-label"><input type="checkbox" id="${checkboxId}" ${checked}> ${label}</label>`;
}

function bindSettingCheckbox(setting, checkboxId) {
  const checkbox = document.getElementById(checkboxId);
  checkbox.addEventListener("change", function () {
    changeSetting(setting, checkbox.checked);
  });
}

// Apply saved settings right away, before the page is shown.
if (isSettingOn(DARK_SETTING)) {
  document.body.classList.add(DARK_SETTING.bodyClass);
}
if (isSettingOn(SPRITES_SETTING)) {
  document.body.classList.add(SPRITES_SETTING.bodyClass);
}

// Sprites
//
// PokeAPI's sprite images are named by each Pokémon's PokeAPI id, e.g.
//   .../sprites/pokemon/445.png    garchomp
//   .../sprites/pokemon/10009.png  rotom-wash (forms have their own id)
// That is the same id pokemonDatabase is keyed by, so no extra data has to be fetched.
//
// Sprites are always included in rendered results, and hidden with CSS unless the
// "sprites" setting is on. They use loading="lazy", so hidden sprites are not downloaded.

const SPRITE_BASE_URL =
  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/";

function spriteImage(pokemon) {
  const url = SPRITE_BASE_URL + pokemon.apiId + ".png";
  // alt is empty because the Pokémon's name is always shown right next to the sprite.
  return `<img class="sprite" src="${url}" alt="" width="40" height="40" loading="lazy">`;
}

// Some forms have no sprite image. Hide those instead of showing a broken image icon.
// "error" events don't bubble, so this listens in the capture phase.
document.addEventListener(
  "error",
  function (event) {
    const element = event.target;
    if (element.tagName === "IMG" && element.classList.contains("sprite")) {
      element.classList.add("sprite-missing");
    }
  },
  true,
);

// Teams (team matchups and coverage)

const TEAM_SIZE = 6;
const MOVES_PER_POKEMON = 4;

// The "team" URL param is one text per team slot, separated by commas:
//   ?team=tyranitar,,rotom-wash:levitate
// What a slot's text holds is up to the page. Trailing empty slots are left out, to keep
// links short.

// Joins the slots' texts into a team param. Returns "" when every slot is empty.
function teamParamFromSlotTexts(slotTexts) {
  const texts = slotTexts.slice();
  while (texts.length > 0 && texts[texts.length - 1] === "") {
    texts.pop();
  }
  return texts.join(",");
}

// Splits a team param (or null) into TEAM_SIZE slot texts, "" for each empty slot.
// Slots past TEAM_SIZE are ignored.
function slotTextsFromTeamParam(teamParam) {
  let parts = [];
  if (teamParam !== null) {
    parts = teamParam.split(",");
  }
  const texts = [];
  for (let index = 0; index < TEAM_SIZE; index += 1) {
    if (parts[index] === undefined) {
      texts.push("");
    } else {
      texts.push(parts[index]);
    }
  }
  return texts;
}

// Team import (Pokémon Showdown format)
//
// Teams exported from Pokémon Showdown, or shared on pokepast.es, look like:
//
//   Nickname (Rotom-Wash) (M) @ Sitrus Berry
//   Ability: Levitate
//   Tera Type: Grass
//   EVs: 252 HP / 4 SpA / 252 SpD
//   Calm Nature
//   - Hydro Pump
//   - Will-O-Wisp
//
// Each Pokémon is a block of lines, and blocks are separated by blank lines. Only the
// species, item, ability and moves are read: the rest (EVs, nature, tera type...) doesn't
// change type matchups or coverage. A pokepast.es link can be pasted instead of the text:
// the team is then loaded from pokepast.es. A page with an import box calls bindTeamImport.

// Turns a Showdown move or ability name into a PokeAPI slug:
//   "King's Shield" -> "kings-shield", "Hidden Power [Fire]" -> "hidden-power",
//   "As One (Glastrier)" -> "as-one-glastrier"
function showdownNameToSlug(name) {
  return name
    .toLowerCase()
    .replace(/\[.*?\]/g, "")
    .replace(/[’'.,:()]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

// Turns a Showdown move name into a PokeAPI slug, using maps/moves.json for the moves
// Showdown and PokeAPI spell differently. Hidden Power is written with its type,
// "Hidden Power [Fire]" (or "Hidden Power Fire" in older pastes), but PokeAPI has a single
// "hidden-power" move.
function showdownMoveToSlug(name, moveMap) {
  if (name.toLowerCase().startsWith("hidden power")) {
    return "hidden-power";
  }
  if (Object.hasOwn(moveMap, name)) {
    return moveMap[name];
  }
  return showdownNameToSlug(name);
}

// Turns a Showdown ability name into a PokeAPI slug. Sets from generations without
// abilities say "No Ability", which means the same as leaving the ability out.
function showdownAbilityToSlug(name) {
  const slug = showdownNameToSlug(name);
  if (slug === "no-ability") {
    return "";
  }
  return slug;
}

// Reads a set's first line: "Nickname (Species) (F) @ Item". The nickname, gender and
// item are all optional. Returns { species, item }.
function parseShowdownHeader(line) {
  let rest = line;
  let item = "";
  const itemIndex = rest.lastIndexOf(" @ ");
  if (itemIndex !== -1) {
    item = rest.slice(itemIndex + 3).trim();
    rest = rest.slice(0, itemIndex).trim();
  }

  // Gender, e.g. "Indeedee-F (F)"
  rest = rest.replace(/\s*\((M|F)\)$/, "");

  // With a nickname, the species is in brackets at the end: "Nickname (Species)".
  let species = rest;
  const nicknameMatch = rest.match(/\(([^()]+)\)$/);
  if (nicknameMatch !== null) {
    species = nicknameMatch[1];
  }
  return { species: species.trim(), item };
}

// Splits a Showdown export into its sets: [{ species, item, ability, moves }].
// Names are kept exactly as written; resolveShowdownSet turns them into slugs.
function parseShowdownTeam(text) {
  const sets = [];
  for (const block of text.split(/\r?\n\s*\r?\n/)) {
    // "=== [gen9vgc2026regmc] My Team ===" lines name a team, and are not Pokémon.
    const lines = block
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line !== "" && !line.startsWith("==="));
    if (lines.length === 0) {
      continue;
    }

    const set = parseShowdownHeader(lines[0]);
    set.ability = "";
    set.moves = [];
    for (const line of lines.slice(1)) {
      if (line.startsWith("Ability:")) {
        set.ability = line.slice("Ability:".length).trim();
      } else if (line.startsWith("-") || line.startsWith("~")) {
        // Sample sets sometimes list options: "- Protect / Detect". The first is used.
        const move = line.slice(1).split(" / ")[0].trim();
        if (move !== "") {
          set.moves.push(move);
        }
      }
    }
    sets.push(set);
  }
  return sets;
}

// Finds a Pokémon by its exact PokeAPI name ("venusaur-mega"), or returns null.
// (findPokemonByName also accepts a base name, which is not wanted here.)
function findPokemonByExactName(slug) {
  const pokemon = findPokemonByName(slug);
  if (pokemon !== null && pokeapiName(pokemon) === slug) {
    return pokemon;
  }
  return null;
}

// Finds a held item in maps/items.json, ignoring upper and lower case.
// Returns its entry, { holders, form }, or null.
function findItemForm(itemMap, item) {
  const itemName = item.toLowerCase();
  for (const [mappedItem, itemForm] of Object.entries(itemMap)) {
    if (mappedItem.toLowerCase() === itemName) {
      return itemForm;
    }
  }
  return null;
}

// Returns the form a Pokémon changes into in battle because of its held item, or null:
// a Mega Stone gives its Mega form, and the items in maps/items.json give theirs
// (Primal Groudon, Crowned Zacian...), but only for the Pokémon listed as holders.
// Mega Stones are named after their Pokémon ("Venusaurite", "Charizardite X"), so the
// form is found by name: "<pokemon>-mega", with "-x", "-y" or "-z" for stones with a
// letter. Items that only look like a stone (Eviolite) find no form, so nothing changes.
function battleFormForItem(pokemon, item, itemMap) {
  if (pokemon === null) {
    return null;
  }

  const itemName = item.toLowerCase();
  const candidates = [];
  const itemForm = findItemForm(itemMap, item);
  if (itemForm !== null) {
    if (!itemForm.holders.includes(pokeapiName(pokemon))) {
      return null;
    }
    candidates.push(itemForm.form);
  } else {
    const stoneMatch = itemName.match(/ite(?: ([xyz]))?$/);
    if (stoneMatch === null) {
      return null;
    }
    let suffix = "-mega";
    if (stoneMatch[1] !== undefined) {
      suffix = suffix + "-" + stoneMatch[1];
    }
    // Forms first ("meowstic-female" -> "meowstic-female-mega"), then the base name.
    candidates.push(pokeapiName(pokemon) + suffix);
    candidates.push(pokemon.baseName + suffix);
  }

  for (const candidate of candidates) {
    const form = findPokemonByExactName(candidate);
    if (form !== null) {
      return form;
    }
  }
  return null;
}

// Showdown writes a few species names with characters PokeAPI and Smogon's stats don't
// use: "Farfetch’d" (a curly apostrophe) and "Flabébé" (accents). This turns them into
// "Farfetch'd" and "Flabebe", which maps/pokemon.json and normalizeSlug understand.
function plainSpeciesName(name) {
  return name
    .replace(/’/g, "'")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

// Turns one parsed set into what the tools' forms hold: { name, ability, moves }.
// A Pokémon holding its Mega Stone (or Primal orb) becomes that form, with the form's
// own ability; note then describes the change, otherwise it is "".
// Unknown names are kept as typed, so the tool's own check reports them.
// maps is what loadNameMaps returns.
function resolveShowdownSet(set, maps) {
  const species = plainSpeciesName(set.species);
  let speciesSlug = normalizeSlug(species);
  const mappedSlugs = smogonNameToSlugs(species, maps.pokemon);
  if (mappedSlugs.length > 0) {
    speciesSlug = mappedSlugs[0];
  }

  const pokemon = findPokemonByName(speciesSlug);
  let name = speciesSlug;
  if (pokemon !== null) {
    name = pokeapiName(pokemon);
  }

  let ability = showdownAbilityToSlug(set.ability);
  let note = "";
  const battleForm = battleFormForItem(pokemon, set.item, maps.items);
  if (battleForm !== null) {
    note = `${name} -> ${pokeapiName(battleForm)} (holds ${set.item})`;
    name = pokeapiName(battleForm);
    // The set's ability is the one from before it changed form. Mega and Primal forms
    // have a single ability of their own.
    ability = "";
    if (battleForm.abilities.length === 1) {
      ability = battleForm.abilities[0];
    }
  }

  const moves = set.moves.slice(0, MOVES_PER_POKEMON).map(function (move) {
    return showdownMoveToSlug(move, maps.moves);
  });
  return { name, ability, moves, note };
}

// Reads a pasted Showdown team. Returns { pokemon: [{ name, ability, moves }], notes },
// with at most TEAM_SIZE Pokémon. notes lists anything that was changed or left out.
// readsMoves is true on pages that use the moves (coverage), which adds notes about them.
async function importShowdownTeam(text, readsMoves) {
  const maps = await loadNameMaps();
  const sets = parseShowdownTeam(text);

  const notes = [];
  if (sets.length > TEAM_SIZE) {
    notes.push(
      `the paste has ${sets.length} pokémon, so only the first ${TEAM_SIZE} were imported`,
    );
  }

  const pokemon = [];
  for (const set of sets.slice(0, TEAM_SIZE)) {
    const resolved = resolveShowdownSet(set, maps);
    if (resolved.note !== "") {
      notes.push(resolved.note);
    }
    // PokeAPI only has a Normal type "hidden-power", so the type written in the paste
    // ("Hidden Power [Fire]") is lost. Say so, rather than show Normal coverage silently.
    if (readsMoves && resolved.moves.includes("hidden-power")) {
      notes.push(`${resolved.name}'s hidden power is counted as normal type`);
    }
    pokemon.push(resolved);
  }
  return { pokemon, notes };
}

// A pokepast.es link, such as "https://pokepast.es/5c69fd4d0f100991". The "https://"
// and anything after the paste's id (such as "/raw") are optional.
const POKEPASTE_LINK =
  /^(?:https?:\/\/)?(?:www\.)?pokepast\.es\/([0-9a-z]+)(?:\/\S*)?$/i;

// Returns the paste id from a pokepast.es link, or "" when the text is not one.
function pokepasteIdFromLink(text) {
  const match = text.trim().match(POKEPASTE_LINK);
  if (match === null) {
    return "";
  }
  return match[1];
}

// Loads a paste's team as Showdown text. pokepast.es lets other sites read the "/raw"
// version of a paste (but not its normal page).
async function fetchPokepaste(id) {
  const response = await fetch("https://pokepast.es/" + id + "/raw");
  if (!response.ok) {
    throw new Error("HTTP " + response.status);
  }
  return response.text();
}

// Counts imports, so that only the latest one fills the team: a paste that is slow to
// load must not replace a team imported (or reset) after it was asked for.
let latestTeamImport = 0;

// Empties the import box, and stops an import that is still loading from filling the
// team. Called by the pages' reset buttons.
function clearTeamImport() {
  latestTeamImport += 1;
  document.getElementById("import-text").value = "";
  document.getElementById("import-status").textContent = "";
}

// Wires up a page's import box (#import-text, #import-button, #import-status).
// applyTeam(pokemon) fills the page's form with the imported Pokémon and calculates.
// readsMoves: see importShowdownTeam.
function bindTeamImport(applyTeam, readsMoves) {
  const textBox = document.getElementById("import-text");
  const status = document.getElementById("import-status");

  bindClick("import-button", async function () {
    const notReadyMessage = dataNotReadyMessage();
    if (notReadyMessage !== "") {
      status.textContent = notReadyMessage;
      return;
    }

    latestTeamImport += 1;
    const importNumber = latestTeamImport;

    let teamText = textBox.value;
    const pasteId = pokepasteIdFromLink(teamText);
    if (pasteId !== "") {
      status.textContent = "loading the pokepaste...";
      try {
        teamText = await fetchPokepaste(pasteId);
      } catch (error) {
        // A paste that doesn't exist looks the same as no connection here: pokepast.es
        // doesn't let other sites read its "not found" page.
        console.warn(
          "could not load pokepaste " + pasteId + ":",
          error.message,
        );
        if (importNumber === latestTeamImport) {
          status.textContent =
            "could not load that pokepaste - check the link, or paste the team's text instead";
        }
        return;
      }
    }

    const result = await importShowdownTeam(teamText, readsMoves);
    if (importNumber !== latestTeamImport) {
      return;
    }
    if (result.pokemon.length === 0) {
      status.textContent =
        "no pokémon found - paste a team exported from Pokémon Showdown, or a pokepast.es link";
      return;
    }

    const summary = [`imported ${result.pokemon.length} pokémon`];
    status.textContent = summary.concat(result.notes).join(". ");
    applyTeam(result.pokemon);
  });
}

// Layout

function injectLayout() {
  renderGenSelectOptions();

  const isHome =
    location.pathname === "/" || location.pathname.endsWith("/index.html");

  // Only pages that show sprites get that checkbox. They mark their header with
  // data-sprites: <div id="site-header" data-sprites></div>
  const headerEl = document.getElementById("site-header");
  const showsSprites =
    headerEl !== null && headerEl.hasAttribute("data-sprites");

  let settings = settingCheckbox(DARK_SETTING, "dark-cb", "dark");
  if (showsSprites) {
    settings =
      settings +
      " " +
      settingCheckbox(SPRITES_SETTING, "sprites-cb", "sprites");
  }

  let nav = "";
  if (!isHome) {
    nav = '<nav><a href="../index.html">← home</a></nav>';
  }

  let statusBar = "";
  if (!isHome) {
    statusBar =
      '<div id="status-bar"><small id="status" role="status"></small><progress id="prog" value="0" max="100" aria-label="loading progress"></progress></div>';
  }

  // The site name is the page's heading only on the home page. Each tool page has its
  // own <h1> with the tool's name, right after the header.
  let titleTag = "div";
  if (isHome) {
    titleTag = "h1";
  }

  if (headerEl) {
    headerEl.innerHTML = `
      <div class="site-title-bar">
        <${titleTag} class="site-title">
          DEXGREP
          <small class="tagline">Free and open source advanced Pokémon teambuilding tools</small>
        </${titleTag}>
        <span>${settings}</span>
      </div>
      ${nav}
      ${statusBar}
    `;

    bindSettingCheckbox(DARK_SETTING, "dark-cb");
    if (showsSprites) {
      bindSettingCheckbox(SPRITES_SETTING, "sprites-cb");
    }
  }

  const footerEl = document.getElementById("site-footer");
  if (footerEl) {
    footerEl.innerHTML = `
      <small>Data from <a href="https://pokeapi.co">PokéAPI</a> and <a href="https://www.smogon.com/">Smogon</a> - this site last updated: ${SITE_UPDATED} - <a href="https://github.com/btenc/dexgrep">README and source</a></small>
      <p class="validators">
        <a href="https://validator.w3.org/check?uri=referer"><img src="${SITE_ROOT_URL}assets/valid-html401.png" alt="Valid HTML!"></a>
        <a href="https://jigsaw.w3.org/css-validator/check/referer"><img src="${SITE_ROOT_URL}assets/valid-css.png" alt="Valid CSS!"></a>
      </p>
    `;
  }
}

injectLayout();
