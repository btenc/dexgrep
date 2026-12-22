const RESULT_COLS = 18;

// State

let selectedGen = 0; // 0 = no generation mechanics; 1-9 = specific generation; CHAMPIONS_GEN (31) = champions tier

let nameFilters = []; // [{ mode: "includes"|"excludes"|"is", texts: [] }]
let pokemonTypeFilters = []; // [{ mode: "is"|"is-not", types: [] }]
let moveGroups = []; // [{ moves: [{ name, stab }] }]
let abilityFilter = []; // ability names, OR-ed
let typeFilters = []; // [{ mode, types: [] }]
let statFilters = []; // [{ stat, op, val }]
let selectedFilters = new Set(); // regulation IDs, AND-ed

// Converts text to a whole number, or 0 if it is not a number.
function parseIntOrZero(text) {
  const number = parseInt(text, 10);
  if (Number.isNaN(number)) {
    return 0;
  }
  return number;
}

// Generation selector

// Applies a generation change: removes types that didn't exist yet and re-renders the
// type rows so they only offer types from that generation.
function applySelectedGen(gen) {
  selectedGen = gen;
  pruneTypesForGen(selectedGen);
  renderPokemonTypeRows();
  renderTypeRows();
}

function onGenChange(value) {
  applySelectedGen(parseGen(value));
}

// Regulation / Pokédex filter sets

function renderFilterSets() {
  const container = document.getElementById("filter-rows");

  if (Object.keys(FILTER_DATA).length === 0) {
    if (filtersLoadFailed) {
      container.textContent = "error loading filters";
    } else {
      container.textContent = "loading...";
    }
    return;
  }

  const categories = {};
  for (const [id, meta] of Object.entries(FILTER_DATA)) {
    const category = meta.category || "Other";
    if (!categories[category]) {
      categories[category] = [];
    }
    categories[category].push([id, meta]);
  }

  container.innerHTML = Object.entries(categories)
    .map(([category, filters]) => {
      const hasChecked = filters.some(([id]) => selectedFilters.has(id));
      const checkboxes = filters
        .map(
          ([id, meta]) => `
          <label>
            <input type="checkbox" value="${escapeHTML(id)}" data-action="toggle-filter"
              ${attributeIf(selectedFilters.has(id), "checked")}>
            ${escapeHTML(meta.name || id)}
          </label>
        `,
        )
        .join(" ");
      return `
        <details ${attributeIf(hasChecked, "open")}>
          <summary>${escapeHTML(category)}</summary>
          <div>${checkboxes}</div>
        </details>
      `;
    })
    .join("");
}

function onFilterToggle(filterId, checked) {
  if (!checked) {
    selectedFilters.delete(filterId);
    return;
  }

  selectedFilters.add(filterId);

  // Some filters belong to a generation, so selecting one also selects that generation.
  const meta = FILTER_DATA[filterId];
  if (meta && meta.gen) {
    setGenSelectValue(meta.gen);
    applySelectedGen(meta.gen);
  }
}

// Removes types from active type filter state that don't exist in the given gen (or at
// all, such as a mistyped type in a link). Called whenever the generation changes to
// prevent silently filtering on invalid types. A Pokémon type row left with no types is
// removed, as when its last type is removed by hand. (A type effectiveness row can have
// no types ticked, so it stays.)
function pruneTypesForGen(gen) {
  const valid = new Set(typesExistingInGen(gen));
  for (const filter of pokemonTypeFilters) {
    filter.types = filter.types.filter((type) => valid.has(type));
  }
  pokemonTypeFilters = pokemonTypeFilters.filter(
    (filter) => filter.types.length > 0,
  );
  for (const filter of typeFilters) {
    filter.types = filter.types.filter((type) => valid.has(type));
  }
}

// Name filter

function addNameFilter() {
  nameFilters.push({ mode: "includes", texts: [""] });
  renderNameFilters();
}

function removeNameFilterRow(row) {
  nameFilters.splice(row, 1);
  renderNameFilters();
}

function addTextToNameFilter(row) {
  nameFilters[row].texts.push("");
  renderNameFilters();
}

function removeTextFromNameFilter(row, item) {
  nameFilters[row].texts.splice(item, 1);
  if (nameFilters[row].texts.length === 0) {
    nameFilters.splice(row, 1);
  }
  renderNameFilters();
}

function renderNameFilterText(text, row, item) {
  return `
    ${separatorLabel(item, "or")}
    <input type="text" value="${escapeHTML(text)}" size="18" placeholder="e.g. mega"
      aria-label="name text" data-action="set-text" data-row="${row}" data-item="${item}">
    <button data-action="remove-text" data-row="${row}" data-item="${item}">x</button>
  `;
}

function renderNameFilterRow(filter, row) {
  const texts = filter.texts
    .map((text, item) => renderNameFilterText(text, row, item))
    .join("");

  return `
    ${separatorLabel(row, "AND")}
    <div class="filter-row">
      <select aria-label="name match" data-action="set-mode" data-row="${row}">
        <option value="includes" ${attributeIf(filter.mode === "includes", "selected")}>includes</option>
        <option value="excludes" ${attributeIf(filter.mode === "excludes", "selected")}>excludes</option>
        <option value="is" ${attributeIf(filter.mode === "is", "selected")}>is exactly</option>
      </select>
      ${texts}
      <br>
      <button data-action="add-text" data-row="${row}">+ or</button>
      <button data-action="remove-row" data-row="${row}">- row</button>
    </div>
  `;
}

function renderNameFilters() {
  document.getElementById("name-rows").innerHTML = nameFilters
    .map(renderNameFilterRow)
    .join("");
}

