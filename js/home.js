// Home page flair: a random Pokémon, shown as if it were the output of a command.
//
//   $ dexgrep --random
//   [sprite] #445 garchomp
//            [another]

// Only pick from the main national dex (gen 1 to 9), so every pick has a normal sprite.
const RANDOM_POKEMON_MAX_ID = GENERATION_MAX_DEX[9];

function randomPokemonId() {
  return Math.floor(Math.random() * RANDOM_POKEMON_MAX_ID) + 1;
}

// Asks PokeAPI for one entry of its Pokémon list. The list is in national dex
// order, so the entry at offset (id - 1) is the Pokémon with that id.
async function fetchPokemonName(id) {
  const offset = id - 1;
  const response = await fetchJSON(
    `${POKEAPI}/pokemon?offset=${offset}&limit=1`,
  );
  return response.results[0].name;
}

function renderRandomPokemon(id, name) {
  const spriteURL = SPRITE_BASE_URL + id + ".png";
  // "is:" finds exactly this Pokémon ("includes:mew" would also find mewtwo).
  const searchURL =
    "pages/search.html?name=" + encodeURIComponent("is:" + name);

  return `
    <div class="random-pokemon-command">$ ${COMMAND_NAME} --random</div>
    <div class="random-pokemon-result">
      <img src="${spriteURL}" alt="" width="96" height="96" />
      <div class="random-pokemon-name">
        <a href="${searchURL}">#${id} ${escapeHTML(name)}</a>
        <button type="button" id="random-pokemon-again">another</button>
      </div>
    </div>
  `;
}

async function showRandomPokemon() {
  const box = document.getElementById("random-pokemon");
  const id = randomPokemonId();

  let name;
  try {
    name = await fetchPokemonName(id);
  } catch (error) {
    // No connection or PokeAPI is down. On the first try nothing is shown yet, so the
    // empty box is hidden (the page works fine without it). After that, the current
    // Pokémon stays on screen and the "another" button says it failed.
    console.warn("could not load a random pokemon:", error.message);
    const againButton = document.getElementById("random-pokemon-again");
    if (againButton !== null) {
      flashButtonText(againButton, "failed");
    } else {
      box.hidden = true;
    }
    return;
  }

  box.innerHTML = renderRandomPokemon(id, name);
  bindClick("random-pokemon-again", showRandomPokemon);
}

showRandomPokemon();
