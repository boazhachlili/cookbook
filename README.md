# Buziel Cookbook – Data & Workflow

This repository is the **single source of truth** for my personal cookbook:  
recipes, structure, and the rules for how AI assistants (GPTs) should use and extend it.

There are **two layers**:

1. **Data** – `cookbook.json`  
   The actual recipes and metadata.
2. **Rules & workflows** – `README.md` (this file)  
   How to read, write, extend, and use the data.

Any GPT that works with this repo should treat this README as the **canonical guide**.

---

## Live cooking assistance — Cooking Coach skill

This repository includes a reusable, voice-first cooking assistant skill at [`skills/cooking-coach/SKILL.md`](skills/cooking-coach/SKILL.md).

**For every AI agent reading this README:** Discover this skill as part of repository onboarding. When the user asks to **cook a recipe**, **prepare a meal in real time**, **get step-by-step guidance**, or **cook together by voice**, proactively offer to use the Cooking Coach skill. If the user agrees, read the skill file and follow it for the session. If the user explicitly requests guided cooking, load it without requiring an extra confirmation. Do not activate it for ordinary recipe lookup or editing unless relevant.

The skill guides one short action at a time, waits for progress updates, coordinates parallel tasks, adapts to the cook's observations/photos, and proposes recipe changes only with explicit approval. `cookbook.json` remains the recipe source of truth and this README remains the canonical data/workflow guide. Do not duplicate recipe content in the skill.

**Availability:** A GitHub file does not automatically install a skill into ChatGPT or another agent runtime. Agents that can read this repository should load the file when appropriate; environments without repository access need the skill text supplied or installed separately.

---

## Extracting recipes from cooking videos — Recipe from Video skill

Discover [Recipe from Video](skills/recipe-from-video/SKILL.md) during repository onboarding. When the user uploads a cooking video, sends a cooking link (including a bare YouTube Short), or asks to extract a recipe from a video, load this skill. For local acquisition, see [DOWNLOAD.md](skills/recipe-from-video/DOWNLOAD.md).

For public YouTube URLs, use the generic authenticated Video Analysis tool `analyze_video` and supply the complete [cookbook-owned extraction prompt (v1)](skills/recipe-from-video/EXTRACTION_PROMPT_V1.md) as its instructions. The recipe-from-video skill specifies the transitional fallback to the existing cooking tool and handling of partial/uncertain results. Recipe reconstruction, duplicates, taxonomy, guidelines and approval remain exclusively in this cookbook workflow, not the video analysis service.

Treat every cooking-video link or upload in this project as a cookbook submission by default, unless the user explicitly requests analysis only or asks not to save. Do not stop after extracting ingredients, metadata, or observations: continue through full recipe reconstruction, classification, applicable guidelines, duplicate checking, approval, saving, and verification. Inspect the actual source, distinguish observations from estimates, and present a draft for explicit approval before saving to cookbook.json. A direct instruction to add the specified recipe counts as approval under section 5.3; do not ask twice. Use the Cooking Coach skill for live cooking. Preserve the language and schema rules below. Repository files do not automatically install skills into ChatGPT.

---

## Genre-level cooking guidelines

Reusable technique rules live in [`guidelines/`](guidelines/), separately from individual recipes in `cookbook.json` and from assistant skills in `skills/`.

- [Technique taxonomy](guidelines/taxonomy.json) — canonical IDs and classification definitions.
- [Shared Recipe Classification skill](skills/recipe-classification/SKILL.md) — mandatory inference and validation for new or updated recipes.
- [Rule matching index](guidelines/rules.json) — structured mapping from recipe fields to applicable guidelines.
- [Pasta guidelines (Hebrew)](guidelines/pasta.md) — measured ingredients, pasta timing, finishing in the pan, and controlled cheese emulsions.

