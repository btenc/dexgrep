let selectedMatchupsGen = 0; // 0 = no generation mechanics; 1-9 = specific generation; CHAMPIONS_GEN (31) = champions tier

// TEAM_SIZE is in shared.js.
function emptyTeam() {
  const slots = [];
  for (let index = 0; index < TEAM_SIZE; index += 1) {
    slots.push({ name: "", ability: "" });
  }
  return slots;
}

let team = emptyTeam();

function onMatchupsGenChange(value) {
  selectedMatchupsGen = parseGen(value);
}

// Name for a generation in messages. 0 means no generation mechanics are selected.
function genDescription(gen) {
  if (gen === 0) {
    return "the current gen";
  }
  return genLabel(gen);
}

function renderTeamInputs() {
  document.getElementById("team-slots").innerHTML = team
    .map(
      (slot, row) => `
      <div class="filter-row">
        <b>slot ${row + 1}</b>&nbsp;
        <input type="text" value="${escapeHTML(slot.name)}" size="20" placeholder="pokémon name"
          aria-label="slot ${row + 1} pokemon" list="pokemon-datalist" data-action="set-name" data-row="${row}">
        &nbsp;ability:&nbsp;
        <input type="text" value="${escapeHTML(slot.ability)}" size="18" placeholder="optional"
          aria-label="slot ${row + 1} ability" list="ability-datalist" data-action="set-ability" data-row="${row}">
      </div>
    `,
    )
    .join("");
}

// URL sharing
//
// The URL encodes the team so it can be bookmarked or shared.
//
// Format:
//   ?gen=5
//     Generation context (omitted when no generation mechanics are active).
//   &team=tyranitar,excadrill,rotom-wash:levitate,corviknight
//     Comma-separated list of up to 6 slots (see teamParamFromSlotTexts in shared.js).
//     Each slot is "name" or "name:ability". Empty slots are blank.

function slotToURLText(slot) {
  const name = slot.name.trim();
  const ability = slot.ability.trim();
  if (!name) {
    return "";
  }
  if (ability) {
    return name + ":" + ability;
  }
  return name;
}

function slotFromURLText(text) {
  const colonIndex = text.indexOf(":");
  if (colonIndex === -1) {
    return { name: text, ability: "" };
  }
  return {
    name: text.slice(0, colonIndex),
    ability: text.slice(colonIndex + 1),
  };
}

// Returns the URL params for the generation and team currently in the form.
// Used for the share URL and for the command line.
function teamParamsFromForm() {
  const params = new URLSearchParams();

  if (selectedMatchupsGen) {
    params.set("gen", selectedMatchupsGen);
  }

  const teamParam = teamParamFromSlotTexts(team.map(slotToURLText));
  if (teamParam !== "") {
    params.set("team", teamParam);
  }

  return params;
}

// Saves the team into the URL query string and the command line.
function pushTeamToURL() {
  const params = teamParamsFromForm();
  setURLParams(params);
  showCommand(params);
}

// Fills in the form from URL params (from the page URL or a typed command).
// Anything not in the params goes back to its default (no generation, empty slots).
function loadTeamFromParams(params) {
  selectedMatchupsGen = parseGen(params.get("gen"));
  setGenSelectValue(selectedMatchupsGen);

  team = slotTextsFromTeamParam(params.get("team")).map(slotFromURLText);
  renderTeamInputs();
}

// Looks up a team slot and works out the Pokémon used for matchup math.
function resolveSlot(slot, gen) {
  const pokemon = findPokemonByName(slot.name);
  const abilitySlug = normalizeSlug(slot.ability);

  const resolved = {
    label: normalizeSlug(slot.name),
    ability: abilitySlug,
    pokemon: null, // null when the name was not found
    baseAbilities: null, // gen-adjusted, used for legality validation
  };

  if (pokemon === null) {
    return resolved;
  }

  // Types and abilities for the selected generation
  const genTypes = pokemonTypesForGen(pokemon, gen);
  const genAbilities = pokemonAbilitiesForGen(pokemon, gen);

  // Abilities are only considered for matchup math if explicitly entered.
  // The gen-adjusted ability list is used for validation only.
  let effectiveAbilities = [];
  if (abilitySlug) {
    effectiveAbilities = [abilitySlug];
  }

  // The effective pokemon object uses gen-adjusted types with the
  // explicitly entered ability (or none) for matchup calculations.
  resolved.pokemon = {
    ...pokemon,
    types: genTypes,
    abilities: effectiveAbilities,
  };
  resolved.baseAbilities = genAbilities;
  return resolved;
}

