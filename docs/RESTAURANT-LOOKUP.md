# Finnish official restaurant lookup

Food descriptions naming McDonald's, Burger King or Subway first use official Finnish sources rather than silently asking AI to recall nutrition. Exact standard matches can import directly; ambiguous variants/sizes require selecting a menu item. Subway always requires a reference-portion choice. The user can explicitly choose **Use AI estimate**, which uses the selected provider/key and labels the result unverified.

## Sources

- **McDonald's Finland:** live `https://www.mcdonalds.com/fi/fi-fi.sitemap.xml` discovers product URLs, then the existing page-ID/public nutrition reader imports the whole official serving. Product URL imports and the earlier Double Cheeseburger alias remain supported. English aliases cover common names; other queries can browse/filter the official product list.
- **Burger King Finland:** live `https://burgerking.fi/tuotteet/` provides its `data-products` JSON list. Product pages such as `https://burgerking.fi/tuote/whopper/` publish serving weight and nutrient rows. All six tracked nutrients must parse successfully; missing values are not invented as zero.
- **Subway Finland:** the current official nutrition document is linked from `https://www.subway.fi/fi/allergeenit`. Its October 2026 PDF is `https://cdn.sanity.io/files/1w9rgnk1/production/e2b67d11b639ecafa69f928badcd4b32ec3e85fe.pdf`. `www/subway-reference.json` contains 115 reviewed reference portions extracted from that document. This avoids shipping a PDF parser or requiring an AI call. Each lookup checks that the official page still links that nutrition document; it checks again after selection. A changed/unreadable document fails closed rather than calling an old snapshot current.

All external source requests use the existing native Capacitor HTTP facility, with browser fetch as a fallback. No additional API key, paid search tool, dependency or backend is introduced. Catalogues are cached only for the current page session; live product nutrition is fetched when selected. Saved log entries retain the values imported at the time, as before.

## Recipe limits

Official data describes a published standard/reference recipe, not an exact measurement of the actual food eaten. Portions and preparation vary. Subway create-your-own values are for **15 cm bread + protein + fresh vegetables**; cheese is included where the document names it. Sauces/extra cheese/custom changes need separate entries or a clearly labelled estimate. Paninis follow the document's recommended 15 cm recipe. Salads, wraps, mini subs, snacks and ingredients have their own distinct reference portions and weights.

A custom 30 cm/footlong Subway request is not silently mapped to a 15 cm serving. It continues directly to a clearly labelled AI estimate when there are no reference choices. Users can also intentionally log two 15 cm reference portions, but this is not a verified custom footlong recipe. Foreign-country requests and unsupported URLs do not silently become Finnish nutrition. Broad brand recognition from a photo is still an AI estimate; verified menu lookup is selected by a product name/link.

## UI and data

`restaurant-catalog.js` handles discovery, safe matching, reference validation and imports. The existing text-entry and re-analysis paths in `index.html` use it. A stable-height menu picker supports filtering, Cancel and explicit AI fallback. Android Back closes the picker before its parent, and canceled/obsolete requests cannot open a delayed picker or add a late item. All successful imports use Per item, quantity 1 unless a count is supplied. Source/recipe information stays attached to the item; existing food/history/calibration records are preserved.

## Updating Subway data

Download the new official PDF, run `pdftotext -layout`, then use `scripts/build-subway-reference.py` as the converter. Review the column order, recipe assumptions, source URL and edition when updating the script/reference. The app deliberately refuses to import a new publication until a compatible reviewed reference is shipped. `pdftotext` is a maintenance tool, not an app dependency.

Tests cover live-source-shaped Burger King HTML, McDonald's catalogue names/sizes, Subway reference matching and publication changes, country/host checks, explicit fallback, quantities and missing values. Browser checks use snapshots of the public sources and mocked AI replies; no paid AI request is required.

## Packaged products and portion selection

Name queries such as `Snickers 50g` and `Twix` now search the key-free public Open Food Facts search service (`https://search.openfoodfacts.org/search`). Finnish-tagged results are followed by worldwide results, so the user must confirm variant, package size and barcode. This is crowd-sourced label data, **not an official manufacturer lookup**. Search-index records are only identities: the selected barcode is fetched again from the existing Open Food Facts product endpoint before importing nutrition. No AI key is needed. An empty successful search now continues directly to a clearly labelled AI estimate using the selected provider/key, as requested by the user. Source/network errors still report their error. Nonempty lists retain product selection and the explicit estimate button.

A selected pack, labelled serving or explicitly counted multipack piece imports as **Per item, quantity 1**. Published per-serving values take precedence over scaling rounded per-100g data. Twix `2 x 25g` offers one 25g finger and the whole 50g packet. A serving is not automatically assumed to mean one piece. Missing nutrients remain blank/unknown. Millilitres are never automatically converted to grams. An unavailable item weight requires entering weight or per-item nutrition manually. Generic basic foods and correction questions still use the existing AI flow. To explicitly request a label lookup while reanalysing a food, use `product: Snickers 50g`.

