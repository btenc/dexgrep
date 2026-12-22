// Pokémon Team Coverage Calculator: enter a team's moves and see
//   1. type coverage: how hard each team member hits every type, and
//   2. which Pokémon none of the moves hit super effectively (optionally only the
//      Pokémon used in a Smogon format, most used first).
//
// Status moves (such as Protect) are ignored. The defending Pokémon's abilities (such as
// Levitate) are taken into account. Only each move's type is used, so the attacker's
// abilities (such as Scrappy) and special cases (such as Freeze-Dry) are not detected.

let selectedCoverageGen = 0; // 0 = no generation mechanics; 1-9 = specific generation; CHAMPIONS_GEN (31) = champions tier

// TEAM_SIZE and MOVES_PER_POKEMON are in shared.js.
function emptySlot() {
  const moves = [];
  for (let index = 0; index < MOVES_PER_POKEMON; index += 1) {
    moves.push("");
  }
  return { name: "", moves };
}

function emptyTeam() {
  const slots = [];
  for (let index = 0; index < TEAM_SIZE; index += 1) {
    slots.push(emptySlot());
  }
  return slots;
}

let team = emptyTeam(); // [{ name, moves: [4 move names] }], as typed

function renderTeamInputs() {
  document.getElementById("team-slots").innerHTML = team
    .map(function (slot, row) {
      const moveInputs = slot.moves
        .map(
          (move, item) => `
          <input type="text" value="${escapeHTML(move)}" size="14" placeholder="move ${item + 1}"
            aria-label="slot ${row + 1} move ${item + 1}" list="move-datalist"
            data-action="set-move" data-row="${row}" data-item="${item}">
        `,
        )
        .join("");
      return `
        <div class="filter-row">
          <b>slot ${row + 1}</b>&nbsp;
          <input type="text" value="${escapeHTML(slot.name)}" size="16" placeholder="pokémon (optional)"
            aria-label="slot ${row + 1} pokemon" list="pokemon-datalist" data-action="set-name" data-row="${row}">
          ${moveInputs}
        </div>
      `;
    })
    .join("");
}

// URL sharing
//
//   ?gen=9
//     Generation context (omitted when no generation mechanics are active).
//   &format=2026-11:gen9championsvgc2026regmc-0
//     Smogon format, the same as in the search tool.
//   &team=garchomp:earthquake.dragon-claw,:thunderbolt.ice-beam
//     Comma-separated slots (see teamParamFromSlotTexts in shared.js). Each slot is
//     "pokemon:move.move.move.move". The Pokémon name is optional.

function slotToURLText(slot) {
  const name = slot.name.trim();
  const moves = slot.moves
    .map((move) => move.trim())
    .filter((move) => move !== "");
  if (moves.length === 0) {
    return name;
  }
  return name + ":" + moves.join(".");
}

function slotFromURLText(text) {
  const slot = emptySlot();
  const colonIndex = text.indexOf(":");
  if (colonIndex === -1) {
    slot.name = text;
    return slot;
  }
  slot.name = text.slice(0, colonIndex);
  const moves = text.slice(colonIndex + 1).split(".");
  for (let index = 0; index < MOVES_PER_POKEMON; index += 1) {
    if (moves[index] !== undefined) {
      slot.moves[index] = moves[index];
    }
  }
  return slot;
}

// Returns the URL params for everything currently in the form.
// Used for the share URL and for the command line.
function coverageParamsFromForm() {
  const params = new URLSearchParams();

  if (selectedCoverageGen) {
    params.set("gen", selectedCoverageGen);
  }

  const formatParam = selectedFormatParam();
  if (formatParam !== "") {
    params.set("format", formatParam);
  }

  const teamParam = teamParamFromSlotTexts(team.map(slotToURLText));
  if (teamParam !== "") {
    params.set("team", teamParam);
  }

  return params;
}

// Saves the form into the URL query string and the command line.
function pushCoverageToURL() {
  const params = coverageParamsFromForm();
  setURLParams(params);
  showCommand(params);
}

