"""Build site/problems.json by scanning bucketed LeetCode Markdown files."""

from __future__ import annotations

import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TAG_LABELS_PATH = Path(__file__).resolve().parent / "tag_labels.json"
BUCKETS = ("0", "1000", "2000", "3000", "4000")
FILENAME_RE = re.compile(r"^(\d+)\.\s*(.+)\.md$")
DIFF_RE = re.compile(r"^#\s*(easy|mediu+m|hard)\b", re.IGNORECASE)
TAGS_RE = re.compile(r"^\*\*Tags:\*\*\s*(.+)$", re.IGNORECASE)
FRONTMATTER_RE = re.compile(r"^---\r?\n(.*?)\r?\n---(?:\r?\n|$)", re.DOTALL)
FENCE_RE = re.compile(r"```([a-zA-Z0-9_+#-]*)[ \t]*\r?\n(.*?)```", re.DOTALL)
NON_SOLUTION_LANGS = {"mermaid", "text"}


def load_tag_labels() -> dict[str, str]:
    """Load slug -> display label mappings if tag_labels.json exists."""
    if not TAG_LABELS_PATH.is_file():
        return {}
    data = json.loads(TAG_LABELS_PATH.read_text(encoding="utf-8"))
    return {str(k): str(v) for k, v in data.items()} if isinstance(data, dict) else {}


def display_tag(token: str, tag_labels: dict[str, str]) -> str:
    """Convert an Obsidian slug (or display string) into its human-readable label."""
    if token in tag_labels:
        return tag_labels[token]
    if re.fullmatch(r"[a-z0-9-]+", token):
        return " ".join(part.capitalize() for part in token.split("-") if part)
    return token


def split_frontmatter(text: str) -> tuple[str | None, str]:
    """Split optional leading YAML frontmatter block from the Markdown body."""
    match = FRONTMATTER_RE.match(text)
    if not match:
        return None, text
    return match.group(1), text[match.end() :]


def extract_difficulty(text: str) -> str:
    """Return normalized difficulty from the first five non-empty lines after frontmatter."""
    _, body = split_frontmatter(text)
    checked = 0
    for line in body.splitlines():
        stripped = line.strip()
        if not stripped:
            continue
        match = DIFF_RE.match(stripped)
        if match:
            token = match.group(1).lower()
            if token == "easy":
                return "Easy"
            if token.startswith("mediu"):
                return "Medium"
            if token == "hard":
                return "Hard"
        checked += 1
        if checked >= 5:
            break
    return "Unknown"


def _dedupe(items: list[str]) -> list[str]:
    seen: set[str] = set()
    result: list[str] = []
    for item in items:
        if item and item not in seen:
            seen.add(item)
            result.append(item)
    return result


def extract_tags(text: str, tag_labels: dict[str, str] | None = None) -> list[str]:
    """Return deduplicated display topic tags from frontmatter `tags:` or legacy **Tags:**."""
    labels = tag_labels if tag_labels is not None else load_tag_labels()
    fm_body, body = split_frontmatter(text)

    if fm_body is not None:
        raw_tags: list[str] = []
        in_tags = False
        for line in fm_body.splitlines():
            stripped = line.strip()
            inline_match = re.match(r"^tags\s*:\s*(.*)$", stripped, re.IGNORECASE)
            if inline_match:
                rest = inline_match.group(1).strip()
                if rest.startswith("[") and rest.endswith("]"):
                    raw_tags.extend(
                        p.strip().strip("\"'") for p in rest[1:-1].split(",") if p.strip()
                    )
                    break
                in_tags = True
                continue
            if in_tags:
                if stripped.startswith("- "):
                    raw_tags.append(stripped[2:].strip().strip("\"'"))
                elif stripped and not stripped.startswith("#"):
                    break
        if raw_tags:
            return _dedupe([display_tag(t, labels) for t in raw_tags])

    checked = 0
    for line in body.splitlines():
        stripped = line.strip()
        if not stripped:
            continue
        match = TAGS_RE.match(stripped)
        if match:
            raw_body = match.group(1)
            tokens = re.findall(r"`([^`]+)`", raw_body)
            if not tokens:
                tokens = [part.strip() for part in raw_body.split(",") if part.strip()]
            return _dedupe([display_tag(tok, labels) for tok in tokens])
        checked += 1
        if checked >= 8:
            break
    return []


def has_solution_code(text: str) -> bool:
    """Return True if the file contains at least one non-empty solution code fence."""
    for lang, body in FENCE_RE.findall(text):
        if lang.strip().lower() in NON_SOLUTION_LANGS:
            continue
        if body.strip():
            return True
    return False


def build_index() -> dict:
    """Scan all bucket directories and return the full problems manifest."""
    demos_dir = ROOT / "demos"
    tag_labels = load_tag_labels()
    problems: list[dict] = []
    by_bucket: Counter[str] = Counter()
    by_diff: Counter[str] = Counter()
    by_tag: Counter[str] = Counter()
    solved_count = 0
    tagged_count = 0
    demo_count = 0

    for bucket in BUCKETS:
        bucket_dir = ROOT / bucket
        if not bucket_dir.is_dir():
            continue
        for md_path in bucket_dir.iterdir():
            if not md_path.is_file() or md_path.suffix.lower() != ".md":
                continue
            match = FILENAME_RE.match(md_path.name)
            if not match:
                raise ValueError(f"Unexpected markdown filename: {md_path}")

            prob_id = int(match.group(1))
            title = match.group(2).strip()
            text = md_path.read_text(encoding="utf-8", errors="replace")
            diff = extract_difficulty(text)
            tags = extract_tags(text, tag_labels)
            solved = has_solution_code(text)
            has_demo = (demos_dir / f"{prob_id}.js").is_file()

            problems.append(
                {
                    "id": prob_id,
                    "title": title,
                    "diff": diff,
                    "tags": tags,
                    "bucket": bucket,
                    "path": f"{bucket}/{md_path.name}",
                    "solved": solved,
                    "demo": has_demo,
                }
            )
            by_bucket[bucket] += 1
            by_diff[diff] += 1
            for tag in tags:
                by_tag[tag] += 1
            if tags:
                tagged_count += 1
            if solved:
                solved_count += 1
            if has_demo:
                demo_count += 1

    problems.sort(key=lambda item: item["id"])
    total = len(problems)

    return {
        "counts": {
            "total": total,
            "solved": solved_count,
            "unsolved": total - solved_count,
            "tagged": tagged_count,
            "demos": demo_count,
            "byBucket": {b: by_bucket.get(b, 0) for b in BUCKETS},
            "byDifficulty": dict(sorted(by_diff.items())),
            "byTag": dict(sorted(by_tag.items())),
        },
        "problems": problems,
    }


def main() -> None:
    """Generate site/problems.json and print a concise summary."""
    manifest = build_index()
    out_path = ROOT / "site" / "problems.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(
        json.dumps(manifest, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    counts = manifest["counts"]
    print(
        f"Wrote {out_path.relative_to(ROOT)}: "
        f"total={counts['total']}, solved={counts['solved']}, "
        f"unsolved={counts['unsolved']}, tagged={counts['tagged']}, "
        f"demos={counts['demos']}, uniqueTags={len(counts['byTag'])}"
    )
    print("byBucket:", counts["byBucket"])
    print("byDifficulty:", counts["byDifficulty"])


if __name__ == "__main__":
    main()
