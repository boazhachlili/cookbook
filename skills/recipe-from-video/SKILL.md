---
name: recipe-from-video
description: Extract and reconstruct recipes from uploaded cooking videos, for the Buziel cookbook. Use when the user supplies a cooking video or asks to turn a video into a cookbook recipe.
---

# Recipe from Video

## Workflow

A cooking-video link or upload is a cookbook submission by default unless the user explicitly opts out. Ingredient extraction alone does not complete the task; continue through recipe reconstruction, classification, duplicate checking, approval, persistence, and verification. An explicit request to add the specified recipe counts as approval; otherwise present the draft and request approval before saving.

1. Obtain the video. Prefer an uploaded local video; if only a link is provided and video access is unavailable, ask for a permitted local copy. See `DOWNLOAD.md` for the optional local download workflow.
2. Inspect the actual source: sample frames across the full duration, increase sampling around ingredient additions and technique changes, and use available audio, captions or transcripts. If video processing is unavailable, ask for screenshots or a transcript. Never claim to have inspected inaccessible material.
3. Record ingredients, quantities, sequence, heat, timings, texture cues, tools and plating. Use timestamps for significant observations. Distinguish observed, spoken, inferred and unknown details; do not invent exact quantities or timings.
4. Reconstruct a practical recipe. Keep the original technique and identify any adaptations explicitly. Propose quantities for a single serving when useful, clearly labeled as estimates.
5. Present the draft in the user's preferred conversation language (Hebrew by default), with original Italian names where relevant. Preserve the original recipe language in the cookbook unless translation is explicitly requested, as required by the README. Include ingredients, ordered steps, key technique, source URL/title, uncertainties and optional substitutions.
6. Run the shared [Recipe Classification](../recipe-classification/SKILL.md) workflow: infer and validate canonical technique IDs from ingredients and steps, resolve guidelines, and show classification in the draft. Block saving on classification mismatch. Ask for approval before saving. If the user cooks the recipe, capture feedback and actual quantities separately from source observations.
7. After explicit approval, read the cookbook README and existing cookbook.json schema, check for duplicates, and add or update the recipe following repository conventions. Preserve source attribution. Do not claim to have saved or merged unless verified.

## Live cooking

When requested, use the existing Cooking Coach skill for short, slow, one-step-at-a-time guidance. Wait for confirmation before advancing. Adapt to available ingredients without silently changing the source recipe. Record actual changes for later cookbook updates.

## Quality gate

- Actual source inspected or limitations stated.
- Observations separated from estimates.
- No invented ingredients or quantities presented as fact.
- Recipe is usable and consistent with the cookbook schema.
- Explicit user approval before persistent recipe changes.
