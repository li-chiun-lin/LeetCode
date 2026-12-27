"""Fetch official LeetCode topic tags and store Obsidian-compatible frontmatter in solved Markdown files."""

from __future__ import annotations

import argparse
import json
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.request
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))

import build_index  # noqa: E402

TAG_LABELS_PATH = Path(__file__).resolve().parent / "tag_labels.json"
GRAPHQL_URL = "https://leetcode.com/graphql"
QUERY = """
query problemsetQuestionList($categorySlug: String, $limit: Int, $skip: Int, $filters: QuestionListFilterInput) {
  problemsetQuestionList: questionList(
    categorySlug: $categorySlug
    limit: $limit
    skip: $skip
    filters: $filters
  ) {
    total: totalNum
    questions: data {
      frontendQuestionId: questionFrontendId
      title
      topicTags {
        name
      }
    }
  }
}
"""
EXISTING_TAGS_RE = re.compile(r"^\*\*Tags:\*\*\s*(.+)$", re.IGNORECASE)
OBS_TAG_RE = re.compile(r"^(?=.*[a-z])[a-z0-9-]+$")


def slugify_tag(name: str) -> str:
    """Convert a display tag name into an Obsidian-valid hyphenated lowercase slug."""
    cleaned = name.replace("*", " star ")
    cleaned = cleaned.replace("'", "").replace("\u2019", "")
    normalized = unicodedata.normalize("NFKD", cleaned).encode("ascii", "ignore").decode("ascii")
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", normalized.lower()).strip("-")
    if not slug or not OBS_TAG_RE.match(slug):
        raise ValueError(f"Invalid Obsidian tag slug {slug!r} generated from {name!r}")
    return slug