// Pokemon type filter
// When a gen is selected, only show types that existed in that gen.

function addPokemonTypeRow() {
  pokemonTypeFilters.push({ mode: "is", types: ["normal"] });
  renderPokemonTypeRows();
}

function removePokemonTypeRow(row) {
  pokemonTypeFilters.splice(row, 1);
  renderPokemonTypeRows();
}

function addTypeToPokemonTypeRow(row) {
  pokemonTypeFilters[row].types.push("normal");
  renderPokemonTypeRows();
}

function removeTypeFromPokemonTypeRow(row, item) {
  pokemonTypeFilters[row].types.splice(item, 1);
  if (pokemonTypeFilters[row].types.length === 0) {
    pokemonTypeFilters.splice(row, 1);
  }
  renderPokemonTypeRows();
}

function renderTypeSelect(selectedType, row, item) {
  const options = typesExistingInGen(selectedGen)
    .map(
      (type) =>
        `<option value="${type}" ${attributeIf(type === selectedType, "selected")}>${type}</option>`,
    )
    .join("");

  return `
    ${separatorLabel(item, "or")}
    <select aria-label="type" data-action="set-type" data-row="${row}" data-item="${item}">${options}</select>
    <button data-action="remove-type" data-row="${row}" data-item="${item}">x</button>
  `;
}

function renderPokemonTypeFilterRow(filter, row) {
  const typeSelects = filter.types
    .map((type, item) => renderTypeSelect(type, row, item))
    .join("");

  return `
    ${separatorLabel(row, "AND")}
    <div class="filter-row">
      <select aria-label="type match" data-action="set-mode" data-row="${row}">
        <option value="is"     ${attributeIf(filter.mode === "is", "selected")}>is</option>
        <option value="is-not" ${attributeIf(filter.mode === "is-not", "selected")}>is not</option>
      </select>
      ${typeSelects}
      <br>
      <button data-action="add-type" data-row="${row}">+ or</button>
      <button data-action="remove-row" data-row="${row}">- row</button>
    </div>
  `;
}

function renderPokemonTypeRows() {
  document.getElementById("pokemon-type-rows").innerHTML = pokemonTypeFilters
    .map(renderPokemonTypeFilterRow)
    .join("");
}

// Ability filter

function addAbility() {
  abilityFilter.push("");
  renderAbilities();
}

function removeAbility(item) {
  abilityFilter.splice(item, 1);
  renderAbilities();
}

function renderAbilities() {
  document.getElementById("ability-rows").innerHTML = abilityFilter
    .map(
      (name, item) => `
      ${separatorLabel(item, "or")}
      <input type="text" value="${escapeHTML(name)}" size="18" placeholder="ability name"
        aria-label="ability name" list="ability-datalist" data-action="set-ability" data-item="${item}">
      <button data-action="remove-ability" data-item="${item}">x</button>
    `,
    )
    .join("");
}

// Move filter

function addMoveRow() {
  moveGroups.push({ moves: [{ name: "", stab: false }] });
  renderMoveRows();
}

function removeMoveRow(row) {
  moveGroups.splice(row, 1);
  renderMoveRows();
}

function addMoveToGroup(row) {
  moveGroups[row].moves.push({ name: "", stab: false });
  renderMoveRows();
}

function removeMoveFromGroup(row, item) {
  moveGroups[row].moves.splice(item, 1);
  if (moveGroups[row].moves.length === 0) {
    moveGroups.splice(row, 1);
  }
  renderMoveRows();
}

function renderMoveEntry(move, row, item) {
  return `
    ${separatorLabel(item, "or")}
    <input type="text" value="${escapeHTML(move.name)}" size="18" placeholder="move name"
      aria-label="move name" list="move-datalist" data-action="set-move" data-row="${row}" data-item="${item}">
    <label>
      <input type="checkbox" ${attributeIf(move.stab, "checked")}
        data-action="set-stab" data-row="${row}" data-item="${item}"> stab
    </label>
    <button data-action="remove-move" data-row="${row}" data-item="${item}">x</button>
  `;
}

function renderMoveGroupRow(group, row) {
  const moves = group.moves
    .map((move, item) => renderMoveEntry(move, row, item))
    .join("");

  return `
    ${separatorLabel(row, "AND")}
    <div class="filter-row">
      ${moves}
      <br>
      <button data-action="add-move" data-row="${row}">+ or</button>
      <button data-action="remove-row" data-row="${row}">- row</button>
    </div>
  `;
}

function renderMoveRows() {
  document.getElementById("move-rows").innerHTML = moveGroups
    .map(renderMoveGroupRow)
    .join("");
}

// Type effectiveness filter
// When a gen is selected, only show types that existed in that gen.

const TYPE_MODES = [
  { value: "resists", label: "resists (<=0.5x)" },
  { value: "xresists", label: "extremely resists (<=0.25x)" },
  { value: "immune", label: "immune (0x)" },
  { value: "weak", label: "weak to (>=2x)" },
  { value: "not-weak", label: "not weak to (<2x)" },
];

function addTypeRow() {
  typeFilters.push({ mode: "resists", types: [] });
  renderTypeRows();
}

function removeTypeRow(row) {
  typeFilters.splice(row, 1);
  renderTypeRows();
}

function toggleType(row, type, checked) {
  if (checked) {
    if (!typeFilters[row].types.includes(type)) {
      typeFilters[row].types.push(type);
    }
  } else {
    typeFilters[row].types = typeFilters[row].types.filter((t) => t !== type);
  }
}

