# DEXGREP

Free and open source advanced Pokémon teambuilding tools.

Static site. No build, no dependencies.
Visit at: https://dexgrep.com/ or clone and run locally (see below).

## Tools - More information and examples below

- **Pokémon Search**: filter all Pokémon that match specified criteria, highly configurable
- **Pokémon Team Matchup Calculator**: enter a team (or import one from Showdown or PokéPaste) and see each member's weaknesses and resistances, with aggregate counts
- **Pokémon Team Coverage Calculator**: enter your team's moves (or import a team from Showdown or PokéPaste) and see their type coverage, and which Pokémon (optionally in a Smogon format) they can't hit super effectively

## Running Locally

The site uses `fetch()` for filter data, so it needs to be served over HTTP. Opening `index.html` directly as a file won't work.

```bash
git clone https://github.com/btenc/dexgrep
cd dexgrep
python3 -m http.server
# open http://localhost:8000
```

## Pokémon Search

Create simple or complex queries that return all Pokémon that match the constraints.

### Usage

1. Add filters using the `+` buttons in each section
2. Press **run** or hit Enter to query
3. Results show type matchup columns computed with ability awareness
4. Click any stat column header to sort
5. Use **share** to copy a URL that restores the current query
6. Tick **sprites** in the header to show Pokémon sprites in the results
7. The line starting with `$` shows the query as a command, e.g. `dexgrep --moves thunderbolt.stab --sort spatk.desc`. It stays in sync with the form both ways: changing the form updates the command, and typing a command fills in the form. Press Enter in it to run. Each `--option value` matches a parameter in the share URL: `--gen`, `--name`, `--ptype`, `--moves`, `--ability`, `--etype`, `--stat`, `--sort`, `--filter` and `--format` (use `--gen champions` for Champions).

### Filters

- **Name**: include or exclude by name substring, or match a name exactly ("is exactly"), AND/OR-able
- **Type**: filter by the Pokémon's own type(s), AND/OR-able
- **Moves**: filter by possible moves, with optional STAB check, AND/OR-able
- **Type Effectiveness**: filter by how a type hits the Pokémon (resists, immune, weak, etc.)
- **Ability**: filter by ability name, OR-able
- **Stats**: numeric comparisons on any stat, BST, or dex #, AND-able
- **Filters**: limit results to one or more curated Pokédex lists (such as the original 151), AND-able across categories
- **Format + Usage**: select a Smogon usage stats month and format to filter results to only Pokémon present in that format and show their usage % in the results

### Examples

"What are all the electric type Pokémon that are dual type with either ghost or flying, can use Discharge or Thunderbolt, Volt Switch, and either Shadow Ball with STAB or Tailwind, are immune to ground, and have a special attack equal to or over 90 sorted by special attack descending?"

<details>
<summary>Example screenshot</summary>

![Electric Example](assets/electric_example.png)

</details>

"What is the fastest alolan Pokémon?"

<details>
<summary>Example screenshot</summary>

![Alolan Example](assets/alolan_example.png)

</details>

### Abilities not taken into account for type matchups

- **Filter / Solid Rock / Prism Armor**: reduce super-effective damage by 25%, still "weak" to those types (1.5x)
- **Multiscale / Shadow Shield / Tera Shell**: conditional (full HP, first hit), not static
- **Ice Scales / Punk Rock**: halve a damage category (special / sound), not type-specific
- **Protean / Libero / Forecast / Multitype / RKS System**: type changes dynamically
- **Fluffy** (contact halving part, fire weakness is used), **Soundproof**, **Bulletproof**: move-specific, not type-specific

## Pokémon Team Matchup Calculator

Show an analysis / breakdown of the entered Pokémon team's weaknesses and resistances.

### Usage

1. Optionally select a generation to only allow Pokémon from it, and use its types, abilities, and type chart
2. Type a Pokémon name into any of the 6 team slots (autocomplete supported)
3. Optionally enter an ability override in the second field for each slot to account for matchup-modifying abilities (e.g. Levitate, Flash Fire)
4. Or open **import a team from Showdown or PokéPaste**, paste a team exported from Pokémon Showdown or a pokepast.es link, and press **import**. Each Pokémon and its ability are filled in, and the matchups are calculated. A Pokémon holding its Mega Stone (or a form-changing item like the Red Orb or Rusted Sword) is entered as that form, with that form's ability. Nicknames, items, EVs, natures and Tera Types don't change type matchups, and are ignored
5. Press **calculate** or hit Enter
6. Use **share** to copy a URL that restores the current result table
7. Tick **sprites** in the header to show Pokémon sprites in the grid
8. The line starting with `$` shows the team as a command, e.g. `dexgrep --gen 9 --team tyranitar,rotom-wash:levitate`. It stays in sync with the form both ways. Press Enter in it to run.

