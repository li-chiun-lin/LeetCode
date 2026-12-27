# Project Agent Directives: `LeetCode`

## Repository Structure
- Markdown solution notes are organized into numeric bucket directories (`0/`, `1000/`, `2000/`, `3000/`, `4000/`).
- Solution filename format: `<number>. <Title>.md` (e.g., `4000/4000. Largest Integer With Given Digit Sum.md`).
- Static site assets live in `site/` and `index.html` (with `.nojekyll` for GitHub Pages).

## Automation Scripts
- Helper scripts live in `scripts/`:
  - `scripts/add_tags.py` (uses `scripts/tag_labels.json`)
  - `scripts/build_index.py`
- After adding or modifying solution Markdown files, check whether `scripts/add_tags.py` or `scripts/build_index.py` should be run to keep tags and indexes synchronized (check `--help` first if unsure of flags).

## Guardrails
- Leave `.obsidian/` and `.github/` untouched unless explicitly asked to modify them.
- Follow the existing `<number>. <Title>.md` convention and place each problem in the matching numeric bucket directory.