function renderTypeFilterRow(filter, row) {
  const modeOptions = TYPE_MODES.map(
    (mode) =>
      `<option value="${mode.value}" ${attributeIf(mode.value === filter.mode, "selected")}>${mode.label}</option>`,
  ).join("");

  const typeCheckboxes = typesExistingInGen(selectedGen)
    .map(
      (type) => `
      <label>
        <input type="checkbox" ${attributeIf(filter.types.includes(type), "checked")}
          data-action="toggle-type" data-row="${row}" data-type="${type}">
        <span class="t-${type}">${type}</span>
      </label>
    `,
    )
    .join("");

  return `
    ${separatorLabel(row, "AND")}
    <div class="filter-row">
      <select aria-label="effectiveness" data-action="set-mode" data-row="${row}">${modeOptions}</select>
      <button data-action="remove-row" data-row="${row}">x</button>
      <div class="type-grid">${typeCheckboxes}</div>
    </div>
  `;
}

function renderTypeRows() {
  document.getElementById("type-rows").innerHTML = typeFilters
    .map(renderTypeFilterRow)
    .join("");
}

// Stat filter

function addStat() {
  statFilters.push({ stat: "speed", op: ">", val: 80 });
  renderStats();
}

function removeStat(row) {
  statFilters.splice(row, 1);
  renderStats();
}

const STAT_CHOICES = [
  "id",
  "hp",
  "atk",
  "def",
  "spatk",
  "spdef",
  "speed",
  "bst",
];
const OP_CHOICES = [">", ">=", "<", "<=", "="];

function renderStatFilterRow(filter, row) {
  const statOptions = STAT_CHOICES.map(
    (choice) =>
      `<option ${attributeIf(choice === filter.stat, "selected")}>${choice}</option>`,
  ).join("");
  const opOptions = OP_CHOICES.map(
    (choice) =>
      `<option ${attributeIf(choice === filter.op, "selected")}>${choice}</option>`,
  ).join("");

  return `
    ${separatorLabel(row, "AND")}
    <div class="filter-row">
      <select aria-label="stat" data-action="set-stat" data-row="${row}">${statOptions}</select>
      <select aria-label="comparison" data-action="set-op" data-row="${row}">${opOptions}</select>
      <input type="text" inputmode="numeric" value="${filter.val}" size="5" aria-label="stat value"
        data-action="set-value" data-row="${row}">
      <button data-action="remove-row" data-row="${row}">x</button>
    </div>
  `;
}

function renderStats() {
  document.getElementById("stat-rows").innerHTML = statFilters
    .map(renderStatFilterRow)
    .join("");
}

// URL sharing
//
// The URL encodes the full query so it can be bookmarked or shared.
//
// Format rules:
//   Commas   ( , ) = OR multiple values within one filter row
//   Repeated key  = AND multiple rows of the same filter
//
// Full example:
//   ?gen=5                        generation context (omitted when current)
//   &name=includes:mega,mega-x    name includes "mega" OR "mega-x"
//   &name=excludes:gmax           AND name excludes "gmax"
//   &name=is:mew                  AND name is exactly "mew" (not mewtwo)
//   &ptype=is:fire,dragon         AND pokemon type is fire OR dragon
//   &moves=thunderbolt.stab,discharge.stab  AND knows thunderbolt OR discharge (with STAB)
//   &moves=will-o-wisp            AND knows will-o-wisp (no STAB required)
//   &ability=levitate,flash-fire  AND ability is levitate OR flash-fire
//   &etype=resists:fire,water     AND resists fire AND water
//   &etype=weak:electric          AND weak to electric
//   &stat=speed.gt.80             AND speed > 80
//   &stat=hp.gte.100              AND hp >= 100
//   &sort=spatk.desc
//   &filter=original-151
//   &format=2026-04:gen9vgc2026regma-0

const OP_TO_PARAM = {
  ">": "gt",
  ">=": "gte",
  "<": "lt",
  "<=": "lte",
  "=": "eq",
};
const PARAM_TO_OP = { gt: ">", gte: ">=", lt: "<", lte: "<=", eq: "=" };
const STAB_SUFFIX = ".stab";

const NAME_MODES = ["includes", "excludes", "is"];
const POKEMON_TYPE_MODES = ["is", "is-not"];
const TYPE_EFFECTIVENESS_MODES = TYPE_MODES.map((mode) => mode.value);

// Returns value if it is one of allowedValues, otherwise the first one (the default).
// Used for modes read from a URL or typed command, so the form never holds a mode its
// dropdown can't show.
function allowedValueOrDefault(value, allowedValues) {
  if (allowedValues.includes(value)) {
    return value;
  }
  return allowedValues[0];
}

// Splits a "mode:val1,val2" string into its mode and values array.
// Used by name, ptype, and etype filters which all share this format.
function parseModeValues(str) {
  const colonIdx = str.indexOf(":");
  if (colonIdx === -1) {
    return null;
  }
  const mode = str.slice(0, colonIdx);
  const values = str.slice(colonIdx + 1).split(",");
  return { mode, values };
}

