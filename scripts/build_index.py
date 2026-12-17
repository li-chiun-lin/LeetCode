"""Build site/problems.json by scanning bucketed LeetCode Markdown files."""

from __future__ import annotations

import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BUCKETS = ("0", "1000", "2000", "3000", "4000")
FILENAME_RE = re.compile(r"^(\d+)\.\s*(.+)\.md$")
DIFF_RE = re.compile(r"^#\s*(easy|mediu+m|hard)\b", re.IGNORECASE)
FENCE_RE = re.compile(r"```([a-zA-Z0-9_+#-]*)[ \t]*\r?\n(.*?)```", re.DOTALL)
NON_SOLUTION_LANGS = {"mermaid", "text"}


def extract_difficulty(text: str) -> str:
    """Return normalized difficulty from the first five non-empty lines."""
    checked = 0
    for line in text.splitlines():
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
    problems: list[dict] = []
    by_bucket: Counter[str] = Counter()
    by_diff: Counter[str] = Counter()
    solved_count = 0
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
            solved = has_solution_code(text)
            has_demo = (demos_dir / f"{prob_id}.js").is_file()

            problems.append(
                {
                    "id": prob_id,
                    "title": title,
                    "diff": diff,
                    "bucket": bucket,
                    "path": f"{bucket}/{md_path.name}",
                    "solved": solved,
                    "demo": has_demo,
                }
            )
            by_bucket[bucket] += 1
            by_diff[diff] += 1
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
            "demos": demo_count,
            "byBucket": {b: by_bucket.get(b, 0) for b in BUCKETS},
            "byDifficulty": dict(sorted(by_diff.items())),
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
        f"unsolved={counts['unsolved']}, demos={counts['demos']}"
    )
    print("byBucket:", counts["byBucket"])
    print("byDifficulty:", counts["byDifficulty"])


if __name__ == "__main__":
    main()