// Fills in the generation and team from URL params (from the page URL or a typed command).
// Anything not in the params goes back to its default. The Smogon format needs its month
// list loaded, so it is handled separately (restoreFormatParam / previewFormatParam).
function loadCoverageFromParams(params) {
  selectedCoverageGen = parseGen(params.get("gen"));
  setGenSelectValue(selectedCoverageGen);

  team = slotTextsFromTeamParam(params.get("team")).map(slotFromURLText);
  renderTeamInputs();
}

// Calculate

// Shows a message in place of the results, e.g. "calculate to see results".
function showOutputMessage(message) {
  document.getElementById("coverage-output").innerHTML =
    `<p>${escapeHTML(message)}</p>`;
}

// Turns the filled-in slots into team members:
//   { label, pokemon (null when no name was entered), moves: [{ name, type }] }
// Status moves are left out of moves, since they don't hit.
// Move data must already be cached (see cacheMoveData).
function buildTeamMembers() {
  const members = [];
  team.forEach(function (slot, index) {
    const moveNames = slot.moves.map(normalizeSlug).filter(Boolean);
    if (moveNames.length === 0) {
      return;
    }

    let label = `slot ${index + 1}`;
    let pokemon = null;
    if (slot.name.trim() !== "") {
      pokemon = findPokemonByName(slot.name);
      label = normalizeSlug(slot.name);
    }

    const attackingMoves = moveNames
      .filter((name) => cachedMoveClasses[name] !== "status")
      .map((name) => ({ name, type: cachedMoveTypes[name] }));

    members.push({ label, pokemon, moves: attackingMoves });
  });
  return members;
}

async function calculateCoverage() {
  let notReadyMessage = dataNotReadyMessage();
  if (notReadyMessage === "") {
    notReadyMessage = formatNotReadyMessage();
  }
  if (notReadyMessage !== "") {
    alert(notReadyMessage);
    return;
  }

  const gen = selectedCoverageGen;

  const allMoveNames = team
    .flatMap((slot) => slot.moves)
    .map(normalizeSlug)
    .filter(Boolean);
  if (allMoveNames.length === 0) {
    alert("enter at least one move");
    return;
  }

  const issues = [];
  const unknownPokemon = team
    .filter(
      (slot) =>
        slot.name.trim() !== "" && findPokemonByName(slot.name) === null,
    )
    .map((slot) => normalizeSlug(slot.name));
  if (unknownPokemon.length > 0) {
    issues.push("unknown pokémon: " + unknownPokemon.join(", "));
  }
  const badMoves = unknownMoveNames(allMoveNames);
  if (badMoves.length > 0) {
    issues.push("unknown moves: " + badMoves.join(", "));
  }
  const missingMoves = movesNotInGen(allMoveNames, gen);
  if (missingMoves.length > 0) {
    issues.push(`move not in ${genLabel(gen)}: ` + missingMoves.join(", "));
  }
  if (issues.length > 0) {
    alert(issues.join("\n"));
    return;
  }

  // Each move's type and damage class come from PokeAPI (and are cached).
  // A move entered twice is fetched once.
  const formBeforeFetch = coverageParamsFromForm().toString();
  try {
    await Promise.all(Array.from(new Set(allMoveNames)).map(cacheMoveData));
  } catch (error) {
    alert("failed to fetch move data: " + error.message);
    return;
  }
  // The checks above were for the form as it was before the fetch. If it was changed
  // meanwhile (or calculate was pressed again with other choices), stop: calculating
  // again checks the new form, and an older run must not replace newer results.
  if (coverageParamsFromForm().toString() !== formBeforeFetch) {
    return;
  }

  const members = buildTeamMembers();
  const attackingMoves = members.flatMap((member) => member.moves);
  if (attackingMoves.length === 0) {
    alert("no attacking moves (status moves like protect are ignored)");
    return;
  }

  // For example, Fairy moves can't be used in gen 5, because the Fairy type didn't exist.
  const typesInGen = typesExistingInGen(gen);
  const movesWithMissingType = attackingMoves
    .filter((move) => !typesInGen.includes(move.type))
    .map((move) => `${move.name} (${move.type})`);
  if (movesWithMissingType.length > 0) {
    alert(`type not in ${genLabel(gen)}: ` + movesWithMissingType.join(", "));
    return;
  }

  pushCoverageToURL();
  document.getElementById("coverage-output").innerHTML =
    renderTypeCoverage(members, gen) + renderNotHitList(attackingMoves, gen);
}