// Returns the URL params for everything currently set in the form.
// Used for the share URL and for the command line.
function searchParamsFromForm() {
  const params = new URLSearchParams();

  // Generation context (omitted when no generation mechanics are active)
  if (selectedGen) {
    params.set("gen", selectedGen);
  }

  // Name filters
  // Entries are trimmed, so a stray space can't end up inside the command line.
  for (const filter of nameFilters) {
    const texts = filter.texts
      .map((text) => text.trim())
      .filter((text) => text !== "");
    if (texts.length > 0) {
      params.append("name", filter.mode + ":" + texts.join(","));
    }
  }

  // Pokemon type filters
  for (const filter of pokemonTypeFilters) {
    if (filter.types.length > 0) {
      params.append("ptype", filter.mode + ":" + filter.types.join(","));
    }
  }

  // Move groups
  for (const group of moveGroups) {
    const entries = [];
    for (const move of group.moves) {
      if (move.name.trim() !== "") {
        let entry = move.name.trim();
        if (move.stab) {
          entry = entry + STAB_SUFFIX;
        }
        entries.push(entry);
      }
    }
    if (entries.length > 0) {
      params.append("moves", entries.join(","));
    }
  }

  // Ability filter
  const activeAbilities = abilityFilter
    .map((ability) => ability.trim())
    .filter((ability) => ability !== "");
  if (activeAbilities.length > 0) {
    params.set("ability", activeAbilities.join(","));
  }

  // Type effectiveness filters
  for (const filter of typeFilters) {
    if (filter.types.length > 0) {
      params.append("etype", filter.mode + ":" + filter.types.join(","));
    }
  }

  // Stat filters
  for (const filter of statFilters) {
    params.append(
      "stat",
      filter.stat + "." + OP_TO_PARAM[filter.op] + "." + filter.val,
    );
  }

  // Sort: only saved when not the default (id, asc)
  const sortStat = document.getElementById("sort-stat").value;
  const sortDir = document.getElementById("sort-dir").value;
  if (sortStat !== "id" || sortDir !== "asc") {
    params.set("sort", sortStat + "." + sortDir);
  }

  // Regulation/format filters (AND-ed)
  for (const id of selectedFilters) {
    params.append("filter", id);
  }

  // Smogon usage format (as chosen in the dropdowns)
  const formatParam = selectedFormatParam();
  if (formatParam !== "") {
    params.set("format", formatParam);
  }

  return params;
}

// Saves all active filters into the URL query string and the command line.
function pushFiltersToURL() {
  const params = searchParamsFromForm();
  setURLParams(params);
  showCommand(params);
}

// Restores the sort dropdowns from the "sort" URL param (e.g. "spatk.desc").
function loadSortFromURL(sortParam) {
  const sortStatSelect = document.getElementById("sort-stat");
  const sortDirSelect = document.getElementById("sort-dir");
  sortStatSelect.value = "id";
  sortDirSelect.value = "asc";

  if (sortParam) {
    const lastDot = sortParam.lastIndexOf(".");
    if (lastDot !== -1) {
      sortStatSelect.value = sortParam.slice(0, lastDot);
      sortDirSelect.value = sortParam.slice(lastDot + 1);
    }
  }

  // Setting a <select> to a value it has no option for leaves it empty,
  // so fall back to the defaults for anything unrecognized.
  if (sortStatSelect.value === "") {
    sortStatSelect.value = "id";
  }
  if (sortDirSelect.value === "") {
    sortDirSelect.value = "asc";
  }
}

// Fills in the form from URL params (from the page URL or a typed command).
// Anything not in the params goes back to its default, so the form shows exactly what
// the params describe. The filter sets and the Smogon format need loaded data, so they
// are handled separately (loadFilterSetsFromParams and restoreFormatParam).
function loadFormFromParams(params) {
  // Generation context
  selectedGen = parseGen(params.get("gen"));
  setGenSelectValue(selectedGen);

  nameFilters = [];
  for (const row of params.getAll("name")) {
    const parsed = parseModeValues(row);
    if (parsed) {
      nameFilters.push({
        mode: allowedValueOrDefault(parsed.mode, NAME_MODES),
        texts: parsed.values,
      });
    }
  }

  pokemonTypeFilters = [];
  for (const row of params.getAll("ptype")) {
    const parsed = parseModeValues(row);
    if (parsed) {
      pokemonTypeFilters.push({
        mode: allowedValueOrDefault(parsed.mode, POKEMON_TYPE_MODES),
        types: parsed.values,
      });
    }
  }

  // Move groups
  moveGroups = [];
  for (const group of params.getAll("moves")) {
    const moves = [];
    for (const entry of group.split(",")) {
      let moveName = entry;
      let stabRequired = false;
      if (entry.endsWith(STAB_SUFFIX)) {
        moveName = entry.slice(0, -STAB_SUFFIX.length);
        stabRequired = true;
      }
      moves.push({ name: moveName, stab: stabRequired });
    }
    moveGroups.push({ moves });
  }

  // Ability filter
  const abilityParam = params.get("ability");
  if (abilityParam) {
    abilityFilter = abilityParam.split(",");
  } else {
    abilityFilter = [];
  }

  // Type effectiveness filters
  typeFilters = [];
  for (const row of params.getAll("etype")) {
    const parsed = parseModeValues(row);
    if (parsed) {
      typeFilters.push({
        mode: allowedValueOrDefault(parsed.mode, TYPE_EFFECTIVENESS_MODES),
        types: parsed.values,
      });
    }
  }

  statFilters = [];
  for (const entry of params.getAll("stat")) {
    const parts = entry.split(".");
    const stat = parts[0];
    const opParam = parts[1];
    const valueText = parts[2];
    if (!STAT_CHOICES.includes(stat)) {
      continue;
    }
    let op = PARAM_TO_OP[opParam];
    if (op === undefined) {
      op = ">";
    }
    statFilters.push({ stat, op, val: parseIntOrZero(valueText) });
  }

  loadSortFromURL(params.get("sort"));

  // Prune any types from state that don't exist in the restored gen, then render.
  pruneTypesForGen(selectedGen);
  renderNameFilters();
  renderPokemonTypeRows();
  renderMoveRows();
  renderTypeRows();
  renderStats();
  renderAbilities();
  renderFilterSets();
}

