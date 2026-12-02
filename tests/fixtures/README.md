# Restaurant nutrition fixture

`mcd-fi-double-cheeseburger.json` contains the name, product identifier and nutrient facts returned by McDonald's Finland's public product-page data on 2 December 2026:

- Product page: https://www.mcdonalds.com/fi/fi-fi/tuote/tuplajuustohampurilainen.html
- Page data: https://www.mcdonalds.com/dnaapp/itemDetails?country=FI&language=fi&showLiveData=true&item=200060

It distinguishes per-serving `value` (462 kcal, 179.8 g) from `hundred_g_per_product` (257 kcal per 100 g). This is an offline test fixture, not a hardcoded nutrition database shipped to the app. Runtime imports read the public official source anew. Restaurant values can change.

`bk-whopper-nutrition.html` is the published nutrition-table markup from https://burgerking.fi/tuote/whopper/ fetched on 2 December 2026 (617 kcal per 285 g standard product). It exercises locale decimals and per-serving table parsing. The Subway reference and its source/version guard are documented in docs/RESTAURANT-LOOKUP.md.
