# Alcohol calculations

Alcohol volume must not be used as gram weight. `alcohol.js` parses metric ml/cl/dl/l and ABV, including decimal commas and explicit counts. One drink serving is entered as one item; its optional gram weight stays blank unless a real mass is supplied. No drink-density conversion to grams is invented.

For an explicitly described plain, unsweetened spirit with a single volume and ABV, the app calculates locally, without an AI request:

```
alcohol kcal = volumeMl × ABV/100 × 0.789 g/ml × 7 kcal/g
```

Thus 3cl =30ml at50% ABV gives82.845kcal, displayed82.85 and logged83. Two such servings total165.69kcal before display rounding. Alcohol can supply energy even with zero carbohydrate/protein/fat. The assumed unsweetened/no-mixer basis is stated. Flavoured/sweetened spirits, beer, wine, cider, liqueurs and cocktails cannot use the plain-spirit shortcut. Unknown brands are not silently assumed unsweetened merely because an ABV is supplied. The ethanol density is an approximation near room temperature and the energy factor is the standard7kcal/g approximation, not an exact metabolic measurement.

All AI text-food responses now include nullable alcohol metadata: whole serving volume, drink category and alcoholic ingredient components with their own volumes and ABVs. For drinks, the AI must return per-item macros; per100g drink responses fail validation instead of treating ml as g. The app computes the alcohol energy itself and adds other nutrient energy using available carbohydrate4kcal/g, protein4, fat9 and fibre2. The model's standalone calorie field and invented gram weight are ignored for these drink responses. Explicit single-drink volume/ABV overrides model guesses; if a model serving volume differs, its per-serving nutrients scale consistently. Cocktail ingredient volumes/strengths are summed separately, rather than applying a bottle's ABV to the whole glass. Impossible component volumes, missing metadata, negative values and ABV above100% are refused. Zero-ABV drinks can still have carbohydrate energy.

Sugar, other ingredients, serving sizes and recipes are still AI estimates unless actual label data is available. Beer/wine organic acids, polyols and recipe variation mean this is not a promise of exact calories for every brand or cocktail. Explicit label/barcode imports retain their published energy totals; the alcohol calculation is not added to label calories a second time. Assumptions are displayed. Plain spirits with unspecified volume/ABV require label data or a clearly stated AI serving assumption rather than a false precise calculation.

Corrections are supported in scan re-analysis, the scan pencil modal and the logged-food pencil Ask AI. A wrong gram-based result can be replaced by a per-item drink calculation, clearing stale per100g fields and bogus mass. The logged editor still requires Save changes and preserves entry identity; modal corrections still require Update. Existing saved entries are not bulk rewritten. New calculation/volume context is retained locally for later corrections. Existing count is preserved unless the user supplies a new count. No user-configurable constants or dependencies were added.

Tests cover cl/ml/dl/l, decimal commas, counts, zero macros with alcohol energy, beer/wine/liqueur/cocktail nutrients, recipe components, serving-volume corrections, zero ABV, invalid input and metadata, nonalcohol regression cases, replacing a bad3g draft, stored correction context and unknown brands. Mocked browser checks cover the reported82.845kcal result without a key, unit-toggle safety,83kcal save, existing log correction/save to the same ID, scan re-analysis and pencil repair, beer/cocktail formulas and normal-food/edit regressions. No paid live AI request was made.

## UK pint default

An unspecified pint, UK pint, British pint or imperial pint uses568.26125ml, displayed568.26ml. This is parsed locally and enforced when normalizing drink responses, rather than left to a model's regional guess. Explicit ml/cl/dl/l amounts take precedence over a pint label. A US/American pint is473.176473ml only when explicitly requested. Two pints uses quantity2 of a single pint, and half a pint uses quantity0.5; volume and count are not both multiplied. The optional mass remains blank. Plain spirits still need ABV for the local calculation; beer/cider recipes and unspecified strengths remain clearly labelled estimates. AI request instructions use the same UK default, including corrections through Ask AI.
