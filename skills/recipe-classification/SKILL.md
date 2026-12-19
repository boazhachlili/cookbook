---
name: recipe-classification
description: Shared classification and validation for any new or updated Buziel cookbook recipe, whether from video, conversation, or manual entry.
---

# Recipe Classification — shared quality gate

1. Read `guidelines/taxonomy.json`, `guidelines/rules.json`, and the recipe's complete ingredient list and preparation steps.
2. Infer canonical `technique_ids` from the *actions* described, not from a keyword or cheese name. A cheese garnish does not imply `cheese_emulsion`. Keep existing free-text `techniques` for backward compatibility.
3. Validate every ID against taxonomy; remove unsupported IDs only with user confirmation when editing an existing recipe. If evidence is missing or ambiguous, ask for clarification or flag pending review; do not silently guess.
4. Resolve **all** matching guidelines using `guidelines/rules.json`. Apply applicable guidelines to proposed recipe instructions without overwriting source observations or silently changing existing recipes.
5. **Before saving**, cross-check the full steps against technique classification. If grated cheese is emulsified into sauce but `cheese_emulsion` is missing, block saving and correct classification; likewise do not assign it to a garnish-only recipe. Confirm `pan_finish` only when the pasta actually finishes cooking in the pan.
6. Present inferred technique IDs and matched guidelines in the draft for user review. Obtain approval for the recipe change before writing. Do not treat this skill as an executable automatic validator; it is a mandatory assistant workflow.
7. On retrieval or live cooking, classify legacy recipes in memory for guideline resolution, without silently persisting changes. On updates, reclassify and validate again.

Examples: linguine with Parmesan only sprinkled at plating => no `cheese_emulsion`; linguine with grated cheese paste and pasta water incorporated into the sauce => `cheese_emulsion`; linguine moved undercooked into a sauce pan to finish => `pan_finish`.