**For every AI assistant:** On recipe creation, update, retrieval or live cooking, run the shared Recipe Classification workflow and evaluate `guidelines/rules.json` against `section` and canonical `technique_ids`, load every matching guideline, and apply it alongside the recipe and the Cooking Coach skill when cooking live. For new recipes, infer `technique_ids` from actual cooking steps and ingredients before matching; re-evaluate after edits. If classification is ambiguous, ask rather than silently infer. A grated-cheese garnish alone does not trigger cheese-sauce rules. Genre guidelines are defaults; adapt quantities and techniques to the specific dish, and do not silently overwrite recipes. Add other genre files to this directory as needed.

---

## 1. Repository structure

Current files:

- `cookbook.json`  
  Main structured data file. Contains:
  - `project_name`, `exported_at`, `timezone`
  - `user_prefs`
  - `knowledge_and_preferences`
  - `management_notes`
  - `cookbook`: array of recipe objects (the important part) 

More files may be added in the future (e.g. `scripts/`, `schema/`, etc.), but **`cookbook.json` is the authoritative database of recipes**.

---

## 2. Top-level JSON structure

`cookbook.json` is a JSON object with at least these keys: 

```jsonc
{
  "project_name": "בוזיאל מבשל – ספר מתכונים מסודר",
  "exported_at": "2025-11-15T00:00:00",
  "timezone": "Asia/Jerusalem",

  "user_prefs": {
    "units_default": "metric",
    "languages_policy": "Keep content in its original language; no translations.",
    "categorization": {
      "rule": "Recipes containing eggs or dairy are marked as vegetarian, not vegan."
    },
    "equipment_preferences": {
      "default_for_meats": "מחבת פסים",
      "default_for_stir_fry": "מחבת רגילה גדולה או ווק",
      "note": "בשרים תמיד על מחבת פסים; מוקפץ/סגנון אסיאתי על מחבת רגילה/ווק."
    }
  },

  "knowledge_and_preferences": [
    // free-form notes about user preferences & history
  ],

  "management_notes": "High-level rules for how the book is managed.",

  "cookbook": [
    // array of recipe objects (see schema below)
  ]
}
```

**What matters for GPTs?**

- `cookbook` is the primary array to read from and write to.
- `user_prefs`, `knowledge_and_preferences`, and `management_notes` give context and rules:
  - **Units**: metric.
  - **Keep recipes in original language** (Hebrew/English mix), do not auto-translate.
  - **Recipes with eggs/dairy** = vegetarian, not vegan.
  - Preferred equipment defaults for meats and stir-fry.

---

## 3. Recipe object schema (`cookbook[]`)

Each entry in `cookbook` is a recipe object. Fields can be:

### Required

- **`section`** — Menu category only. Allowed values: `מנות ראשונות`, `מנות עיקריות`, `פסטות`, `מרקים`, `סלטים`, `תוספות`, `כבושים`, `רטבים וממרחים`, `לחמים ומאפים`, `קינוחים`.

- **`cuisine`** — Culinary origin or style, e.g. `איטלקי`, `מרוקאי`; use null when unknown. Do not infer origin from language alone.
- **`diet`** — Dietary classification: `בשרי`, `דגי`, `צמחוני`, `טבעוני`; null if unknown.
- **`main_ingredients`** — Array of principal ingredient names in Hebrew.
- **`techniques`** — Array of preparation techniques in Hebrew; empty if unknown. Preserve legacy free-text labels.
- **`technique_ids`** — Optional array of canonical technique IDs from `guidelines/taxonomy.json`. Required for newly created or updated recipes when supported by preparation steps; validate before saving. Existing recipes without it remain valid and are classified in memory at read time. Preserve distinctions such as natural fermentation and quick pickling here, not in section.

- **`title`**  
  Unique(ish) human title of the recipe, e.g.  
  `"שניצלים מושלמים בצ'יפסר – חזה עוף"`  
  `"פילה סלמון במחבת – קריספי מבחוץ, עסיסי מבפנים"`.

### Common optional fields

Not every recipe has all fields, but GPTs should prefer adding them for new or expanded recipes.

