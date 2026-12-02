# Drink nutrition units

Identified drinks use Per100ml / Per serving. Solid foods keep Per100g / Per item. A drink is identified by explicit volume metadata from AI, an alcohol recipe, or a database portion in ml; product names alone do not trigger a unit change. Soups and sauces stay food entries.

A serving has a volume in ml. Per100ml nutrition = serving nutrition ×100 / serving volume. Consumed ml = serving count × serving volume. Switching modes retains the consumed portion. Editing the serving volume rescales serving nutrition while preserving concentration. Optional physical gram weight remains separate under Details and does not change volume-based calories. Alcohol still uses the existing ABV/ethanol and other-nutrient calculation, with no second addition of alcohol calories.

The scan model retains its base nutrition field names for compatibility: when liquid=true, the base slot means per100ml. Saved base-mode drink entries explicitly use servingUnit=ml; their legacy-named grams field holds the consumed ml and calPer100/etc contain nutrition per100ml. Per-serving entries retain servingUnit=item plus liquid=true and itemVolumeMl. Mixed foods and drinks save as one combined portion, never a sum of grams and ml. JSON backup preserves the metadata; CSV exports the actual unit.

Previously saved data is not rewritten. Existing drink entries with known volume show the drink controls when edited. A legacy mass-based alcohol entry with both serving mass and volume is converted in the edit draft only. Entries without identifiable volume metadata keep their original units. Nutrition and visual volumes from AI remain estimates; unknown liquid weights are not assumed equal to volume.

Checks cover strong spirits, UK pints, volume changes, mass/volume separation, liquid database labels, explicit AI liquid metadata, mixed-unit totals, saving/reopening, and unchanged solid-food controls. No live paid AI request or physical-device test was made.