def fetch_page(skip: int, limit: int = 500) -> dict:
    """Fetch a single page from LeetCode's public GraphQL questionList endpoint."""
    payload = json.dumps(
        {
            "query": QUERY,
            "variables": {"categorySlug": "", "skip": skip, "limit": limit, "filters": {}},
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        GRAPHQL_URL,
        data=payload,
        headers={
            "Content-Type": "application/json",
            "User-Agent": "Mozilla/5.0",
            "Referer": "https://leetcode.com/problemset/",
        },
    )
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except (urllib.error.URLError, TimeoutError) as exc:
            if attempt == 2:
                raise RuntimeError(f"Failed fetching skip={skip}: {exc}") from exc
            time.sleep(1.0 * (attempt + 1))
    return {}


def fetch_all_official_tags(limit: int = 500) -> dict[int, list[str]]:
    """Paginate LeetCode GraphQL and return frontendId -> [tag display names]."""
    id_to_tags: dict[int, list[str]] = {}
    skip = 0
    total = None

    while total is None or skip < total:
        data = fetch_page(skip=skip, limit=limit)
        ql = data.get("data", {}).get("problemsetQuestionList") or {}
        if total is None:
            total = int(ql.get("total") or 0)
            print(f"LeetCode GraphQL reported {total} total problems.")
        questions = ql.get("questions") or []
        if not questions:
            break

        for q in questions:
            fid_raw = str(q.get("frontendQuestionId") or "").strip()
            if not fid_raw.isdigit():
                continue
            fid = int(fid_raw)
            tags = [t["name"].strip() for t in (q.get("topicTags") or []) if t.get("name")]
            if tags:
                id_to_tags[fid] = tags

        skip += len(questions)
        if skip < total:
            time.sleep(0.2)

    return id_to_tags


def infer_fallback_tags(title: str, text: str) -> list[str]:
    """Infer reasonable topic tags offline when official metadata is missing."""
    tags: list[str] = []
    lower_text = text.lower()
    lower_title = title.lower()

    rules = [
        (r"```sql\b|\bselect\b[\s\S]{0,120}\bfrom\b", "Database"),
        (r"\bListNode\b", "Linked List"),
        (r"\bTreeNode\b", "Tree"),
        (r"\bpriority_queue\b", "Heap (Priority Queue)"),
        (r"\bunordered_map\b|\bstd::map\b|\bmap<", "Hash Table"),
        (r"\bunordered_set\b|\bstd::set\b|\bset<", "Hash Table"),
        (r"\bstack<", "Stack"),
        (r"\bqueue<|\bdeque<", "Queue"),
        (r"\bdp\b|\bmemo\b", "Dynamic Programming"),
        (r"\bsort\(", "Sorting"),
        (r"\bstring\b|\bchar\s*\*", "String"),
        (r"\bvector<", "Array"),
    ]
    for pattern, tag in rules:
        if re.search(pattern, text, re.IGNORECASE if tag == "Database" else 0):
            if tag not in tags:
                tags.append(tag)

    if ("binary search" in lower_text or "binary search" in lower_title) and "Binary Search" not in tags:
        tags.append("Binary Search")
    if ("sliding window" in lower_text) and "Sliding Window" not in tags:
        tags.append("Sliding Window")
    if ("two pointer" in lower_text) and "Two Pointers" not in tags:
        tags.append("Two Pointers")

    if not tags:
        tags.append("Algorithms")
    return tags


def extract_legacy_tags(text: str) -> list[str]:
    """Extract display tag names from a leading **Tags:** line, if present."""
    checked = 0
    for line in text.splitlines():
        stripped = line.strip()
        if not stripped:
            continue
        match = EXISTING_TAGS_RE.match(stripped)
        if match:
            raw_body = match.group(1)
            tokens = re.findall(r"`([^`]+)`", raw_body)
            if not tokens:
                tokens = [part.strip() for part in raw_body.split(",") if part.strip()]
            seen: set[str] = set()
            out: list[str] = []
            for tok in tokens:
                if tok not in seen:
                    seen.add(tok)
                    out.append(tok)
            return out
        checked += 1
        if checked >= 8:
            break
    return []


def extract_extra_frontmatter_lines(fm_body: str) -> list[str]:
    """Preserve any non-tags YAML lines from an existing frontmatter block."""
    extra: list[str] = []
    skipping_tags = False
    for line in fm_body.splitlines():
        stripped = line.strip()
        if re.match(r"^tags\s*:", stripped, re.IGNORECASE):
            skipping_tags = True
            continue
        if skipping_tags:
            if line.startswith((" ", "\t")) or stripped.startswith("- ") or stripped == "-":
                continue
            skipping_tags = False
        extra.append(line)
    return extra


def strip_legacy_tags_line(lines: list[str]) -> list[str]:
    """Remove a leading **Tags:** line (and adjacent redundant blank line) below the difficulty heading."""
    out = list(lines)
    diff_idx = -1
    checked = 0
    for idx, line in enumerate(out):
        if not line.strip():
            continue
        if build_index.DIFF_RE.match(line.strip()):
            diff_idx = idx
            break
        checked += 1
        if checked >= 5:
            break

    if diff_idx == -1:
        return out

    for idx in range(diff_idx + 1, min(len(out), diff_idx + 5)):
        if EXISTING_TAGS_RE.match(out[idx].strip()):
            del out[idx]
            if idx < len(out) and out[idx].strip() == "":
                del out[idx]
            break
        if out[idx].strip():
            break

    return out


def upsert_frontmatter_tags(raw_bytes: bytes, slugs: list[str]) -> tuple[bytes, bool]:
    """Write Properties frontmatter `tags:` list at the top of the file and remove legacy **Tags:**."""
    nl = "\r\n" if b"\r\n" in raw_bytes else "\n"
    text = raw_bytes.decode("utf-8", errors="replace")
    trailing_nl = nl if text.endswith(("\n", "\r")) else ""

    fm_body, body_text = build_index.split_frontmatter(text)
    extra_fm = extract_extra_frontmatter_lines(fm_body) if fm_body is not None else []

    body_lines = strip_legacy_tags_line(body_text.splitlines())
    while body_lines and not body_lines[0].strip():
        body_lines.pop(0)

    fm_lines = ["---", *extra_fm, "tags:"]
    for slug in slugs:
        fm_lines.append(f"  - {slug}")
    fm_lines.extend(["---", ""])

    new_text = nl.join(fm_lines + body_lines) + trailing_nl
    new_bytes = new_text.encode("utf-8")
    return new_bytes, (new_bytes != raw_bytes)


def main() -> None:
    """Tag all solved Markdown files using Obsidian-compatible Properties frontmatter."""
    parser = argparse.ArgumentParser(description="Add Obsidian-compatible frontmatter tags to solved notes.")
    parser.add_argument(
        "--from-existing",
        action="store_true",
        help="Reuse existing **Tags:** or frontmatter tags on disk without querying LeetCode GraphQL.",
    )
    args = parser.parse_args()

    existing_labels = build_index.load_tag_labels()
    id_to_tags: dict[int, list[str]] = {}
    if not args.from_existing:
        id_to_tags = fetch_all_official_tags()

    manifest = build_index.build_index()
    solved_problems = [p for p in manifest["problems"] if p["solved"]]

    tag_labels: dict[str, str] = dict(existing_labels)
    updated_count = 0
    unchanged_count = 0
    existing_count = 0
    official_count = 0
    fallback_count = 0
    slug_counter: Counter[str] = Counter()

    for prob in solved_problems:
        md_path = ROOT / prob["path"]
        raw_bytes = md_path.read_bytes()
        text = raw_bytes.decode("utf-8", errors="replace")

        display_tags: list[str] = []
        if args.from_existing:
            legacy = extract_legacy_tags(text)
            if legacy:
                display_tags = legacy
                existing_count += 1
            else:
                fm_body, _ = build_index.split_frontmatter(text)
                if fm_body is not None and prob["tags"]:
                    display_tags = prob["tags"]
                    existing_count += 1
                else:
                    display_tags = infer_fallback_tags(prob["title"], text)
                    fallback_count += 1
        else:
            official = id_to_tags.get(prob["id"])
            if official:
                display_tags = official
                official_count += 1
            else:
                display_tags = infer_fallback_tags(prob["title"], text)
                fallback_count += 1

        slugs: list[str] = []
        seen_slugs: set[str] = set()
        for label in display_tags:
            slug = slugify_tag(label)
            if slug in tag_labels and tag_labels[slug] != label:
                raise ValueError(
                    f"Slug collision for {slug!r}: {tag_labels[slug]!r} vs {label!r}"
                )
            tag_labels[slug] = label
            if slug not in seen_slugs:
                seen_slugs.add(slug)
                slugs.append(slug)
                slug_counter[slug] += 1

        new_bytes, changed = upsert_frontmatter_tags(raw_bytes, slugs)
        if changed:
            md_path.write_bytes(new_bytes)
            updated_count += 1
        else:
            unchanged_count += 1

    sorted_labels = dict(sorted(tag_labels.items()))
    TAG_LABELS_PATH.write_text(
        json.dumps(sorted_labels, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    print(
        f"Processed {len(solved_problems)} solved files: "
        f"updated={updated_count}, unchanged={unchanged_count}, "
        f"existing={existing_count}, official={official_count}, fallback={fallback_count}, "
        f"uniqueSlugs={len(slug_counter)}, labelMapSize={len(sorted_labels)}"
    )
    print("Top 10 slugs:", slug_counter.most_common(10))


if __name__ == "__main__":
    main()