// The damage multiplier of the strongest of the given moves against a defender
// ({ types, abilities }), e.g. 2 for super effective. 0 when there are no moves.
function bestMultiplier(moves, defender, gen) {
  let best = 0;
  for (const move of moves) {
    best = Math.max(best, typeEffectiveness(move.type, defender, gen));
  }
  return best;
}

// The best hit against a Pokémon (already adjusted to the generation). It has only one
// of its abilities, and could have any of them, so each is tried on its own and the one
// that is worst for the attacker is used.
// Returns { multiplier, ability }, where ability is "" unless it changed the multiplier.
function bestHitAgainst(moves, pokemon, gen) {
  const withoutAbility = bestMultiplier(
    moves,
    { types: pokemon.types, abilities: [] },
    gen,
  );
  let lowest = { multiplier: withoutAbility, ability: "" };

  for (const ability of pokemon.abilities) {
    const multiplier = bestMultiplier(
      moves,
      { types: pokemon.types, abilities: [ability] },
      gen,
    );
    if (multiplier < lowest.multiplier) {
      lowest = { multiplier, ability };
    }
  }
  return lowest;
}

// Color for the "# super effective" count: red for a gap in coverage (0), then
// greener the more team members hit that type super effectively.
function superEffectiveCountClass(count) {
  if (count === 0) {
    return "agg-w3";
  }
  if (count === 1) {
    return "agg-r1";
  }
  if (count === 2) {
    return "agg-r2";
  }
  return "agg-r3";
}

// The member's sprite and name, followed by the types of its attacking moves.
function memberLabel(member) {
  let sprite = "";
  if (member.pokemon !== null) {
    sprite = spriteImage(member.pokemon);
  }

  const moveTypes = [...new Set(member.moves.map((move) => move.type))];
  let moveTypeBadges = moveTypes.map(typeBadge).join("");
  if (moveTypes.length === 0) {
    moveTypeBadges = "<small>(no attacking moves)</small>";
  }

  return `${sprite}${escapeHTML(member.label)} ${moveTypeBadges}`;
}

// Section 1: one row per team member, one column per type. Each cell is the member's best
// hit against a Pokémon of only that type (abilities don't apply: it's just the type).
function renderTypeCoverage(members, gen) {
  const types = typesExistingInGen(gen);

  const rows = members
    .map(function (member) {
      const cells = types
        .map(function (type) {
          if (member.moves.length === 0) {
            return "<td></td>";
          }
          const multiplier = bestMultiplier(
            member.moves,
            { types: [type], abilities: [] },
            gen,
          );
          // Neutral (1x) is left blank, so the cells that matter stand out.
          let label = "";
          if (multiplier !== 1) {
            label = multiplier + "x";
          }
          return `<td class="${effClass(multiplier)}">${label}</td>`;
        })
        .join("");
      return `<tr><td class="sticky-col">${memberLabel(member)}</td>${cells}</tr>`;
    })
    .join("");

  let coveredCount = 0;
  const countCells = types
    .map(function (type) {
      const count = members.filter(function (member) {
        const multiplier = bestMultiplier(
          member.moves,
          { types: [type], abilities: [] },
          gen,
        );
        return multiplier >= 2;
      }).length;
      if (count > 0) {
        coveredCount += 1;
      }
      return `<td class="${superEffectiveCountClass(count)}">${count}</td>`;
    })
    .join("");

  return `
    <h2 class="output-heading">TYPE COVERAGE <small>${coveredCount} of ${types.length} types hit super effectively</small></h2>
    <div class="team-grid">
      <table>
        <thead><tr><th class="sticky-col">pokémon</th>${typeHeaderCells(types)}</tr></thead>
        <tbody>
          ${rows}
          <tr class="agg-row"><td class="sticky-col"># super effective</td>${countCells}</tr>
        </tbody>
      </table>
    </div>
  `;
}