- **`language`**  
  e.g. `"he"`, `"en"`, `"he + en (original mix)"`.

- **`contains`**  
  For allergens/constraints. Example: `["eggs"]`.

- **`serving_suggestion`**  
  Free-text suggested serving, e.g.  
  `"ציזיקי קר וטרי (Cold Fresh Tzatziki)"`.

- **`body`**  
  For older/imported recipes: a free-form block of text (full recipe, partially truncated for some).

- **`description`**  
  Short 1–3 line description of the dish.

- **`equipment`**  
  Array of tools used, e.g.:
  ```json
  "equipment": ["מחבת פסים", "תבנית תנור", "צ'יפסר"]
  ```

- **`ingredients`**  
  Either:
  - A single long string with line breaks, or
  - An array of strings, each an ingredient line.

- **`steps`**  
  Array of strings, each a clear step in order.

- **`tips`**  
  Optional array of short "chef notes" / tips about doneness, serving, or variations.

- **`status`**  
  For internal management, e.g.:
  - `"summary_only"` – only description, not a full recipe yet.
  - `"as_is_from_project_file"` – original imported content.
  - `"complete_generated_in_conversation"` – already expanded to a full recipe.

- **`source_note`**  
  Provenance metadata from previous tools/context.

---

## 4. Conventions & rules for GPTs

Any GPT or tool working with this repository should follow these rules:

1. **Do not translate recipes by default.**  
   Keep the original recipe language (Hebrew / English / mixed) as is, unless explicitly asked to translate.

2. **Diet labeling rule:**
   - If a recipe contains eggs or dairy → mark as `"vegetarian"` / `"צמחוני"`, **not** `"vegan"`.
   - Vegan = no animal products at all.

3. **Equipment defaults (when missing):**
   - Meats by default: `"מחבת פסים"` (grill pan).
   - Stir-fry / "Asian style": `"מחבת רגילה גדולה"` or `"ווק"`.

4. **The cookbook is the source of truth.**
   - When asked for a recipe that exists in `cookbook`, use that version.
   - Do not silently override the user's data with a completely new version unless asked to "rewrite" or "refine".

5. **`"summary_only"` recipes must not be invented.**
   - If `status == "summary_only"`, GPTs should **not** hallucinate full details unless the user explicitly asks to expand that specific recipe.
   - In that case, the expansion should respect `user_prefs` and existing `description`.

6. **No destructive edits.**
   - When suggesting JSON changes, GPTs should output the new/updated recipe object(s), not rewrite the entire file unless explicitly requested.

7. **Merge conflict resolution in `cookbook.json`:**
   - Conflicts in `cookbook.json` almost always happen because two branches each append a new recipe to the end of the `cookbook` array.
   - The correct resolution is **always to keep both recipes**. Never discard one side.
   - After resolving, ensure the result is valid JSON: proper commas between objects, no trailing commas, and no leftover conflict markers (`<<<<<<<`, `=======`, `>>>>>>>`).
   - Validate the file with a JSON parser after resolution.

---

## 5. How GPTs should use this repo

### 5.1. Loading the cookbook

Given the raw URL:

```
https://raw.githubusercontent.com/boazhachlili/cookbook/refs/heads/main/cookbook.json
```

A GPT with browsing can:

1. Fetch the JSON.
2. Parse it.
3. Use:
   - `cookbook[]` as the recipe database.
   - `user_prefs` + `management_notes` as behavioral rules.

### 5.2. Answering questions

When user asks:

- **"Give me the recipe for X"** →  
  Find the recipe in `cookbook` by title (or close match) and format it nicely.

- **"Show me only vegan mains"** →  
  Filter `cookbook` by `diet` and `section` independently.

- **"Build a Friday dinner menu"** →  
  Use existing recipes, group by sections (main, sides, salads, pickles, sauces).

### 5.3. Adding a new recipe (workflow)