Fixtures `off-snickers.json` (EAN 5000159461122) and `off-twix.json` (EAN 5000159461849) are relevant fields from public Open Food Facts snapshots retrieved 2 December 2026. They verify the source's rounded serving values (Snickers 50g: 240 kcal; Twix 25g: 123 kcal, whole packet: 246 kcal). These examples do not assert that every size/country variant has the same nutrition.

Photo imports now use a count and total estimated mass, converted to per-item entry: e.g. two identical visible 22g sweets use quantity 2, weight per item 22g. A whole prepared plate remains one combined meal portion. Multiple angles do not imply extra servings. Photos and AI-generated weights remain estimates, not verified product measurements.


## Photo recognition and nutrition lookup

Photo responses now include a lookup kind, exact product name and visible identifying evidence. A prepared meal always bypasses label lookup and remains one AI-estimated meal. A generic burger is not mapped to a restaurant menu product. Restaurant recognition requires an identifiable restaurant **and** named menu product, with explicit confirmation of the official serving before importing.

After AI recognition, packaged-food searches run concurrently, then each matching product/portion is confirmed in sequence through the existing selector. The selected full barcode record replaces AI nutrition, retaining its label provenance and attached temporary photos for follow-up questions. Photo-estimated mass never overwrites the selected label portion. If the search index and full record disagree on portion, the current full-record portion requires fresh confirmation. A selected packet/serving is one item; users can change its count before saving.

Use photo estimate reuses the already-generated AI result; it does not make another paid AI call. Cancel skips that product. Parent cancellation/session changes discard pending drafts and late responses. No match or network failure keeps a prominently labelled unverified photo estimate with the reason and a barcode-check suggestion. No source match is claimed in those cases. A selected label is crowd-sourced Open Food Facts data, not a guarantee of an exact manufacturer measurement. Other restaurants without supported official adapters remain estimates. No new dependency or API key is required for label lookups.


## Simplified product selector

Packaged-food lookup separates product choice from portion choice. The first screen lists product/variant and pack size, with exact-name matches ahead of variants. Multiple portion rows for the same barcode no longer appear there. Duplicate product-name/pack-size records are grouped, with all alternate barcodes retained under expandable Label details. Brand, country and barcode metadata is hidden there by default, not removed. Different sizes and named variants remain separate. Choosing an alternate record fetches that barcode's full data.

The second screen offers short portion names (Whole packet, One piece, One serving) with their weights. Back returns to product selection. An unambiguous single portion imports directly unless the full record disagrees with the search listing. Full-record nutrition and serving conversions are unchanged. Internally conflicting whole-pack weights below the labelled serving are not offered as whole-pack choices; valid serving choices remain available. No fixed minimum weight is applied to legitimate tiny products.

All chooser menus initially show eight results, with Show more and filtering preserving access to the rest. The search field and actions remain in their fixed positions. Restaurant source matching, photo recognition, estimate fallbacks and existing saved foods are preserved.


Product sizes now sort numerically from smallest to largest across variants. Name relevance breaks ties at the same size. Serving sizes retain their serving label. Grams and millilitres sort separately without conversion; missing sizes follow known sizes. Portion choices also sort ascending within their unit. Label records, nutrition values and saved foods are unchanged.

## Expanded Finnish chains and name-only routing (2 December 2026)

The app now has nine official-source integrations: McDonald's, Burger King, Subway, **Hesburger, KFC, Kotipizza, Taco Bell, Rolls burgers, and Friends & Brgrs**. These are adapters to specific public Finnish sources, not a universal web/Google search. Other chains and modified recipes still need a clearly labelled estimate or manual nutrition.

New sources and serving assumptions:

| Chain | Official source | Import basis |
| --- | --- | --- |
| Hesburger | `https://www.hesburger.fi/tuotteet` and linked product pages | Product `tuotteenravintoarvot` table, verified `ravintoarvot/annos`. Example Kerroshampurilainen: 668 kcal. Meal selections depend on chosen drink and side and are explicitly refused; add components separately. |
| KFC Finland | `https://www.kfc.fi/products/` and `/portion/.../` | Explicit kcal/macros per serving and published serving weight. Zinger Burger: 593.2 kcal / 193 g. Zinger-ateria is a different product; redirects to a different canonical product are refused. Meal values describe published default components. |
| Kotipizza | Public, anonymous `https://apim-kotipizza-ecom-prod.azure-api.net/products/api/commerceproduct/all` and `/api/commerce-ingredients/all` | Same standard-recipe calculation as its website: sum nutrient-per100g × ingredient dosing grams × recipe quantity /100. Select the size; one item is a whole selected pizza/product, not a slice. Americana Medium: 455 g ingredient amount, 984.65 kcal; Large: 910 g, 1969.3 kcal. These are recipe amounts, not a measured cooked weight. No account, API key, subscription header or new dependency is used. Missing ingredient/dosing/required nutrition causes that incomplete recipe-size to be omitted rather than assigned zero. Inactive, archived, hidden and non-default-menu products are excluded. |
| Taco Bell Finland | `https://tacobell.fi/menu/`, currently linked November 2026 `Ravintoarvotaulukko_11-26.pdf` | Bundled 49 distinct standard portions, default protein. Runtime verifies that the official page still links that exact nutrition document at catalog load and before import. A new/missing document fails closed until reference maintenance. Crunchwrap Supreme: 545 kcal /243 g. Multi-piece portion names remain intact. |
| Rolls | `https://rolls.fi/hampurilaiset/` and linked burger pages | `Per annos` column, not adjacent `Per 100 g`. PaPa: 870 kcal /441 g. The adapter covers the linked burger selection, not every separate side/drink page. |
| Friends & Brgrs | `https://www.friendsandbrgrs.fi/ruokalista/ravintoarvot/` | Explicit `per_serving` values (31 rows). Friends: 723.9 kcal. Published asterisks are retained as a source-note warning; missing fibre remains unknown. No weight is fabricated from rounded calorie ratios. |