// Query

// The value a result is sorted by. Pokémon without usage data sort as 0%.
function sortValue(result, sortStat) {
  if (sortStat === "usage") {
    const percent = usagePercentFor(result.pokemon);
    if (percent === null) {
      return 0;
    }
    return percent;
  }
  return statValue(result.genPokemon, sortStat);
}

// Returns true if the move (by its generation bitmask) can be learned.
// With no generation selected, any generation counts.
function isMoveLearnable(genBits, gen) {
  if (gen) {
    return moveAvailableInGen(genBits, gen);
  }
  return genBits !== 0;
}

// "is" needs the whole name to match. "includes" and "excludes" look for the text
// anywhere in the name.
function nameMatchesText(fullName, text, mode) {
  if (mode === "is") {
    return fullName === text;
  }
  return fullName.includes(text);
}

function matchesStatFilter(value, filter) {
  if (filter.op === ">") {
    return value > filter.val;
  }
  if (filter.op === ">=") {
    return value >= filter.val;
  }
  if (filter.op === "<") {
    return value < filter.val;
  }
  if (filter.op === "<=") {
    return value <= filter.val;
  }
  if (filter.op === "=") {
    return value === filter.val;
  }
  return true;
}

function matchesTypeEffectivenessMode(effectiveness, mode) {
  if (mode === "resists") {
    return effectiveness <= 0.5;
  }
  if (mode === "xresists") {
    return effectiveness <= 0.25;
  }
  if (mode === "immune") {
    return effectiveness === 0;
  }
  if (mode === "weak") {
    return effectiveness >= 2;
  }
  if (mode === "not-weak") {
    return effectiveness < 2;
  }
  return true;
}

async function runQuery() {
  let notReadyMessage = dataNotReadyMessage();
  if (notReadyMessage === "") {
    notReadyMessage = formatNotReadyMessage();
  }
  if (notReadyMessage !== "") {
    alert(notReadyMessage);
    return;
  }

  const gen = selectedGen;

  const allMoveNames = moveGroups
    .flatMap((group) => group.moves)
    .map((move) => normalizeSlug(move.name))
    .filter(Boolean);

  const normalizedAbilities = abilityFilter.map(normalizeSlug).filter(Boolean);

  // Validate before hitting PokeAPI to avoid HTTP 404.
  const badMoves = unknownMoveNames(allMoveNames);
  const badAbilities = unknownAbilityNames(normalizedAbilities);

  // Moves that exist but weren't learnable by any pokemon in the selected gen.
  const missingMoves = movesNotInGen(allMoveNames, gen);

  const issues = [];
  if (badMoves.length > 0) {
    issues.push("unknown moves: " + badMoves.join(", "));
  }
  if (badAbilities.length > 0) {
    issues.push("unknown abilities: " + badAbilities.join(", "));
  }
  if (gen && gen <= 2 && normalizedAbilities.length > 0) {
    issues.push("abilities did not exist until gen 3");
  }
  if (missingMoves.length > 0) {
    issues.push(`move not in ${genLabel(gen)}: ` + missingMoves.join(", "));
  }
  if (issues.length > 0) {
    alert(issues.join("\n"));
    return;
  }

  const unloadedFilters = [...selectedFilters].filter(
    (id) => FILTER_DATA[id] === undefined || !FILTER_DATA[id].pokemon,
  );
  if (unloadedFilters.length > 0) {
    alert("filter not yet loaded, please try again");
    return;
  }

  // Fetch move types for STAB checking only for known moves (unknown already rejected above).
  // A move entered twice is fetched once.
  const formBeforeFetch = searchParamsFromForm().toString();
  try {
    await Promise.all(Array.from(new Set(allMoveNames)).map(cacheMoveData));
  } catch (error) {
    alert("failed to fetch move type data: " + error.message);
    return;
  }
  // The checks above were for the form as it was before the fetch. If it was changed
  // meanwhile (or the query was run again with other choices), stop: running again
  // checks the new form, and an older run must not replace newer results.
  if (searchParamsFromForm().toString() !== formBeforeFetch) {
    return;
  }

  const normalizedMoveGroups = moveGroups
    .map((group) =>
      group.moves
        .filter((move) => move.name.trim())
        .map((move) => {
          const name = normalizeSlug(move.name);
          return { name, stab: move.stab, type: cachedMoveTypes[name] || null };
        }),
    )
    .filter((group) => group.length > 0);

  // P1: cheap filters: narrow the list without type matchup math.
  const candidates = Object.values(pokemonDatabase).filter((pokemon) => {
    if (!pokemonExistsInGen(pokemon, gen)) {
      return false;
    }

    const fullName = pokeapiName(pokemon);

    // When a Smogon usage format is selected, restrict to Pokemon present in that data.
    if (usageMap !== null && !usageMap.has(fullName)) {
      return false;
    }

    // Resolve types and abilities for the selected gen so all filters below
    // operate on what the pokemon actually was in that generation.
    const genTypes = pokemonTypesForGen(pokemon, gen);
    const genAbilities = pokemonAbilitiesForGen(pokemon, gen);

    for (const filter of nameFilters) {
      const activeTexts = filter.texts.map(normalizeSlug).filter(Boolean);
      if (activeTexts.length === 0) {
        continue;
      }
      const hasMatch = activeTexts.some((text) =>
        nameMatchesText(fullName, text, filter.mode),
      );
      if (filter.mode === "excludes") {
        if (hasMatch) {
          return false;
        }
      } else if (!hasMatch) {
        return false;
      }
    }

    for (const filter of pokemonTypeFilters) {
      if (filter.types.length === 0) {
        continue;
      }
      const hasAny = filter.types.some((type) => genTypes.includes(type));
      if (filter.mode === "is" && !hasAny) {
        return false;
      }
      if (filter.mode === "is-not" && hasAny) {
        return false;
      }
    }

    if (normalizedAbilities.length > 0) {
      const hasAnyAbility = normalizedAbilities.some((ability) =>
        genAbilities.includes(ability),
      );
      if (!hasAnyAbility) {
        return false;
      }
    }

    for (const filterId of selectedFilters) {
      if (!FILTER_DATA[filterId].pokemon.has(fullName)) {
        return false;
      }
    }

    for (const group of normalizedMoveGroups) {
      const groupMatches = group.some((move) => {
        const genBits = moveGenBits(pokemon, move.name);
        if (!isMoveLearnable(genBits, gen)) {
          return false;
        }
        if (move.stab) {
          if (!move.type || !genTypes.includes(move.type)) {
            return false;
          }
        }
        return true;
      });
      if (!groupMatches) {
        return false;
      }
    }

    return true;
  });

  // P2+P3: build gen-adjusted view and apply type effectiveness + stat filters.
  const results = candidates
    .map((pokemon) => {
      const genPokemon = pokemonForGen(pokemon, gen);
      let abilities = genPokemon.abilities;
      if (normalizedAbilities.length > 0) {
        abilities = genPokemon.abilities.filter((ability) =>
          normalizedAbilities.includes(ability),
        );
      }
      return {
        pokemon,
        genPokemon,
        withAbilityFiltered: { ...genPokemon, abilities },
      };
    })
    .filter(({ genPokemon, withAbilityFiltered }) => {
      for (const filter of typeFilters) {
        for (const type of filter.types) {
          const effectiveness = typeEffectiveness(
            type,
            withAbilityFiltered,
            gen,
          );
          if (!matchesTypeEffectivenessMode(effectiveness, filter.mode)) {
            return false;
          }
        }
      }

      for (const filter of statFilters) {
        const value = statValue(genPokemon, filter.stat);
        if (!matchesStatFilter(value, filter)) {
          return false;
        }
      }

      return true;
    });

  const sortStat = document.getElementById("sort-stat").value;
  const sortDir = document.getElementById("sort-dir").value;
  results.sort(function (a, b) {
    const valueA = sortValue(a, sortStat);
    const valueB = sortValue(b, sortStat);
    if (sortDir === "asc") {
      return valueA - valueB;
    }
    return valueB - valueA;
  });

  pushFiltersToURL();
  renderResults(results, sortStat, sortDir, normalizedAbilities, gen);
}