// Returns a list of problems with the entered team (empty when everything is valid).
function findTeamIssues(resolved, gen) {
  const issues = [];

  const badPokemon = resolved
    .filter((slot) => slot.pokemon === null)
    .map((slot) => slot.label);
  if (badPokemon.length > 0) {
    issues.push("unknown pokémon: " + badPokemon.join(", "));
  }

  if (gen) {
    const futureGenPokemon = resolved
      .filter(
        (slot) =>
          slot.pokemon !== null && !pokemonExistsInGen(slot.pokemon, gen),
      )
      .map((slot) => slot.label);
    if (futureGenPokemon.length > 0) {
      issues.push(`not in ${genLabel(gen)}: ` + futureGenPokemon.join(", "));
    }
  }

  const enteredAbilities = resolved.map((slot) => slot.ability).filter(Boolean);

  if (gen && gen <= 2 && enteredAbilities.length > 0) {
    issues.push("abilities did not exist until gen 3");
    return issues;
  }

  const badAbilities = unknownAbilityNames(enteredAbilities);
  if (badAbilities.length > 0) {
    issues.push("unknown abilities: " + badAbilities.join(", "));
  }

  const illegalAbilities = resolved
    .filter(
      (slot) =>
        slot.baseAbilities !== null &&
        slot.ability &&
        !badAbilities.includes(slot.ability) &&
        !slot.baseAbilities.includes(slot.ability),
    )
    .map(
      (slot) =>
        `${slot.label} cannot have ${slot.ability} in ${genDescription(gen)}`,
    );
  if (illegalAbilities.length > 0) {
    issues.push(illegalAbilities.join(", "));
  }

  return issues;
}

function calculateMatchups() {
  const notReadyMessage = dataNotReadyMessage();
  if (notReadyMessage !== "") {
    alert(notReadyMessage);
    return;
  }

  const gen = selectedMatchupsGen;

  const resolved = team
    .filter((slot) => slot.name.trim())
    .map((slot) => resolveSlot(slot, gen));

  if (resolved.length === 0) {
    alert("enter at least one Pokémon");
    return;
  }

  const issues = findTeamIssues(resolved, gen);
  if (issues.length > 0) {
    alert(issues.join("\n"));
    return;
  }

  pushTeamToURL();
  renderMatchupsGrid(resolved, gen);
}

// Shows the matchups table, empty, with a message in place of its rows,
// e.g. "calculate to see results".
function showMatchupsMessage(message) {
  const types = typesExistingInGen(selectedMatchupsGen);
  renderTeamGrid(
    "matchups-grid",
    types,
    tableMessageRow(types.length + 1, message),
  );
}

function renderMatchupsGrid(resolved, gen) {
  // Only show types that existed in the selected generation
  const typesToShow = typesExistingInGen(gen);

  // Every slot here has a Pokémon: calculateMatchups stops at unknown names first.
  const rows = resolved
    .map((slot) => {
      const typeBadges = slot.pokemon.types.map(typeBadge).join("");
      let abilityLabel = "";
      if (slot.ability) {
        abilityLabel = ` <small class="form-col">${escapeHTML(slot.ability)}</small>`;
      }
      const cells = typesToShow
        .map((attackType) => {
          const multiplier = typeEffectiveness(attackType, slot.pokemon, gen);
          return `<td class="${effClass(multiplier)}">${effLabel(multiplier)}</td>`;
        })
        .join("");
      return `<tr><td class="sticky-col">${spriteImage(slot.pokemon)}${escapeHTML(slot.label)} ${typeBadges}${abilityLabel}</td>${cells}</tr>`;
    })
    .join("");

  const WEAK_CLASSES = ["", "agg-w1", "agg-w2", "agg-w3"];
  const RESIST_CLASSES = ["", "agg-r1", "agg-r2", "agg-r3"];

  const weakCells = typesToShow
    .map((attackType) => {
      const count = resolved.filter(
        (slot) => typeEffectiveness(attackType, slot.pokemon, gen) >= 2,
      ).length;
      return `<td class="${WEAK_CLASSES[Math.min(count, 3)]}">${count}</td>`;
    })
    .join("");

  const resistCells = typesToShow
    .map((attackType) => {
      const count = resolved.filter(
        (slot) => typeEffectiveness(attackType, slot.pokemon, gen) <= 0.5,
      ).length;
      return `<td class="${RESIST_CLASSES[Math.min(count, 3)]}">${count}</td>`;
    })
    .join("");

  const weakRow = `<tr class="agg-row"><td class="sticky-col"># weak</td>${weakCells}</tr>`;
  const resistRow = `<tr class="agg-row"><td class="sticky-col"># resist</td>${resistCells}</tr>`;

  renderTeamGrid("matchups-grid", typesToShow, rows + weakRow + resistRow);
}