The grid shows each Pokémon's defensive matchup against every type (only the types that existed in the selected generation). Aggregate weak/resist counts appear at the bottom.

<details>
<summary>Example screenshot</summary>

![Team Matchups Example](assets/team_matchups_example.png)

</details>

## Pokémon Team Coverage Calculator

Check a Pokémon team's offensive coverage, and find the Pokémon its moves can't hit super effectively.

### Usage

1. Optionally select a generation (which also checks that each move existed in it), and a Smogon format to only check the Pokémon used in it
2. Enter up to 4 moves for each of the 6 team slots (autocomplete supported). Pokémon names are optional, and label the results
3. Or open **import a team from Showdown or PokéPaste**, paste a team exported from Pokémon Showdown or a pokepast.es link, and press **import**. Each Pokémon and its moves are filled in, and the coverage is calculated. A Pokémon holding its Mega Stone (or a form-changing item like the Red Orb or Rusted Sword) is entered as that form. Hidden Power counts as Normal type, because the move data has a single Hidden Power
4. Press **calculate** or hit Enter
5. Use **share** to copy a URL that restores the current team
6. Tick **sprites** in the header to show Pokémon sprites in the results
7. The line starting with `$` shows the team as a command, e.g. `dexgrep --format 2026-11:gen9championsvgc2026regmc-0 --team garchomp:earthquake.rock-slide`. It stays in sync with the form both ways. Press Enter in it to run.

The results:

- **Type coverage**: each team member's best hit against every type, and a `# super effective` count for each type (red = nothing on the team hits it super effectively)
- **Not hit super effectively**: every Pokémon none of the moves hit super effectively, with your best hit against it (`0x` no effect, `0.25x` double resisted, `0.5x` resisted, `1x` neutral). With a format selected, only Pokémon used in it are listed, most used first. Each Pokémon's real types are used, so dual types are handled (Thunderbolt hits Water, but not Water/Ground)
- **Abilities**: a Pokémon could have any one of its abilities, so the one that is worst for you is assumed, and shown when it matters (e.g. Levitate against Earthquake)

Status moves (like Protect) are ignored. Only each move's type is used: your own Pokémon's abilities (such as Scrappy) and special cases (such as Freeze-Dry against Water) are not detected.

<details>
<summary>Example screenshot</summary>

![Team Coverage Calculator Example](assets/coverage_example.png)

</details>

## Data

Pokémon data is fetched from [PokéAPI](https://pokeapi.co) and cached to your browser's localStorage. Hit "refresh data" to re-fetch from the API (this is limited to once per day).

Usage stats are fetched live from [Smogon](https://www.smogon.com/stats/) when a format is selected.

## Development

Format with [Prettier](https://prettier.io) (default config) before pushing:

```bash
npx prettier@latest . --write
```

### Name maps

Smogon and Showdown names mostly become PokéAPI names by lowercasing and replacing spaces with `-`. The files in `maps/` list the exceptions:

- `maps/pokemon.json`: Pokémon names (`"Mr. Mime": "mr-mime"`), for usage stats and team import
- `maps/moves.json`: move names (`"Vise Grip": "vice-grip"`), for team import
- `maps/items.json`: held items that change a Pokémon's form in battle (Red Orb: Groudon → `groudon-primal`), for team import. Mega Stones are found by name, so they need no entry

### Checking the data

```bash
node scripts/check-data.mjs
```

Checks `maps/` and `filters/` against PokéAPI, Showdown and Smogon's latest usage stats, and lists any name that is missing or maps to the wrong Pokémon. GitHub also runs it weekly and on pushes that touch those files.

### Guidelines

- Any logic that could reasonably apply to more than one tool should live in `shared.js`: please pull the generic part out rather than duplicating it.
- Readability is preferred over clever or overly compact code.

### On AI Use

Contributions that are AI-assisted are welcome, but all code should be reviewed and understood by the contributor before submitting. This is a "for fun" project, if you are not learning something, what's the point?

### Adding Filters

Drop a JSON file (array of PokéAPI slugs) into `filters/` and add an entry to `filters/index.json`:

```json
{ "id": "your-filter", "name": "Display Name", "category": "Category Name" }
```

The optional `gen` field auto-applies a generation when the filter is selected. The `category` field groups filters into collapsible sections in the UI. Then run the data check.
