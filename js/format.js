// Loads Smogon usage stats for the pages with a format picker (search and coverage).
//
// smogon.com/stats does not send CORS headers, so browser JS can't read it directly.
// We route requests through a Cloudflare Worker (WORKER_URL) that fetches smogon.com
// server-side and adds the required CORS header. The data is public; we're just bridging
// a browser restriction.
//
// How it works:
//   1. Page load  -> fetch smogon.com/stats/ -> parse month links -> populate month dropdown
//   2. Pick month -> fetch smogon.com/stats/YYYY-MM/ -> parse format links -> populate format dropdown
//   3. Pick format -> fetch the .txt usage file -> parse it -> usageMap (read by the page)

const SMOGON_STATS_URL = "https://www.smogon.com/stats";
// Cloudflare Worker that proxies smogon.com/stats with CORS headers.
const WORKER_URL = "https://dexgrep.wten.workers.dev";
// Give up on a Smogon request after this long, so a slow or unreachable worker can't
// leave the page waiting forever (the pages wait for the month list before running a
// shared link).
const SMOGON_TIMEOUT_MS = 15000;

// Fetch via CORS-enabled worker. The worker mirrors smogon.com/stats at its root,
// so we strip the smogon base URL and prepend the worker URL.
async function smogonFetch(url) {
  const path = url.replace(SMOGON_STATS_URL, "");
  const response = await fetch(WORKER_URL + path, {
    signal: AbortSignal.timeout(SMOGON_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${url}`);
  }
  return response.text();
}

// Extract month and format links from smogon.com/stats/.
function parseLinks(html, pattern) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const hrefs = [...doc.querySelectorAll("a[href]")].map(function (link) {
    return link.getAttribute("href");
  });
  return hrefs.filter(function (href) {
    return pattern.test(href);
  });
}

// Parses a Smogon stats .txt file and returns a Map of Smogon name -> usage %.
// Each data line looks like:  |  1 | Landorus-Therian          |  56.789% | ...
function parseUsageFile(text) {
  const usage = new Map();
  for (const line of text.split("\n")) {
    const match = line.match(/^\s*\|\s*\d+\s*\|\s*([^|]+?)\s*\|\s*([\d.]+)%/);
    if (match) {
      usage.set(match[1].trim(), parseFloat(match[2]));
    }
  }
  return usage;
}

// Smogon display names are turned into PokeAPI slugs by smogonNameToSlugs (in shared.js,
// which the Showdown team import also uses).

// State
// These are read directly by the page's own script (search.js or coverage.js).

let usageMap = null; // Map<pokeapiSlug, usagePct> | null  (null = no format loaded)
let usageFormatId = null; // e.g. "gen9vgc2026regma-0"
let usageYearMonth = null; // e.g. "2026-04"
let allFormatIds = []; // full list for the selected month, before cutoff filtering
let usageLoading = false; // true while the chosen format's usage file is being fetched

// Returns the Smogon usage % for a Pokémon, or null when no format is loaded
// or the Pokémon does not appear in it.
function usagePercentFor(pokemon) {
  if (usageMap === null) {
    return null;
  }
  const percent = usageMap.get(pokeapiName(pokemon));
  if (percent === undefined) {
    return null;
  }
  return percent;
}

// The usage% table cell, shared by the search and coverage tables: the Pokémon's usage
// in the selected format, or "-" when no format is loaded or it isn't used there.
function renderUsageCell(pokemon) {
  const percent = usagePercentFor(pokemon);
  if (percent === null) {
    return `<td class="sv">-</td>`;
  }
  return `<td class="sv">${percent.toFixed(2)}%</td>`;
}

// Request counters.
// Each new month or format request increases its counter. When a response arrives, it is
// only used if its counter is still the latest one. Otherwise the user has already picked
// something else (or cleared the format), and the old response would overwrite the newer
// choice, so it is ignored.
let latestMonthRequest = 0;
let latestFormatRequest = 0;

// Init

// Fetches the month list and populates the month <select> on page load.
// formatMonthsReady (below) lets the page wait for it before restoring a shared link.
async function initFormatMonthDropdown() {
  const monthSelect = document.getElementById("format-month");
  const formatSelect = document.getElementById("format-id");

  // Disable both selects during the initial month-list fetch.
  // Option text is used for state instead of #format-status, because clearFormat()
  // clears status text but only sets monthSelect.value="" (never rewrites innerHTML).
  monthSelect.disabled = true;
  monthSelect.innerHTML = '<option value="">loading...</option>';
  formatSelect.disabled = true;

  const html = await smogonFetch(SMOGON_STATS_URL + "/");
  const months = parseLinks(html, /^\d{4}-\d{2}\/$/)
    .map(function (href) {
      return href.slice(0, -1); // remove the trailing "/"
    })
    .reverse();

  const monthOptions = months.map(function (month) {
    return `<option value="${escapeHTML(month)}">${escapeHTML(month)}</option>`;
  });
  monthSelect.innerHTML =
    '<option value="">month</option>' + monthOptions.join("");
  monthSelect.disabled = false;
  // format select stays disabled until user picks a month
}

const formatMonthsReady = initFormatMonthDropdown().catch(function (error) {
  console.warn("[format] Could not load month list:", error.message);
  const monthSelect = document.getElementById("format-month");
  monthSelect.innerHTML = '<option value="">unavailable</option>';
  // leave monthSelect.disabled = true — the month list failed, the dropdown is unusable
});

// Event handlers

// Populates the format dropdown from allFormatIds, filtered by the checkbox state.
// Without "show all", only the "-0" (all players) version of each format is listed.
function populateFormatDropdown(showAll) {
  const formatSelect = document.getElementById("format-id");

  let ids = allFormatIds;
  if (!showAll) {
    ids = allFormatIds.filter(function (id) {
      return id.endsWith("-0");
    });
  }

  const formatOptions = ids.map(function (id) {
    return `<option value="${escapeHTML(id)}">${escapeHTML(id)}</option>`;
  });
  formatSelect.innerHTML =
    '<option value="">format</option>' + formatOptions.join("");
}

// Called when the user toggles the "all suffix options" checkbox.
function onFormatCutoffToggle(showAll) {
  // No month's formats are loaded yet, so there is no list to rebuild.
  if (allFormatIds.length === 0) {
    return;
  }

  const formatSelect = document.getElementById("format-id");
  const chosenFormatId = formatSelect.value;
  populateFormatDropdown(showAll);

  if (chosenFormatId === "") {
    return;
  }

  // Rebuilding the options resets the selection, so select the chosen format again
  // (this also works while its usage data is still loading). If it is no longer listed
  // (a -1500 format while hiding suffixes), it can't be shown, so clear it rather than
  // keep using usage data the dropdown doesn't show.
  formatSelect.value = chosenFormatId;
  if (formatSelect.value !== chosenFormatId) {
    onFormatChange("");
  }
}

// Called when the user picks a month. Loads that month's format list.
// Returns true if the list was loaded and shown, or false if it failed, there was no
// month, or a newer request replaced this one while it was loading.
async function onFormatMonthChange(yearMonth) {
  const formatSelect = document.getElementById("format-id");
  const statusEl = document.getElementById("format-status");

  // Picking a month also cancels any format that was still loading.
  latestMonthRequest += 1;
  latestFormatRequest += 1;
  const thisRequest = latestMonthRequest;

  usageMap = null;
  usageFormatId = null;
  usageLoading = false;
  if (yearMonth) {
    usageYearMonth = yearMonth;
  } else {
    usageYearMonth = null;
  }
  allFormatIds = [];
  formatSelect.disabled = true;
  formatSelect.innerHTML = '<option value="">format</option>';
  statusEl.textContent = "";

  if (!yearMonth) {
    return false;
  }

  formatSelect.innerHTML = '<option value="">loading...</option>';
  try {
    const html = await smogonFetch(`${SMOGON_STATS_URL}/${yearMonth}/`);
    if (thisRequest !== latestMonthRequest) {
      return false; // another month was picked while this one was loading
    }
    // Smogon serves these as .txt.gz in the directory listing, but the plain
    // .txt URL still resolves (the server decompresses on the fly).
    allFormatIds = parseLinks(html, /\.txt(\.gz)?$/)
      .map(function (href) {
        return href.replace(/\.txt(\.gz)?$/, "");
      })
      .reverse();
    const showAll = document.getElementById("format-all-cutoffs").checked;
    populateFormatDropdown(showAll);
    formatSelect.disabled = false;
    return true;
  } catch (error) {
    if (thisRequest !== latestMonthRequest) {
      return false;
    }
    formatSelect.innerHTML = '<option value="">not found</option>';
    console.warn(
      "[format] Failed to load formats for",
      yearMonth,
      error.message,
    );
    return false;
  }
}

// Builds the status text shown after a format loads. When some Smogon names could not be
// matched to our database, it also asks the user to report the format.
function renderFormatStatus(pokemonCount, unmatchedCount) {
  const statusEl = document.getElementById("format-status");

  if (unmatchedCount === 0) {
    statusEl.textContent = `${pokemonCount} Pokémon`;
    return;
  }

  const formatName =
    escapeHTML(usageYearMonth) + "/" + escapeHTML(usageFormatId);
  statusEl.innerHTML =
    `${pokemonCount} Pokémon ` +
    `<span class="error-text">(${unmatchedCount} unmatched, so ` +
    `<a href="https://github.com/btenc/dexgrep/issues" target="_blank" rel="noopener">please report</a>: ` +
    `${formatName} as having an issue.)</span>`;
}

// Counts the slugs that have no match in our Pokemon database, and logs each one.
// These need a mapping added to maps/pokemon.json.
// Returns 0 if the Pokemon database has not loaded yet (nothing to compare against).
function countUnmatchedSlugs(usageBySlug, formatId) {
  if (!isReady) {
    return 0;
  }

  const databaseSlugs = new Set(
    Object.values(pokemonDatabase).map(pokeapiName),
  );
  let unmatched = 0;
  for (const slug of usageBySlug.keys()) {
    if (!databaseSlugs.has(slug)) {
      unmatched += 1;
      console.error(
        `[format] "${slug}" not in database (${usageYearMonth}/${formatId}) - add to maps/pokemon.json`,
      );
    }
  }
  return unmatched;
}

// Called when the user picks a format. Fetches and parses the usage .txt file.
async function onFormatChange(formatId) {
  const statusEl = document.getElementById("format-status");

  latestFormatRequest += 1;
  const thisRequest = latestFormatRequest;

  usageMap = null;
  usageFormatId = null;
  usageLoading = false;

  if (!formatId) {
    statusEl.textContent = "";
    return;
  }

  usageLoading = true;
  statusEl.textContent = "loading...";
  try {
    // Fetch the name maps and the usage file in parallel.
    const [maps, usageText] = await Promise.all([
      loadNameMaps(),
      smogonFetch(`${SMOGON_STATS_URL}/${usageYearMonth}/${formatId}.txt`),
    ]);
    if (thisRequest !== latestFormatRequest) {
      return; // the user picked another format (or cleared it) while this one was loading
    }

    const smogonUsage = parseUsageFile(usageText); // Map<smogonName, pct>
    const usageBySlug = new Map(); // Map<pokeapiSlug, pct>

    for (const [smogonName, percent] of smogonUsage) {
      for (const slug of smogonNameToSlugs(smogonName, maps.pokemon)) {
        let previousPercent = 0;
        if (usageBySlug.has(slug)) {
          previousPercent = usageBySlug.get(slug);
        }
        usageBySlug.set(slug, previousPercent + percent);
      }
    }

    usageMap = usageBySlug;
    usageFormatId = formatId;
    usageLoading = false;
    const unmatched = countUnmatchedSlugs(usageBySlug, formatId);
    renderFormatStatus(usageBySlug.size, unmatched);
  } catch (error) {
    if (thisRequest !== latestFormatRequest) {
      return;
    }
    usageMap = null;
    usageFormatId = null;
    usageLoading = false;
    statusEl.textContent = "failed";
    console.warn("[format] Failed to load usage data:", error.message);
  }
}

// Resets all format/usage state and clears the UI.
function clearFormat() {
  // Ignore any month or format responses that are still on their way.
  latestMonthRequest += 1;
  latestFormatRequest += 1;

  usageMap = null;
  usageFormatId = null;
  usageYearMonth = null;
  allFormatIds = [];
  usageLoading = false;

  const monthEl = document.getElementById("format-month");
  const formatEl = document.getElementById("format-id");
  const statusEl = document.getElementById("format-status");
  const cutoffsEl = document.getElementById("format-all-cutoffs");
  monthEl.value = "";
  formatEl.disabled = true;
  formatEl.innerHTML = '<option value="">format</option>';
  statusEl.textContent = "";
  cutoffsEl.checked = false;
}

// Restoring a format from the URL or the command line
//
// The "format" param looks like "2026-11:gen9championsvgc2026regmc-0" (month, then format id).

// Returns the format the dropdowns show, as "YYYY-MM:formatId", or "" if none is chosen.
function selectedFormatParam() {
  const month = document.getElementById("format-month").value;
  const formatId = document.getElementById("format-id").value;
  if (month === "" || formatId === "") {
    return "";
  }
  return month + ":" + formatId;
}

// For a shared link or typed command: returns "--format ..." when the params asked for a
// format that could not be selected (Smogon doesn't list it, or the month list failed to
// load). Returns "" when no format was asked for, or it was selected.
function unrestoredFormatOption(params) {
  const formatParam = params.get("format");
  if (formatParam === null || formatParam === selectedFormatParam()) {
    return "";
  }
  return "--format " + formatParam;
}

// Returns why the chosen format can't be used in a query yet, or "" when it can (or when
// no format is chosen). Without this, a query run while the usage file is still loading
// (or after it failed) would quietly ignore the format.
function formatNotReadyMessage() {
  if (selectedFormatParam() === "" || usageMap !== null) {
    return "";
  }
  if (usageLoading) {
    return "smogon usage data is still loading, try again in a moment";
  }
  return "smogon usage data failed to load - clear the format and choose it again";
}

// Returns why the page can't run yet (the Pokémon data or the chosen format isn't
// loaded), or "" when it can. Checked before running, by the pages with a format.
function dataOrFormatNotReadyMessage() {
  const dataMessage = dataNotReadyMessage();
  if (dataMessage !== "") {
    return dataMessage;
  }
  return formatNotReadyMessage();
}

// Selects and loads the given month and format.
async function restoreFormat(yearMonth, formatId) {
  const monthEl = document.getElementById("format-month");
  monthEl.value = yearMonth;

  // Setting a <select> to a value it has no option for leaves it empty. In that case
  // Smogon doesn't list the month, so don't request it.
  if (monthEl.value !== yearMonth) {
    clearFormat();
    return;
  }

  // Load the month's format list, unless that month is already loaded.
  const monthAlreadyLoaded =
    usageYearMonth === yearMonth && allFormatIds.length > 0;
  if (!monthAlreadyLoaded) {
    const monthLoaded = await onFormatMonthChange(yearMonth);
    if (!monthLoaded) {
      // Failed, or a newer restore replaced this one. Either way, stop here so this
      // older request can't undo the newer one.
      return;
    }
  }

  // A non-zero cutoff (e.g. "-1500") is only listed when all suffixes are shown.
  if (formatId !== "" && !formatId.endsWith("-0")) {
    document.getElementById("format-all-cutoffs").checked = true;
    populateFormatDropdown(true);
  }

  const formatEl = document.getElementById("format-id");
  formatEl.value = formatId;
  if (formatId !== "" && formatEl.value === formatId) {
    if (usageFormatId === formatId) {
      return; // this format's usage data is already loaded
    }
    await onFormatChange(formatId);
  } else {
    // Not a format Smogon lists for this month: clear any usage data from before.
    formatEl.value = "";
    await onFormatChange("");
  }
}

// Selects and loads a "YYYY-MM:formatId" param. null, "" or a badly shaped value clears
// the format. Used when loading a shared URL and when a command is run.
async function restoreFormatParam(formatParam) {
  if (formatParam === null || formatParam === "") {
    clearFormat();
    return;
  }
  const separatorIndex = formatParam.indexOf(":");
  if (separatorIndex === -1) {
    clearFormat();
    return;
  }
  const yearMonth = formatParam.slice(0, separatorIndex);
  const formatId = formatParam.slice(separatorIndex + 1);
  await restoreFormat(yearMonth, formatId);
}

// Same as restoreFormatParam, for typing in the command line: it does nothing when the
// dropdowns already show that format, so typing the rest of a command doesn't reload
// the format on every keystroke.
function previewFormatParam(formatParam) {
  let wanted = formatParam;
  if (wanted === null) {
    wanted = "";
  }
  if (wanted === selectedFormatParam()) {
    return;
  }
  restoreFormatParam(wanted);
}

// Wire up the format controls on the page.

function bindFormatControls() {
  const monthSelect = document.getElementById("format-month");
  const formatSelect = document.getElementById("format-id");
  const cutoffsCheckbox = document.getElementById("format-all-cutoffs");

  monthSelect.addEventListener("change", function () {
    onFormatMonthChange(monthSelect.value);
  });
  formatSelect.addEventListener("change", function () {
    onFormatChange(formatSelect.value);
  });
  cutoffsCheckbox.addEventListener("change", function () {
    onFormatCutoffToggle(cutoffsCheckbox.checked);
  });
  bindClick("format-clear", clearFormat);
}

bindFormatControls();