function loadExample() {
  resetMatchups();
  team = [
    { name: "tyranitar", ability: "" },
    { name: "excadrill", ability: "" },
    { name: "corviknight", ability: "" },
    { name: "rotom-wash", ability: "levitate" },
    { name: "sinistcha", ability: "" },
    { name: "incineroar", ability: "" },
  ];
  selectedMatchupsGen = 9;
  setGenSelectValue(9);
  renderTeamInputs();
  showMatchupsMessage("calculate to see results");
}

function resetMatchups() {
  clearTeamImport();
  team = emptyTeam();
  selectedMatchupsGen = 0;
  renderTeamInputs();
  setGenSelectValue(0);
  showMatchupsMessage("calculate to see results");
  clearURLParams();
}

// Event wiring
// Static controls get their listeners here. The team inputs use data-action attributes,
// handled through bindActions() (see "Event delegation" in shared.js).

function bindControls() {
  const genSelect = document.getElementById("gen-select");
  genSelect.addEventListener("change", function () {
    onMatchupsGenChange(genSelect.value);
  });

  bindClick("calculate-button", calculateMatchups);
  bindClick("reset-button", resetMatchups);
  bindClick("example-button", loadExample);
  bindClick("refresh-button", refreshData);

  bindShareButton(teamParamsFromForm);

  bindActions(document.getElementById("team-slots"), {
    "set-name": function (element, row) {
      team[row].name = element.value;
    },
    "set-ability": function (element, row) {
      team[row].ability = element.value;
    },
  });
}

// Command line (see "Command line" in shared.js)

const MATCHUPS_COMMAND_KEYS = ["gen", "team"];

// When Enter is pressed: copy the command into the form, then calculate.
// (While typing, loadTeamFromParams alone copies it into the form.)
function runMatchupsCommand(params) {
  loadTeamFromParams(params);
  calculateMatchups();
}

// Fills the team from an imported Showdown team (see bindTeamImport in shared.js),
// with each set's ability, then calculates.
function applyImportedTeam(importedPokemon) {
  team = emptyTeam();
  importedPokemon.forEach(function (pokemon, index) {
    team[index] = { name: pokemon.name, ability: pokemon.ability };
  });
  renderTeamInputs();
  showCommand(teamParamsFromForm());
  calculateMatchups();
}

// Init

bindControls();
bindTeamImport(applyImportedTeam, false);
bindEnterKey(calculateMatchups);
bindFormToCommand(teamParamsFromForm);
bindCommandInput(MATCHUPS_COMMAND_KEYS, loadTeamFromParams, runMatchupsCommand);

// Fill in the form and the command line from the page URL straight away. Parameters the
// page doesn't use (such as tracking ids added by other sites) are ignored.
const initialParams = knownParams(
  new URLSearchParams(window.location.search),
  MATCHUPS_COMMAND_KEYS,
);
loadTeamFromParams(initialParams);
if (initialParams.has("team")) {
  showMatchupsMessage("loading...");
} else {
  showMatchupsMessage("calculate to see results");
}
if (initialParams.toString() !== "") {
  showCommand(teamParamsFromForm());
}

// When the page was opened from a link with a team, calculate it once the data has
// loaded.
loadData()
  .then(function () {
    if (!isReady) {
      // The status bar already says what went wrong.
      showMatchupsMessage(dataNotReadyMessage());
      return;
    }
    if (initialParams.has("team")) {
      // Replaces "loading...", in case the link stops at a validation message.
      showMatchupsMessage("calculate to see results");
      calculateMatchups();
    }
  })
  .catch(function (error) {
    setStatus("error: " + error.message);
  });