Nutrition snapshots were retrieved on 2 December 2026. Fixtures in `tests/fixtures/restaurants` retain relevant source markup/data; missing fibre is blank, not a claimed zero. Calculations and existing saved foods remain unchanged. Live catalogs are cached for the current app session; failed loads are evicted so retry remains possible. Item values are copied before editing, preserving cached originals.

`restaurant-names.json` is a local **routing-only** index of 900 menu/size/reference entries, generated by `scripts/build-restaurant-names.cjs` from those source snapshots plus existing McDonald's, Burger King and Subway sources. Normalized names and confirmed prefix matches can select the right official chain without its name: `El Maco`, `Elmaco`, and `El Maco nutrition` map to the canonical `el maco` product. Actual nutrition is always read through the relevant official adapter. Ambiguous chain names require a choice. Generic descriptions such as burger, cheeseburger and pizza are excluded from inference. This index does not claim that generic burger photos are identifiable, does not contain nutrition, and cannot route brand-new menu names until refreshed; entering the chain name still reads its live menu.

Taco maintenance: download the newly linked official PDF, run `pdftotext -layout`, update the edition/source URL in `scripts/build-taco-reference.py`, regenerate `www/taco-reference.json`, inspect all column mappings and run tests. Reference source text is retained in `tests/fixtures/taco-reference-source.txt`. Never silently reuse an old document under a new URL. Refresh the routing index from new menu snapshots as part of the same maintenance.

Tests cover chain/URL routing, unsafe and wrong-product links, explicit portion bases, unknown fibre, missing required values, size-specific recipe arithmetic, missing ingredient dosings, default-protein reference confirmation and document changes, name-only canonical matching, generic exclusions, explicit counts, and cache preservation. Browser checks cover all six new adapters, per-item imports, pizza size confirmation, El Maco name-only requests with zero paid API calls, and regressions for packaged-food/photo lookup.


## Shared search ordering and shortened names

`search-order.js` now sorts **all shared product, portion and restaurant selectors**, including filtered results, before pagination. It uses validated structured sizes: packaged-product display sizes/portions, restaurant item weights, Subway reference grams and routing-index weights. Grams sort ascending, followed by millilitres ascending, then unknown/invalid sizes. Mass and volume are not equated. There is no inference of weight from calories, names, price or generic piece counts. Known weights are appended to menu labels when not already shown. Sources that do not publish a weight remain unweighted and appear last; the app does not fetch every menu product just to invent a complete size order. Serving and packet distinctions remain visible.

Name-only lookup first tries exact normalized names, then meaningful prefixes at the beginning of product names/aliases. `tripla` and `triplajuusto` offer McDonald's Triplajuustohampurilainen for confirmation instead of jumping to unrelated Open Food Facts records. Prefix matches always require choosing a restaurant product; generic terms remain excluded. An exact short name at one chain cannot suppress longer matching names at other chains. Choosing Search packaged foods retains access to the label database, and cancelling adds nothing. The chosen canonical full menu name is then validated through the existing live official source. Source nutrition and stored user data are unchanged.

Tests include the Taco Bell screenshot order (80,108,179,243,340,347g), decimal sizes across different variants, mixed size metadata, unknown/invalid weights, unit separation, tie relevance, source-array preservation, shortened names, cross-chain ambiguity, and packaged-food separation. Browser checks verify tripla/triplajuusto confirmation and official 607 kcal import, no packaged-food search until explicitly chosen, filtering/cancellation, global weight order, all nine restaurant flows and photo-label regressions without paid AI calls.


## Automatic estimate after an empty lookup

The shared selector returns its existing estimate action immediately when the initial choices array is empty. This removes the empty Choose product popup and its redundant button press. Typed queries continue through the existing provider/key selection, AI request, response validation and unverified-estimate labelling. Empty custom/reference-choice lists use the same path. A missing provider key still opens the existing key setup. This does not start AI while filtering a nonempty result list to zero rows, and cancellation is checked before any selector dismissal or fallback. No automatic AI request was added for network/source errors.

Photo lookup continues to reuse its first estimate when no label is found, without a second AI request. Nonempty product and portion choices remain interactive. Tests and mocked browser flows verify one selected-provider request for an empty successful lookup, no popup, unchanged confirmed label imports, no fallback on an empty filter, late cancellation, direct fallback from empty custom-restaurant reference choices, and existing photo behaviour.