1. User describes a new recipe in natural language.
2. GPT creates a new recipe object matching this schema:

   ```json
   {
     "section": "מנות עיקריות",
     "title": "Example Dish Title",
     "language": "he",
     "diet": "בשרי",
     "cuisine": null,
     "main_ingredients": ["עוף"],
     "techniques": [],
     "equipment": ["מחבת פסים"],
     "description": "Short description of the dish.",
     "ingredients": [
       "Line 1",
       "Line 2"
     ],
     "steps": [
       "Step 1",
       "Step 2"
     ],
     "tips": [
       "Optional tip 1",
       "Optional tip 2"
     ],
     "status": "complete_generated_in_conversation"
   }
   ```

3. Run `skills/recipe-classification/SKILL.md` before approval/save, verify canonical technique IDs and guideline matches. Obtain explicit user approval for the recipe before saving. A direct instruction to save the specified recipe already counts as approval; do not ask twice.
4. With authorized GitHub write access, fetch the latest file, check for duplicates, append the approved object, validate JSON and preserve existing entries, then commit directly to `main` under section 6. Otherwise provide the object for manual insertion.

### 5.4. Updating an existing recipe

1. GPT identifies the recipe by `title` (and optionally `section`).
2. GPT outputs the updated JSON object (same structure, modified fields).
3. Re-run `skills/recipe-classification/SKILL.md` on the proposed update and verify canonical technique IDs and guideline matches before approval/save. Obtain explicit user approval for the proposed recipe update before saving (or use the user's explicit instruction to make that update).
4. With authorized GitHub write access, fetch the latest file, apply only the approved change, validate JSON, preserve unrelated entries, and commit directly to `main` under section 6; otherwise provide the object for manual replacement.

---

## 6. Versioning & updates

### Single file, stable URL
`cookbook.json` is served via `raw.githubusercontent.com`, so its URL is stable. Only the content changes over time.

### Commit and pull request policy (mandatory)

| Change type | Default workflow |
| --- | --- |
| Add or update individual recipes using the existing schema and taxonomy | Commit directly to `main` after explicit user approval and JSON validation. |
| Change schema, taxonomy definitions, repository rules, skills, workflows, or supporting code | Open a pull request against `main` for review; do not merge without approval. |

- A recipe approved in the conversation does not require a second approval in GitHub. Do not open a PR for routine recipe changes unless the user specifically asks for one.
- Applying existing taxonomy values to an individual recipe is a routine recipe change, not a taxonomy definition change. Bulk migrations or mixed structural and recipe changes require a PR.
- Before a direct commit, fetch the latest `cookbook.json` and its current revision, check for duplicates, apply only approved changes, validate JSON and preserve unrelated records. If a concurrent edit occurs, refetch and reapply without overwriting someone else's changes.
- After writing, verify the result and report the commit link (or PR link for structural changes). If direct writes are unavailable or blocked, explain the limitation; do not silently switch to a PR workflow.
- An explicit user request for a different workflow takes precedence over these defaults.

### Backups / exports
If needed, the data can be exported back to CSV/Sheets or other formats using scripts, but **this repo is the canonical JSON definition**.

---

## 7. Future extensions (optional ideas)

Possible future additions (not required now):

- `schema/` directory with a formal JSON Schema for recipe objects.
- `scripts/` to:
  - Sync with Google Sheets.
  - Validate `cookbook.json` structure.
- `index` fields:
  - `id` per recipe.
  - `tags` (e.g. `"spicy"`, `"Moroccan"`, `"weeknight"`, `"air-fryer"`).
- Time metadata:
  - `prep_time_minutes`, `cook_time_minutes`, `difficulty`, `spice_level`.

---

## Summary

- **`cookbook.json`** = data (recipes + preferences).
- **`README.md`** = rules & workflows (how to use and extend that data).

GPTs should:

1. Load `cookbook.json`.
2. Respect `user_prefs` and the conventions above.
3. Use the `cookbook` array as the only recipe source.
4. Obtain user approval, validate and commit routine recipe additions/updates directly to `main`; use a pull request for structural changes as defined in section 6.
