async function loadFilters() {
  const index = await fetchJSON(SITE_ROOT_URL + "filters/index.json");

  // Fetch all filter files concurrently, then store them in index order.
  // (Storing each as it arrived would list them in whichever order the requests
  // happened to finish.)
  const results = await Promise.all(
    index.map(async ({ id, name, gen, category }) => {
      const names = await fetchJSON(SITE_ROOT_URL + "filters/" + id + ".json");
      return { id, name, gen: gen || null, category: category || null, names };
    }),
  );

  for (const { id, name, gen, category, names } of results) {
    FILTER_DATA[id] = { name, category, gen, pokemon: new Set(names) };
  }
}

const filtersReady = loadFilters().catch((e) => {
  console.error("failed to load filters:", e);
  filtersLoadFailed = true;
  setStatus("error: failed to load filters");
});