// Render results

function compactType(type, pokemon, gen) {
  let star = "";
  if (abilityChangesMatchup(type, pokemon, gen)) {
    star = "*";
  }
  return `<span class="ct t-${type}">${TYPE_SHORT[type]}${star}</span>`;
}

// Abilities column: * marks abilities that change matchups. Bold marks the abilities
// selected in the ability filter, or (with no ability filter) the matchup-changing ones.
function renderAbilitiesCell(abilities, normalizedAbilities, gen) {
  return abilities
    .map((ability) => {
      const affectsMatchup = abilityAffectsMatchups(ability, gen);
      let star = "";
      if (affectsMatchup) {
        star = "*";
      }

      let bold;
      if (normalizedAbilities.length > 0) {
        bold = normalizedAbilities.includes(ability);
      } else {
        bold = affectsMatchup;
      }

      if (bold) {
        return `<b>${escapeHTML(ability)}${star}</b>`;
      }
      return `${escapeHTML(ability)}${star}`;
    })
    .join(", ");
}

function renderUsageCell(pokemon) {
  const percent = usagePercentFor(pokemon);
  if (percent === null) {
    return `<td class="sv">-</td>`;
  }
  return `<td class="sv">${percent.toFixed(2)}%</td>`;
}

function renderResults(results, sortStat, sortDir, normalizedAbilities, gen) {
  document.getElementById("result-count").textContent =
    `${results.length} result(s)`;

  // The sorted column shows ^ or v (sort-asc / sort-desc classes), and tells screen
  // readers through aria-sort.
  for (const th of document.querySelectorAll("#results-table th")) {
    th.classList.remove("sort-asc", "sort-desc");
    th.removeAttribute("aria-sort");
  }
  const sortTh = document.getElementById("th-" + sortStat);
  if (sortTh) {
    sortTh.classList.add("sort-" + sortDir);
    if (sortDir === "asc") {
      sortTh.setAttribute("aria-sort", "ascending");
    } else {
      sortTh.setAttribute("aria-sort", "descending");
    }
  }

  if (results.length === 0) {
    document.getElementById("results-body").innerHTML =
      `<tr><td colspan="${RESULT_COLS}">no results</td></tr>`;
    return;
  }

  document.getElementById("results-body").innerHTML = results
    .map(({ pokemon, genPokemon, withAbilityFiltered }) => {
      const matchupGroups = typeMatchups(withAbilityFiltered, gen);

      function matchupCell(types) {
        const compactTypes = types.map((type) =>
          compactType(type, withAbilityFiltered, gen),
        );
        return `<td>${compactTypes.join(" ")}</td>`;
      }

      return `<tr>
        <td class="dex">${pokemon.id}</td>
        <td class="name-col sticky-col">${spriteImage(pokemon)}${escapeHTML(pokemon.baseName)}</td>
        <td class="form-col">${escapeHTML(pokemon.form)}</td>
        <td>${genPokemon.types.map(typeBadge).join("")}</td>
        <td class="form-col">${renderAbilitiesCell(genPokemon.abilities, normalizedAbilities, gen)}</td>
        <td class="sv">${genPokemon.stats.hp}</td>
        <td class="sv">${genPokemon.stats.atk}</td>
        <td class="sv">${genPokemon.stats.def}</td>
        <td class="sv">${genPokemon.stats.spatk}</td>
        <td class="sv">${genPokemon.stats.spdef}</td>
        <td class="sv">${genPokemon.stats.speed}</td>
        <td class="sv">${bst(genPokemon)}</td>
        ${renderUsageCell(pokemon)}
        ${matchupCell(matchupGroups.immune)}
        ${matchupCell(matchupGroups.quarter)}
        ${matchupCell(matchupGroups.half)}
        ${matchupCell(matchupGroups.double)}
        ${matchupCell(matchupGroups.quad)}
      </tr>`;
    })
    .join("");
}

