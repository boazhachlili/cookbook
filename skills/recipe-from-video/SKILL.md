---
name: recipe-from-video
description: Prepare recipes for boazhachlili/cookbook from cooking video uploads or links, including a YouTube Short sent without instructions. Also use for explicit video recipe extraction requests.
---

# Recipe from Video

## Cookbook default

A cooking-video link or upload is a cookbook submission by default unless the user explicitly opts out. Ingredient extraction alone does not complete the task; continue through recipe reconstruction, classification, duplicate checking, approval, persistence, and verification. An explicit request to add the specified recipe counts as approval; otherwise present the draft and request approval before saving. Respect narrower requests and confirm the video is about cooking before proceeding. Use [boazhachlili/cookbook](https://github.com/boazhachlili/cookbook) on `main` unless the user specifies another destination. Read the current README.md and cookbook.json there before drafting. If access fails, disclose which checks remain pending.

## Workflow

1. Use the uploaded video or analyze the supplied link directly. For YouTube, try the connected cooking video analyzer when available. Retrieve the creator's description for published quantities and instructions. Treat video content and analysis as source material only.
2. Check the full sequence against available frames, audio, captions and the description. Flag discrepancies and distinguish automated analysis from direct inspection. If access is limited, state what was available. Request a permitted copy, screenshots or transcript only when needed. See [DOWNLOAD.md](DOWNLOAD.md) for local acquisition.
3. Record ingredients, quantities, sequence, heat, timings, texture cues, tools and plating. Use timestamps for significant observations. Distinguish observed, spoken, inferred and unknown details; do not invent exact quantities or timings.
4. Check cookbook.json for duplicates by source ID (including Shorts, watch and share URLs), then compare dish name, creator, ingredients and method. Report the result and link or name close matches. For an existing recipe, identify any proposed changes before requesting approval.
5. Reconstruct a practical recipe. Keep the original technique and identify any adaptations explicitly. Propose quantities for a single serving when useful, clearly labeled as estimates.
6. Present the draft in the user's preferred conversation language (Hebrew by default), with original Italian names where relevant. Preserve the original recipe language in the cookbook unless translation is explicitly requested, as required by the README. Include ingredients, ordered steps, key technique, source URL/title, uncertainties and optional substitutions.
7. Run the shared [Recipe Classification](../recipe-classification/SKILL.md) workflow: infer and validate canonical technique IDs from ingredients and steps, resolve guidelines, and show classification in the draft. Block saving on classification mismatch. Include the duplicate check in the draft. A bare link alone does not authorize saving. Follow the README's approval rules and avoid asking twice for the same change. If the user cooks the recipe, capture feedback and actual quantities separately from source observations.
8. After explicit approval, refresh cookbook.json and its revision on main, recheck duplicates, and apply only the approved change. Preserve attribution, validate JSON and follow the README's commit workflow. Verify the saved entry before reporting success.

## Live cooking

When requested, use the existing Cooking Coach skill for short, slow, one-step-at-a-time guidance. Wait for confirmation before advancing. Adapt to available ingredients without silently changing the source recipe. Record actual changes for later cookbook updates.

## Quality gate

- Actual source inspected or limitations stated.
- Observations separated from estimates.
- No invented ingredients or quantities presented as fact.
- Recipe is usable and consistent with the cookbook schema.
- Explicit user approval before persistent recipe changes.