// Section 2: every Pokémon (in the selected generation, and Smogon format if one is
// chosen) that none of the moves hit super effectively. Each Pokémon's real types and
// abilities are used: Thunderbolt hits Water, but not Water/Ground, and Earthquake hits
// Electric, but not a Levitate Pokémon.
function renderNotHitList(attackingMoves, gen) {
  let checkedCount = 0;
  const notHit = [];
  for (const pokemon of Object.values(pokemonDatabase)) {
    if (!pokemonExistsInGen(pokemon, gen)) {
      continue;
    }
    if (usageMap !== null && usagePercentFor(pokemon) === null) {
      continue; // not used in the selected format
    }
    checkedCount += 1;

    const genPokemon = pokemonForGen(pokemon, gen);
    const best = bestHitAgainst(attackingMoves, genPokemon, gen);
    if (best.multiplier < 2) {
      notHit.push({ pokemon, genPokemon, best });
    }
  }

  // With a format: most used first. Without one: the hardest to hit first.
  notHit.sort(function (a, b) {
    if (usageMap !== null) {
      return usagePercentFor(b.pokemon) - usagePercentFor(a.pokemon);
    }
    if (a.best.multiplier !== b.best.multiplier) {
      return a.best.multiplier - b.best.multiplier;
    }
    return a.pokemon.id - b.pokemon.id;
  });

  let scope = "";
  if (usageMap !== null) {
    scope = ` in ${usageYearMonth}:${usageFormatId}`;
  } else if (gen) {
    scope = ` in ${genLabel(gen)}`;
  }
  const heading = `<h2 class="output-heading">NOT HIT SUPER EFFECTIVELY <small>${notHit.length} of ${checkedCount} pokémon${escapeHTML(scope)}</small></h2>`;

  if (notHit.length === 0) {
    return heading + "<p>every pokémon is hit super effectively</p>";
  }

  let usageHeader = "";
  if (usageMap !== null) {
    usageHeader = "<th>usage%</th>";
  }

  const rows = notHit
    .map(function ({ pokemon, genPokemon, best }) {
      let usageCell = "";
      if (usageMap !== null) {
        usageCell = `<td class="sv">${usagePercentFor(pokemon).toFixed(2)}%</td>`;
      }
      return `<tr>
        <td class="dex">${pokemon.id}</td>
        <td class="name-col sticky-col">${spriteImage(pokemon)}${escapeHTML(pokeapiName(pokemon))}</td>
        <td>${genPokemon.types.map(typeBadge).join("")}</td>
        ${usageCell}
        <td class="sv ${effClass(best.multiplier)}">${best.multiplier}x</td>
        <td class="form-col">${escapeHTML(best.ability)}</td>
      </tr>`;
    })
    .join("");

  return `
    ${heading}
    <p><small>best hit = your strongest move against it. ability = the ability that lowers it (e.g. levitate).</small></p>
    <div id="table-wrapper">
      <table>
        <thead><tr><th>#</th><th class="name-col sticky-col">pokémon</th><th>type</th>${usageHeader}<th>best hit</th><th>ability</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function resetCoverage() {
  clearFormat();
  clearTeamImport();
  team = emptyTeam();
  selectedCoverageGen = 0;
  setGenSelectValue(0);
  renderTeamInputs();
  showOutputMessage("calculate to see results");
  clearURLParams();
}

function loadExample() {
  resetCoverage();
  team = [
    "rotom-wash:hydro-pump.thunderbolt.will-o-wisp.protect",
    "garchomp:earthquake.dragon-claw.rock-slide.protect",
    "incineroar:flare-blitz.knock-off.fake-out.parting-shot",
    "amoonguss:pollen-puff.spore.rage-powder.protect",
    "flutter-mane:moonblast.shadow-ball.dazzling-gleam.protect",
    "kingambit:kowtow-cleave.iron-head.sucker-punch.protect",
  ].map(slotFromURLText);
  selectedCoverageGen = 9;
  setGenSelectValue(9);
  renderTeamInputs();
}

// Event wiring
// Static controls get their listeners here. The team inputs use data-action attributes,
// handled through bindActions() (see "Event delegation" in shared.js).

function bindControls() {
  const genSelect = document.getElementById("gen-select");
  genSelect.addEventListener("change", function () {
    selectedCoverageGen = parseGen(genSelect.value);
  });

  bindClick("calculate-button", calculateCoverage);
  bindClick("reset-button", resetCoverage);
  bindClick("example-button", loadExample);
  bindClick("refresh-button", refreshData);

  bindShareButton(coverageParamsFromForm);

  bindActions(document.getElementById("team-slots"), {
    "set-name": function (element, row) {
      team[row].name = element.value;
    },
    "set-move": function (element, row, item) {
      team[row].moves[item] = element.value;
    },
  });
}

// Command line (see "Command line" in shared.js)

const COVERAGE_COMMAND_KEYS = ["gen", "format", "team"];

// Calculates for a shared link or a typed command, then says if its format was left out
// (calculating rewrites the command, so this has to come after).
async function runRestoredCoverage(params) {
  await calculateCoverage();
  showLeftOutOptions(leftOutFormat(params));
}

// The link's or command's format, as a list for showLeftOutOptions, when it could not be
// selected. Empty when it was (or when there was none).
function leftOutFormat(params) {
  const formatOption = unrestoredFormatOption(params);
  if (formatOption === "") {
    return [];
  }
  return [formatOption];
}

// While a command is being typed: copy it into the form, without calculating.
function previewCoverageCommand(params) {
  loadCoverageFromParams(params);
  previewFormatParam(params.get("format"));
}

// When Enter is pressed: copy the command into the form, wait for its Smogon format to
// load (the month list may still be loading), then calculate.
async function runCoverageCommand(params) {
  const restoreNumber = startRestore();
  loadCoverageFromParams(params);
  await formatMonthsReady;
  if (!isLatestRestore(restoreNumber)) {
    return;
  }
  await restoreFormatParam(params.get("format"));
  if (!isLatestRestore(restoreNumber)) {
    return;
  }
  await runRestoredCoverage(params);
}

// Fills the team from an imported Showdown team (see bindTeamImport in shared.js),
// with each set's moves, then calculates.
function applyImportedTeam(importedPokemon) {
  team = emptyTeam();
  importedPokemon.forEach(function (pokemon, index) {
    team[index].name = pokemon.name;
    pokemon.moves.forEach(function (move, moveIndex) {
      team[index].moves[moveIndex] = move;
    });
  });
  renderTeamInputs();
  showCommand(coverageParamsFromForm());
  calculateCoverage();
}

// Init

bindControls();
bindTeamImport(applyImportedTeam, true);
bindEnterKey(calculateCoverage);
bindFormToCommand(coverageParamsFromForm);
bindCommandInput(
  COVERAGE_COMMAND_KEYS,
  previewCoverageCommand,
  runCoverageCommand,
);

// Fill in the form and the command line from the page URL straight away. Parameters the
// page doesn't use (such as tracking ids added by other sites) are ignored. The command
// shows the whole link (including its format, which can only be selected once loaded).
const initialParams = knownParams(
  new URLSearchParams(window.location.search),
  COVERAGE_COMMAND_KEYS,
);
loadCoverageFromParams(initialParams);
if (initialParams.toString() === "") {
  showOutputMessage("calculate to see results");
} else {
  showCommand(initialParams);
  showOutputMessage("loading...");
}

// When the page was opened from a shared link: once the Pokémon data and the format
// months are loaded, restore the link's format, and calculate if it has a team. A command
// run while waiting replaces the link.
const linkRestoreNumber = startRestore();
Promise.all([loadData(), formatMonthsReady])
  .then(async function () {
    if (!isReady) {
      // The status bar already says what went wrong.
      showOutputMessage(dataNotReadyMessage());
      return;
    }
    if (
      initialParams.toString() === "" ||
      !isLatestRestore(linkRestoreNumber)
    ) {
      return;
    }
    // Replaces "loading...", in case the link stops at a validation message.
    showOutputMessage("calculate to see results");
    if (initialParams.has("format")) {
      await restoreFormatParam(initialParams.get("format"));
    }
    if (!isLatestRestore(linkRestoreNumber)) {
      return;
    }
    if (initialParams.has("team")) {
      await runRestoredCoverage(initialParams);
    } else {
      showLeftOutOptions(leftOutFormat(initialParams));
    }
  })
  .catch(function (error) {
    setStatus("error: " + error.message);
  });