// Shows a message in place of the results, e.g. "run a query to see result(s)".
function showResultsMessage(message) {
  document.getElementById("result-count").textContent = "";
  document.getElementById("results-body").innerHTML =
    `<tr><td colspan="${RESULT_COLS}">${escapeHTML(message)}</td></tr>`;
}

// Clicking the column already sorted by flips the direction;
// clicking a different column sorts by it, highest first.
function sortBy(stat) {
  const sortStatSelect = document.getElementById("sort-stat");
  const sortDirSelect = document.getElementById("sort-dir");

  if (sortStatSelect.value === stat) {
    if (sortDirSelect.value === "desc") {
      sortDirSelect.value = "asc";
    } else {
      sortDirSelect.value = "desc";
    }
  } else {
    sortStatSelect.value = stat;
    sortDirSelect.value = "desc";
  }
  runQuery();
}

// Reset

function reset() {
  clearFormat();
  selectedGen = 0;
  nameFilters = [];
  pokemonTypeFilters = [];
  moveGroups = [];
  typeFilters = [];
  statFilters = [];
  abilityFilter = [];
  renderNameFilters();
  renderPokemonTypeRows();
  renderMoveRows();
  renderTypeRows();
  renderStats();
  renderAbilities();
  selectedFilters = new Set();
  renderFilterSets();
  setGenSelectValue(0);
  document.getElementById("sort-stat").value = "id";
  document.getElementById("sort-dir").value = "asc";
  showResultsMessage("run a query to see result(s)");
  clearURLParams();
}

function loadExample() {
  reset();

  selectedGen = CHAMPIONS_GEN;
  setGenSelectValue(CHAMPIONS_GEN);

  moveGroups = [
    {
      moves: [
        { name: "thunderbolt", stab: true },
        { name: "discharge", stab: true },
      ],
    },
    { moves: [{ name: "will-o-wisp", stab: false }] },
  ];
  renderMoveRows();

  typeFilters = [{ mode: "immune", types: ["fighting"] }];
  renderTypeRows();

  statFilters = [{ stat: "speed", op: ">", val: 80 }];
  renderStats();

  document.getElementById("sort-stat").value = "spatk";
  document.getElementById("sort-dir").value = "desc";
}

// Event wiring
// Static controls get their listeners here. The rows rendered above use data-action
// attributes, handled through bindActions() (see "Event delegation" in shared.js).

function bindStaticControls() {
  const genSelect = document.getElementById("gen-select");
  genSelect.addEventListener("change", function () {
    onGenChange(genSelect.value);
  });

  bindClick("add-name-row", addNameFilter);
  bindClick("add-pokemon-type-row", addPokemonTypeRow);
  bindClick("add-move-row", addMoveRow);
  bindClick("add-type-row", addTypeRow);
  bindClick("add-ability", addAbility);
  bindClick("add-stat-row", addStat);

  bindClick("run-button", runQuery);
  bindClick("reset-button", reset);
  bindClick("example-button", loadExample);
  bindClick("refresh-button", refreshData);

  bindShareButton(searchParamsFromForm);

  const tableHead = document.querySelector("#results-table thead");
  tableHead.addEventListener("click", function (event) {
    const sortButton = event.target.closest("button[data-sort]");
    if (sortButton !== null) {
      sortBy(sortButton.dataset.sort);
    }
  });
}

function bindRowActions() {
  bindActions(document.getElementById("name-rows"), {
    "set-mode": function (element, row) {
      nameFilters[row].mode = element.value;
    },
    "set-text": function (element, row, item) {
      nameFilters[row].texts[item] = element.value;
    },
    "add-text": function (element, row) {
      addTextToNameFilter(row);
    },
    "remove-text": function (element, row, item) {
      removeTextFromNameFilter(row, item);
    },
    "remove-row": function (element, row) {
      removeNameFilterRow(row);
    },
  });

  bindActions(document.getElementById("pokemon-type-rows"), {
    "set-mode": function (element, row) {
      pokemonTypeFilters[row].mode = element.value;
    },
    "set-type": function (element, row, item) {
      pokemonTypeFilters[row].types[item] = element.value;
    },
    "add-type": function (element, row) {
      addTypeToPokemonTypeRow(row);
    },
    "remove-type": function (element, row, item) {
      removeTypeFromPokemonTypeRow(row, item);
    },
    "remove-row": function (element, row) {
      removePokemonTypeRow(row);
    },
  });

  bindActions(document.getElementById("move-rows"), {
    "set-move": function (element, row, item) {
      moveGroups[row].moves[item].name = element.value;
    },
    "set-stab": function (element, row, item) {
      moveGroups[row].moves[item].stab = element.checked;
    },
    "add-move": function (element, row) {
      addMoveToGroup(row);
    },
    "remove-move": function (element, row, item) {
      removeMoveFromGroup(row, item);
    },
    "remove-row": function (element, row) {
      removeMoveRow(row);
    },
  });

  bindActions(document.getElementById("type-rows"), {
    "set-mode": function (element, row) {
      typeFilters[row].mode = element.value;
    },
    "toggle-type": function (element, row) {
      toggleType(row, element.dataset.type, element.checked);
    },
    "remove-row": function (element, row) {
      removeTypeRow(row);
    },
  });

  bindActions(document.getElementById("ability-rows"), {
    "set-ability": function (element, row, item) {
      abilityFilter[item] = element.value;
    },
    "remove-ability": function (element, row, item) {
      removeAbility(item);
    },
  });

  bindActions(document.getElementById("stat-rows"), {
    "set-stat": function (element, row) {
      statFilters[row].stat = element.value;
    },
    "set-op": function (element, row) {
      statFilters[row].op = element.value;
    },
    "set-value": function (element, row) {
      statFilters[row].val = parseIntOrZero(element.value);
    },
    "remove-row": function (element, row) {
      removeStat(row);
    },
  });

  bindActions(document.getElementById("filter-rows"), {
    "toggle-filter": function (element) {
      onFilterToggle(element.value, element.checked);
    },
  });
}

// Command line (see "Command line" in shared.js)

const SEARCH_COMMAND_KEYS = [
  "gen",
  "name",
  "ptype",
  "moves",
  "ability",
  "etype",
  "stat",
  "sort",
  "filter",
  "format",
];

// Ticks the filter sets listed in the "filter" params (unknown ids are ignored).
function loadFilterSetsFromParams(params) {
  selectedFilters = new Set();
  for (const filterId of params.getAll("filter")) {
    if (FILTER_DATA[filterId]) {
      selectedFilters.add(filterId);
    }
  }
  renderFilterSets();
}

// While a command is being typed: copy it into the form, without running it.
function previewSearchCommand(params) {
  loadFormFromParams(params);
  loadFilterSetsFromParams(params);
  previewFormatParam(params.get("format"));
}

// Lists the filter sets and Smogon format that the params asked for but that could not be
// selected: unknown ids, a month Smogon doesn't list, or data that failed to load.
function unrestoredParams(params) {
  const missing = [];
  for (const filterId of params.getAll("filter")) {
    if (!selectedFilters.has(filterId)) {
      missing.push("--filter " + filterId);
    }
  }
  const formatOption = unrestoredFormatOption(params);
  if (formatOption !== "") {
    missing.push(formatOption);
  }
  return missing;
}

// Runs the query for a shared link or a typed command, then says if any part of it
// was left out (running the query rewrites the command, so this has to come after).
async function runRestoredQuery(params) {
  await runQuery();
  showLeftOutOptions(unrestoredParams(params));
}

// When Enter is pressed: copy the command into the form, wait for the filter sets and
// the Smogon format to load, then run the query.
async function runSearchCommand(params) {
  const restoreNumber = startRestore();
  loadFormFromParams(params);
  // The filter sets and the month list may still be loading (the Pokémon data can come
  // from the cache much sooner). Both promises always resolve, even when loading fails.
  await filtersReady;
  await formatMonthsReady;
  if (!isLatestRestore(restoreNumber)) {
    return;
  }
  loadFilterSetsFromParams(params);
  await restoreFormatParam(params.get("format"));
  if (!isLatestRestore(restoreNumber)) {
    return;
  }
  await runRestoredQuery(params);
}

// Init

bindStaticControls();
bindRowActions();
bindEnterKey(runQuery);
bindFormToCommand(searchParamsFromForm);
bindCommandInput(SEARCH_COMMAND_KEYS, previewSearchCommand, runSearchCommand);

// Fill in the form and the command line from the page URL straight away. Parameters the
// page doesn't use (such as tracking ids added by other sites) are ignored. The filter
// sets show "loading..." until filtersReady resolves. The command shows the whole link
// (including its filter sets and format, which can only be selected once loaded).
const initialParams = knownParams(
  new URLSearchParams(window.location.search),
  SEARCH_COMMAND_KEYS,
);
if (initialParams.toString() === "") {
  reset();
} else {
  loadFormFromParams(initialParams);
  showCommand(initialParams);
  showResultsMessage("loading...");
}
filtersReady.then(function () {
  renderFilterSets();
});

// When the page was opened from a shared link: once filters, pokemon data, and format
// months are all loaded, restore the rest of the link (filter sets and Smogon format) and
// run its query. Without a link there is nothing to restore, and any choices made while
// the data was loading are left alone. A command run while waiting replaces the link.
const linkRestoreNumber = startRestore();
Promise.all([filtersReady, loadData(), formatMonthsReady])
  .then(async function () {
    if (!isReady) {
      // The status bar already says what went wrong.
      showResultsMessage(dataNotReadyMessage());
      return;
    }
    if (
      initialParams.toString() === "" ||
      !isLatestRestore(linkRestoreNumber)
    ) {
      return;
    }
    // Replaces "loading...", in case the link's query stops at a validation message.
    showResultsMessage("run a query to see result(s)");
    loadFilterSetsFromParams(initialParams);
    if (initialParams.has("format")) {
      await restoreFormatParam(initialParams.get("format"));
    }
    if (!isLatestRestore(linkRestoreNumber)) {
      return;
    }
    await runRestoredQuery(initialParams);
  })
  .catch(function (error) {
    setStatus("error: " + error.message);
  });
