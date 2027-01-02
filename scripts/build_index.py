"""Build site manifests, static SEO problem pages, sitemap, and asset hashes."""

from __future__ import annotations

import hashlib
import html
import json
import os
import re
import shutil
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE_DIR = ROOT / "site"
DEMOS_DIR = ROOT / "demos"
ALGORITHMS_DIR = ROOT / "algorithms"
EXERCISES_DIR = SITE_DIR / "exercises"
ALGO_TAXONOMY_PATH = ALGORITHMS_DIR / "_taxonomy.json"
ALGO_MANIFEST_PATH = SITE_DIR / "algorithms.json"
STATIC_ALGO_DIR = SITE_DIR / "a"
GENERATED_ALGO_TRACKER_PATH = STATIC_ALGO_DIR / ".generated_slugs.json"
FAMILIES_JS_PATH = SITE_DIR / "families.js"
TAG_LABELS_PATH = Path(__file__).resolve().parent / "tag_labels.json"
MANIFEST_FULL_PATH = SITE_DIR / "problems.json"
MANIFEST_COMPACT_PATH = SITE_DIR / "manifest.min.json"
STATIC_PAGES_DIR = SITE_DIR / "p"
SITEMAP_PATH = SITE_DIR / "sitemap.xml"
INDEX_HTML_PATH = ROOT / "index.html"

GENERATED_ALGO_MARKER = "<!-- GENERATED_ALGO_PAGE -->"
VALID_ALGO_LEVELS = ("beginner", "intermediate", "advanced")
ALGO_TAXONOMY_FIELDS = (
    "title",
    "family",
    "level",
    "parents",
    "appliesTo",
    "learnFirst",
    "related",
    "aliases",
    "summary",
)
ALGO_LIST_FIELDS = ("parents", "appliesTo", "learnFirst", "related", "aliases")
ALGO_SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
DIFF_SORT_RANK = {"Easy": 0, "Medium": 1, "Hard": 2, "Unknown": 3}

REQUIRED_ALGO_HEADINGS = (
    "Everyday Observation & Mental Model",
    "Before You Start",
    "Worked Trace",
    "Counterexample: When It Breaks",
    "Standalone Reference Implementation",
    "Complexity Intuition",
    "Common Beginner Pitfalls",
)

UNIVERSAL_CONCEPT_ALLOWLIST = frozenset(
    {
        "algorithms",
        "array",
        "backtracking",
        "binary search",
        "binary search tree",
        "binary tree",
        "bit manipulation",
        "bitmask",
        "brainteaser",
        "breadth-first search",
        "combinatorics",
        "concurrency",
        "convex hull",
        "counting",
        "data stream",
        "depth-first search",
        "design",
        "dynamic programming",
        "enumeration",
        "game theory",
        "geometry",
        "greedy",
        "hash function",
        "hash table",
        "interactive",
        "iterator",
        "linear algebra",
        "linked list",
        "longest common subsequence",
        "longest increasing subsequence",
        "math",
        "matrix",
        "memoization",
        "merge sort",
        "minimax",
        "minimum spanning tree",
        "nim game",
        "number theory",
        "ordered set",
        "polygons",
        "prefix sum",
        "probability and statistics",
        "queue",
        "quickselect",
        "quicksort",
        "randomized",
        "recursion",
        "segment tree",
        "shortest path",
        "simulation",
        "sliding window",
        "sorting",
        "stack",
        "string",
        "topological sort",
        "tree",
        "triangulation",
        "trie",
        "two pointers",
        "union-find",
    }
)

SHORT_DISTINCTIVE_TITLE_WARNINGS = frozenset(
    {
        "3sum",
        "4sum",
        "coin change",
        "gas station",
        "jump game",
        "lfu cache",
        "lru cache",
        "min stack",
        "two sum",
        "word break",
    }
)

ALGO_HARD_ERROR_PATTERNS: tuple[tuple[str, re.Pattern[str]], ...] = (
    ("Unsafe HTML script/embed tag", re.compile(r"<\s*(?:script|iframe|object|embed)\b", re.IGNORECASE)),
    ("Unsafe inline event attribute", re.compile(r"<\s*[a-z][^>]*\bon[a-z]+\s*=", re.IGNORECASE)),
    ("Unsafe script URL scheme", re.compile(r"\b(?:javascript|vbscript)\s*:", re.IGNORECASE)),
    ("LeetCode brand mention", re.compile(r"\bleetcode\b", re.IGNORECASE)),
    ("LC problem reference", re.compile(r"\blc\s*#?\d+\b", re.IGNORECASE)),
    ("Explicit problem number", re.compile(r"\bproblem\s*#\d+\b", re.IGNORECASE)),
    ("Static problem URL", re.compile(r"site/p/\d+", re.IGNORECASE)),
    ("SPA problem hash link", re.compile(r"#/\d+")),
    ("class Solution boilerplate", re.compile(r"\bclass\s+solution\b", re.IGNORECASE)),
    ("TreeNode boilerplate", re.compile(r"\btreenode\b", re.IGNORECASE)),
    ("ListNode boilerplate", re.compile(r"\blistnode\b", re.IGNORECASE)),
    ("Top Interview 150 framing", re.compile(r"\btop\s+interview\s+150\b", re.IGNORECASE)),
    ("LeetCode 75 framing", re.compile(r"\bleetcode\s*75\b", re.IGNORECASE)),
    ("Blind 75 framing", re.compile(r"\bblind\s*75\b", re.IGNORECASE)),
    ("Explore card framing", re.compile(r"\bexplore\s+card\b", re.IGNORECASE)),
    ("Acceptance rate framing", re.compile(r"\bacceptance\s+rate\b", re.IGNORECASE)),
    ("Interview prep framing", re.compile(r"\binterview\s+prep(?:aration)?\b", re.IGNORECASE)),
    ("Coding interview framing", re.compile(r"\bcoding\s+interview\b", re.IGNORECASE)),
    ("Interview frequency framing", re.compile(r"\basked\s+in\s+interviews?\b", re.IGNORECASE)),
    ("Frequency bar framing", re.compile(r"\bfrequency\s+bar\b", re.IGNORECASE)),
    ("Prohibited scenario: house robber", re.compile(r"\bhouse\s+robber\b", re.IGNORECASE)),
    ("Prohibited scenario: rotting oranges", re.compile(r"\brotting\s+oranges\b", re.IGNORECASE)),
    ("Prohibited scenario: climbing stairs", re.compile(r"\bclimbing\s+stairs\b", re.IGNORECASE)),
    ("Prohibited scenario: coin change", re.compile(r"\bcoin\s+change\b", re.IGNORECASE)),
    ("Prohibited scenario: two sum", re.compile(r"\btwo\s+sum\b", re.IGNORECASE)),
    ("Prohibited scenario: valid parentheses", re.compile(r"\bvalid\s+parentheses\b", re.IGNORECASE)),
)
STANDALONE_HASH_NUM_RE = re.compile(r"(?<![A-Za-z0-9_&#])#[1-9]\d{0,3}(?![A-Za-z0-9_])")
NORMALIZED_BANNED_LITERALS = ("[2,7,11,15]", "abcabcbb")

SITE_BASE_URL = "https://li-chiun-lin.github.io/LeetCode/"
OG_IMAGE_URL = f"{SITE_BASE_URL}site/og-preview.jpg"
OG_IMAGE_WIDTH = 1200
OG_IMAGE_HEIGHT = 630

BUCKETS = ("0", "1000", "2000", "3000", "4000")
BUCKET_LABELS = {
    "0": "0–999",
    "1000": "1000–1999",
    "2000": "2000–2999",
    "3000": "3000–3999",
    "4000": "4000+",
}
DIFF_TO_CODE = {"Easy": "E", "Medium": "M", "Hard": "H", "Unknown": "U"}
NON_SOLUTION_LANGS = {"mermaid", "text", "prompt"}
LANG_LABELS = {
    "cpp": "C++",
    "c++": "C++",
    "c": "C",
    "py": "Python",
    "python": "Python",
    "js": "JavaScript",
    "javascript": "JavaScript",
    "ts": "TypeScript",
    "typescript": "TypeScript",
    "java": "Java",
    "sql": "SQL",
    "bash": "Shell",
    "sh": "Shell",
}

FILENAME_RE = re.compile(r"^(\d+)\.\s*(.+)\.md$")
DIFF_RE = re.compile(r"^#\s*(easy|mediu+m|hard)\b", re.IGNORECASE)
TAGS_RE = re.compile(r"^\*\*Tags:\*\*\s*(.+)$", re.IGNORECASE)
FRONTMATTER_RE = re.compile(r"^---\r?\n(.*?)\r?\n---(?:\r?\n|$)", re.DOTALL)
FENCE_RE = re.compile(r"```([a-zA-Z0-9_+#-]*)[ \t]*\r?\n(.*?)```", re.DOTALL)
SECTION_HEADING_RE = re.compile(r"^#{2,3}\s+(solution|approach|explanation|prompt|ai\s+prompt)\b", re.IGNORECASE)
MD_IMAGE_RE = re.compile(r"!\[[^\]]*\]\([^)]+\)")
MD_LINK_RE = re.compile(r"\[([^\]]+)\]\([^)]+\)")
HTML_TAG_RE = re.compile(r"<[^>]+>")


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


def extract_solution_languages(text: str) -> list[str]:
    """Return ordered human-readable solution language labels present in code fences."""
    langs: list[str] = []
    for raw_lang, body in FENCE_RE.findall(text):
        lang = raw_lang.strip().lower()
        if not body.strip() or lang in NON_SOLUTION_LANGS or not lang:
            continue
        label = LANG_LABELS.get(lang, lang.upper())
        if label not in langs:
            langs.append(label)
    return langs


def clean_inline_markdown(line: str) -> str:
    """Convert a line of Markdown prose into clean plain text suitable for SEO snippets."""
    s = MD_IMAGE_RE.sub("", line)
    s = MD_LINK_RE.sub(r"\1", s)
    s = re.sub(r"`([^`]+)`", r"\1", s)
    s = re.sub(r"\$\$([^$]+)\$\$", r"\1", s)
    s = re.sub(r"\$([^$\n]+)\$", r"\1", s)
    s = s.replace("\\leq", "<=").replace("\\geq", ">=").replace("\\neq", "!=")
    s = s.replace("\\times", "×").replace("\\cdot", "·").replace("\\rightarrow", "->")
    s = s.replace("\\infty", "∞").replace("\\sum", "sum ").replace("\\lfloor", "floor(").replace("\\rfloor", ")")
    s = re.sub(r"\\(?:text|mathrm|mathbf|mathit|texttt)\{([^}]*)\}", r"\1", s)
    s = re.sub(r"(\*\*|__)(.*?)\1", r"\2", s)
    s = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"\1", s)
    s = HTML_TAG_RE.sub("", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def extract_description_paragraphs(text: str, max_chars: int = 1100) -> list[str]:
    """Extract clean plain-text paragraphs from the problem description section."""
    _, body = split_frontmatter(text)
    paragraphs: list[str] = []
    current: list[str] = []
    total_chars = 0
    in_fence = False
    skipped_header = False

    def flush() -> None:
        nonlocal total_chars
        if not current:
            return
        joined = clean_inline_markdown(" ".join(current))
        current.clear()
        if not joined:
            return
        if total_chars >= max_chars:
            return
        remaining = max_chars - total_chars
        if len(joined) > remaining:
            clipped = joined[:remaining].rsplit(" ", 1)[0].rstrip(",;:")
            joined = f"{clipped}…" if clipped else joined[:remaining] + "…"
        paragraphs.append(joined)
        total_chars += len(joined)

    for raw_line in body.splitlines():
        stripped = raw_line.strip()
        if stripped.startswith(("```", "~~~")):
            flush()
            in_fence = not in_fence
            if not skipped_header:
                continue
            break
        if in_fence:
            continue
        if not stripped:
            flush()
            if total_chars >= max_chars:
                break
            continue
        if not skipped_header and DIFF_RE.match(stripped):
            skipped_header = True
            continue
        if TAGS_RE.match(stripped) and not paragraphs and not current:
            continue
        if SECTION_HEADING_RE.match(stripped):
            flush()
            break
        if stripped.startswith(("- ", "* ")) or re.match(r"^\d+\.\s+", stripped):
            flush()
            current.append(re.sub(r"^(?:[-*]|\d+\.)\s+", "• ", stripped))
            flush()
        else:
            current.append(stripped)
        if total_chars >= max_chars:
            break

    flush()
    return paragraphs


def truncate_text(text: str, limit: int = 158) -> str:
    """Truncate text cleanly on a word boundary for meta descriptions."""
    collapsed = re.sub(r"\s+", " ", text).strip()
    if len(collapsed) <= limit:
        return collapsed
    clipped = collapsed[: limit - 1].rsplit(" ", 1)[0].rstrip(",;:-")
    return f"{clipped}…" if clipped else collapsed[: limit - 1] + "…"


def safe_json_ld(obj: dict) -> str:
    """Serialize JSON-LD safely for embedding inside a <script> tag."""
    return (
        json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
        .replace("<", "\\u003c")
        .replace(">", "\\u003e")
        .replace("&", "\\u0026")
        .replace("\u2028", "\\u2028")
        .replace("\u2029", "\\u2029")
    )


def build_index_with_meta() -> tuple[dict, dict[int, dict]]:
    """Scan all bucket directories and return (full manifest, per-problem metadata)."""
    tag_labels = load_tag_labels()
    problems: list[dict] = []
    meta_by_id: dict[int, dict] = {}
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
        for md_path in sorted(bucket_dir.iterdir(), key=lambda p: p.name):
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
            has_demo = (DEMOS_DIR / f"{prob_id}.js").is_file()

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
            if solved:
                meta_by_id[prob_id] = {
                    "paragraphs": extract_description_paragraphs(text),
                    "langs": extract_solution_languages(text),
                }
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

    manifest = {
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
    return manifest, meta_by_id


def build_index() -> dict:
    """Backward-compatible wrapper returning the full problems manifest."""
    manifest, _ = build_index_with_meta()
    return manifest


def build_compact_manifest(manifest: dict) -> dict:
    """Build versioned compact solved-only payload with validated path reconstruction."""
    solved = [p for p in manifest["problems"] if p["solved"]]
    tags_sorted = sorted({t for p in solved for t in p["tags"]})
    tag_to_idx = {tag: idx for idx, tag in enumerate(tags_sorted)}

    rows: list[list] = []
    overrides: dict[str, list[str]] = {}
    for p in solved:
        prob_id = p["id"]
        title = p["title"]
        diff_code = DIFF_TO_CODE.get(p["diff"], "U")
        tag_indices = [tag_to_idx[t] for t in p["tags"]]
        demo_flag = 1 if p["demo"] else 0
        rows.append([prob_id, title, diff_code, tag_indices, demo_flag])

        default_bucket = str((prob_id // 1000) * 1000)
        default_path = f"{default_bucket}/{prob_id}. {title}.md"
        if p["bucket"] != default_bucket or p["path"] != default_path:
            overrides[str(prob_id)] = [p["bucket"], p["path"]]

    # Verify round-trip decoding matches every solved record exactly.
    code_to_diff = {v: k for k, v in DIFF_TO_CODE.items()}
    for row, orig in zip(rows, solved, strict=True):
        prob_id, title, diff_code, tag_indices, demo_flag = row
        ov = overrides.get(str(prob_id))
        rebuilt_bucket = ov[0] if ov else str((prob_id // 1000) * 1000)
        rebuilt_path = ov[1] if ov else f"{rebuilt_bucket}/{prob_id}. {title}.md"
        rebuilt = {
            "id": prob_id,
            "title": title,
            "diff": code_to_diff[diff_code],
            "tags": [tags_sorted[i] for i in tag_indices],
            "bucket": rebuilt_bucket,
            "path": rebuilt_path,
            "solved": True,
            "demo": bool(demo_flag),
        }
        if rebuilt != orig:
            raise AssertionError(f"Compact manifest round-trip mismatch for #{prob_id}: {rebuilt} != {orig}")

    payload: dict = {"v": 1, "t": tags_sorted, "p": rows}
    if overrides:
        payload["o"] = dict(sorted(overrides.items(), key=lambda kv: int(kv[0])))
    return payload


def write_text_if_changed(path: Path, content: str, newline: str | None = None) -> bool:
    """Write UTF-8 text only when content changed, optionally preserving line endings."""
    if newline is None and path.is_file():
        existing_bytes = path.read_bytes()
        newline = "\r\n" if b"\r\n" in existing_bytes else "\n"
    normalized = content.replace("\r\n", "\n")
    if newline == "\r\n":
        normalized = normalized.replace("\n", "\r\n")
    new_bytes = normalized.encode("utf-8")
    if path.is_file() and path.read_bytes() == new_bytes:
        return False
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(new_bytes)
    return True


def sha256_short(data: bytes, length: int = 10) -> str:
    """Return a short lowercase SHA-256 hex digest."""
    return hashlib.sha256(data).hexdigest()[:length]


def compute_registry_hash() -> str:
    """Hash demos/registry.js together with every sorted demos/*.js file."""
    hasher = hashlib.sha256()
    for demo_file in sorted(DEMOS_DIR.glob("*.js"), key=lambda p: p.name):
        hasher.update(demo_file.name.encode("utf-8"))
        hasher.update(b"\0")
        hasher.update(demo_file.read_bytes())
        hasher.update(b"\0")
    return hasher.hexdigest()[:10]


def discover_exercise_slugs(exercises_dir: Path = EXERCISES_DIR) -> set[str]:
    """Discover site/exercises/<slug>.js modules and assert parity with registry.js EXERCISE_SLUGS."""
    if not exercises_dir.is_dir():
        return set()
    discovered = {
        p.stem
        for p in exercises_dir.glob("*.js")
        if p.name not in ("registry.js", "helpers.js")
    }
    reg_path = exercises_dir / "registry.js"
    if reg_path.is_file():
        reg_text = reg_path.read_text(encoding="utf-8")
        m = re.search(r"EXERCISE_SLUGS\s*=\s*new\s+Set\s*\(\s*\[([\s\S]*?)\]\s*\)", reg_text)
        if not m:
            raise ValueError("site/exercises/registry.js must declare `export const EXERCISE_SLUGS = new Set([...])`")
        registered = set(re.findall(r"""["']([a-z0-9-]+)["']""", m.group(1)))
        if registered != discovered:
            only_reg = sorted(registered - discovered)
            only_disk = sorted(discovered - registered)
            raise ValueError(
                f"site/exercises/registry.js mismatch: only in registry={only_reg}, only on disk={only_disk}"
            )
    elif discovered:
        raise FileNotFoundError(f"Found exercise modules {sorted(discovered)} but missing {reg_path}")
    return discovered


def compute_exercises_registry_hash(exercises_dir: Path = EXERCISES_DIR) -> str:
    """Hash site/exercises/registry.js together with helpers.js and all sorted module files."""
    hasher = hashlib.sha256()
    for ex_file in sorted(exercises_dir.glob("*.js"), key=lambda p: p.name):
        hasher.update(ex_file.name.encode("utf-8"))
        hasher.update(b"\0")
        hasher.update(ex_file.read_bytes())
        hasher.update(b"\0")
    return hasher.hexdigest()[:10]


def replace_query_version(text: str, rel_ref: str, version: str) -> str:
    """Replace `?v=<anything>` on an exact asset reference string."""
    pattern = re.compile(rf"({re.escape(rel_ref)}\?v=)[A-Za-z0-9_-]+")
    updated, count = pattern.subn(rf"\g<1>{version}", text)
    if count == 0:
        raise ValueError(f"Expected versioned asset reference not found: {rel_ref}?v=...")
    return updated


def replace_marker_block(text: str, marker: str, inner_html: str) -> str:
    """Replace content between <!-- {marker}:START --> and <!-- {marker}:END --> preserving indentation."""
    pattern = re.compile(
        rf"([ \t]*<!-- {re.escape(marker)}:START -->\r?\n)([\s\S]*?)([ \t]*<!-- {re.escape(marker)}:END -->)"
    )
    match = pattern.search(text)
    if not match:
        raise ValueError(f"Marker block not found: {marker}")
    indent = re.match(r"^[ \t]*", match.group(1)).group(0)
    indented = "\n".join(f"{indent}{line}" if line else "" for line in inner_html.splitlines())
    return text[: match.start()] + match.group(1) + indented + "\n" + match.group(3) + text[match.end() :]


def build_seo_meta_html(solved_count: int, demo_count: int, topic_count: int) -> str:
    """Render homepage SEO meta tags, Open Graph, Twitter card, and JSON-LD."""
    title = "LeetCode Practice — Solutions & Interactive Visualizations"
    desc = truncate_text(
        f"Browse {solved_count:,} solved LeetCode problems across {topic_count:,} topics "
        f"with C++ and Python notes plus {demo_count:,} step-by-step interactive algorithm visualizations.",
        158,
    )
    json_ld = safe_json_ld(
        {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            "name": "LeetCode Practice",
            "url": SITE_BASE_URL,
            "description": desc,
            "image": OG_IMAGE_URL,
            "inLanguage": "en",
            "numberOfItems": solved_count,
            "isAccessibleForFree": True,
        }
    )
    lines = [
        f'<meta name="description" content="{html.escape(desc, quote=True)}">',
        f'<link rel="canonical" href="{html.escape(SITE_BASE_URL, quote=True)}">',
        '<meta name="theme-color" content="#183a52" media="(prefers-color-scheme: light)">',
        '<meta name="theme-color" content="#0c1219" media="(prefers-color-scheme: dark)">',
        '<meta property="og:type" content="website">',
        '<meta property="og:site_name" content="LeetCode Practice">',
        f'<meta property="og:title" content="{html.escape(title, quote=True)}">',
        f'<meta property="og:description" content="{html.escape(desc, quote=True)}">',
        f'<meta property="og:url" content="{html.escape(SITE_BASE_URL, quote=True)}">',
        f'<meta property="og:image" content="{html.escape(OG_IMAGE_URL, quote=True)}">',
        '<meta property="og:image:type" content="image/jpeg">',
        f'<meta property="og:image:width" content="{OG_IMAGE_WIDTH}">',
        f'<meta property="og:image:height" content="{OG_IMAGE_HEIGHT}">',
        '<meta property="og:image:alt" content="LeetCode Practice — Solutions and Interactive Algorithm Visualizations">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:title" content="{html.escape(title, quote=True)}">',
        f'<meta name="twitter:description" content="{html.escape(desc, quote=True)}">',
        f'<meta name="twitter:image" content="{html.escape(OG_IMAGE_URL, quote=True)}">',
        f'<script type="application/ld+json">{json_ld}</script>',
    ]
    return "\n".join(lines)


def build_prerender_overview_html(solved: list[dict], demo_count: int, topic_count: int, authored_algo_count: int = 0) -> str:
    """Render semantic static overview markup for crawlers, link previews, and no-JS users."""
    featured = [p for p in solved if p["demo"]][:18]
    bucket_counts: Counter[str] = Counter(p["bucket"] for p in solved)
    top_tags = Counter(tag for p in solved for tag in p["tags"]).most_common(12)

    bucket_links = "\n".join(
        f'<a class="demo-link-card" href="site/p/#bucket-{b}">'
        f'<span class="demo-link-title">Problems {html.escape(BUCKET_LABELS.get(b, b))}</span>'
        f'<span class="demo-card-meta"><span class="badge badge-unknown">{bucket_counts[b]:,}</span></span>'
        f"</a>"
        for b in BUCKETS
        if bucket_counts.get(b, 0) > 0
    )

    featured_links = "\n".join(
        f'<a class="demo-link-card" href="site/p/{p["id"]}/">'
        f'<span class="demo-link-title">{p["id"]}. {html.escape(p["title"])}</span>'
        f'<span class="demo-card-meta">'
        f'<span class="viz-dot" aria-hidden="true"></span>'
        f'<span class="badge badge-{p["diff"].lower()}">{html.escape(p["diff"])}</span>'
        f"</span></a>"
        for p in featured
    )

    tag_pills = " ".join(
        f'<span class="badge badge-tag">{html.escape(tag)} ({cnt:,})</span>'
        for tag, cnt in top_tags
    )

    return "\n".join(
        [
            '<div class="main-inner">',
            '  <section class="hero-card">',
            '    <div class="hero-atelier-bg" aria-hidden="true"></div>',
            '    <div class="hero-content">',
            "      <h1>LeetCode Practice</h1>",
            f'      <p class="hero-motto">Personal study archive of {len(solved):,} solved LeetCode problems, {demo_count:,} step-by-step interactive visualizations, and {topic_count:,} algorithm topics.</p>',
            "    </div>",
            "  </section>",
            '  <section class="stats-grid stats-grid-primary" aria-label="Archive summary">',
            f'    <div class="stat-card"><div class="stat-label">Solved Problems</div><div class="stat-value">{len(solved):,}</div></div>',
            f'    <div class="stat-card"><div class="stat-label">Visualizations</div><div class="stat-value">{demo_count:,}</div></div>',
            f'    <div class="stat-card"><div class="stat-label">Topics</div><div class="stat-value">{topic_count:,}</div></div>',
            "  </section>",
            '  <section class="section-card">',
            '    <div class="demo-section-header">',
            '      <div class="demo-section-title-group">',
            "        <h2>Browse Static Problem Pages</h2>",
            f'        <div class="result-count"><a href="site/p/">Open full crawlable directory ({len(solved):,} problems)</a>'
            + (f' · <a href="site/a/">Algorithm Guides ({authored_algo_count:,} written)</a>' if authored_algo_count > 0 else "")
            + "</div>",
            "      </div>",
            "    </div>",
            '    <div class="demo-grid">',
            bucket_links,
            "    </div>",
            f'    <div class="problem-meta" style="margin-top:14px">{tag_pills}</div>',
            "  </section>",
            '  <section class="section-card">',
            '    <div class="demo-section-header">',
            '      <div class="demo-section-title-group">',
            "        <h2>Featured Interactive Visualizations</h2>",
            '        <div class="result-count">Each page links to its step-by-step interactive visualization.</div>',
            "      </div>",
            "    </div>",
            '    <div class="demo-grid">',
            featured_links,
            "    </div>",
            "  </section>",
            "</div>",
        ]
    )


STATIC_PAGE_CSS = """
:root{--bg:#f4efe5;--surface:#fbf8f1;--border:#ddd3c0;--text:#16212c;--muted:#465463;--accent:#183a52;--brass:#b57a24;--teal:#175c59;--easy:#18643a;--easy-bg:#dceee3;--medium:#824d0c;--medium-bg:#f7ebd4;--hard:#96261d;--hard-bg:#f6dedb;--unknown:#4a5563;--unknown-bg:#e5dfd2}
@media (prefers-color-scheme:dark){:root{--bg:#0c1219;--surface:#121b25;--border:#283647;--text:#ebe3d3;--muted:#a6b2be;--accent:#d9a04e;--brass:#e2aa54;--teal:#4db8ac;--easy:#66d48f;--easy-bg:rgba(89,201,133,.16);--medium:#f0bc5e;--medium-bg:rgba(232,176,74,.16);--hard:#f59d94;--hard-bg:rgba(226,106,94,.17);--unknown:#c4ced9;--unknown-bg:#263344}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;line-height:1.6}
a{color:var(--accent);text-decoration:none}
a:hover{text-decoration:underline}
.wrap{max-width:860px;margin:0 auto;padding:24px 20px 56px}
.crumb{display:flex;flex-wrap:wrap;gap:10px 16px;font-size:.9rem;margin-bottom:18px;color:var(--muted)}
.card{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:24px;margin-bottom:18px}
h1{margin:0 0 12px;font-size:1.75rem;line-height:1.25}
h2{margin:0 0 12px;font-size:1.15rem}
.meta{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:18px}
.badge{display:inline-flex;align-items:center;padding:3px 10px;border-radius:999px;font-size:.8rem;font-weight:600;border:1px solid transparent}
.badge-easy{color:var(--easy);background:var(--easy-bg)}
.badge-medium{color:var(--medium);background:var(--medium-bg)}
.badge-hard{color:var(--hard);background:var(--hard-bg)}
.badge-unknown{color:var(--unknown);background:var(--unknown-bg)}
.badge-tag{color:var(--text);border-color:var(--border);background:transparent;font-weight:500}
a.badge-tag:hover{border-color:var(--brass);text-decoration:none}
.badge-viz{color:var(--teal);border-color:var(--teal);background:transparent}
.badge-beginner{color:var(--easy);background:var(--easy-bg)}
.badge-intermediate{color:var(--medium);background:var(--medium-bg)}
.badge-advanced{color:var(--hard);background:var(--hard-bg)}
.algo-prose{min-width:0;overflow-wrap:break-word;word-break:break-word}
.algo-prose h2{margin:24px 0 10px;font-size:1.22rem;padding-top:14px;border-top:1px solid var(--border)}
.algo-prose h2:first-child{margin-top:0;padding-top:0;border-top:0}
.algo-prose h3{margin:16px 0 8px;font-size:1.02rem}
.algo-prose pre{background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:12px 14px;overflow-x:auto;-webkit-overflow-scrolling:touch;font-size:.86rem;line-height:1.5;max-width:100%}
.algo-prose code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.9em}
.algo-prose :not(pre)>code{overflow-wrap:anywhere}
.table-wrap{width:100%;max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch;margin:12px 0}
.algo-prose table{display:table;width:100%;border-collapse:collapse;margin:0;font-size:.9rem}
.algo-prose th,.algo-prose td{border:1px solid var(--border);padding:7px 10px;text-align:left;word-break:normal;overflow-wrap:normal}
.algo-prose th{background:var(--bg);font-weight:600}
.algo-prose details{border:1px solid var(--border);border-radius:8px;padding:10px 14px;margin:8px 0;background:var(--bg)}
.algo-prose summary{cursor:pointer;font-weight:600;line-height:1.45}
.algo-diagram{margin:14px 0;padding:12px;border:1px solid var(--border);border-radius:8px;background:var(--bg);max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}
.algo-diagram figcaption{font-size:.82rem;color:var(--muted);margin-bottom:6px;font-weight:600}
.rel-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:6px 0;font-size:.88rem}
.rel-label{color:var(--muted);font-weight:600;min-width:96px}
.section-sub{color:var(--muted);font-size:.88rem;margin:0 0 12px}
.cta{display:inline-block;margin-top:8px;padding:10px 18px;border-radius:8px;background:var(--accent);color:var(--bg);font-weight:600;max-width:100%;text-align:center}
.cta:hover{text-decoration:none;opacity:.92}
.desc p{margin:0 0 12px;color:var(--text)}
.desc p:last-child{margin-bottom:0}
.pager{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;font-size:.92rem}
.bucket-nav{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0 0}
.bucket-nav a{padding:5px 12px;border:1px solid var(--border);border-radius:999px;font-size:.85rem}
.dir-list{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(260px,100%),1fr));gap:8px}
.dir-list a{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--text);font-size:.9rem}
.dir-list a:hover{border-color:var(--brass);text-decoration:none}
.dir-title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.foot{font-size:.82rem;color:var(--muted);text-align:center;margin-top:24px}
@media (max-width:640px){.wrap{padding:14px 12px 44px}.card{padding:16px;margin-bottom:14px;border-radius:10px}h1{font-size:1.42rem;overflow-wrap:break-word}.algo-prose h2{font-size:1.1rem;margin:20px 0 8px}.algo-prose pre{font-size:.8rem;padding:10px 12px}.algo-prose table{font-size:.82rem}.algo-prose th,.algo-prose td{padding:6px 8px}.algo-prose details{padding:8px 10px}.rel-row{flex-direction:column;align-items:flex-start;gap:4px}.rel-label{min-width:0}.cta{display:block;width:100%;padding:10px 14px}.dir-list{grid-template-columns:1fr}.dir-title{white-space:normal;overflow-wrap:anywhere}}
@media (max-width:390px){.wrap{padding:10px 8px 36px}.card{padding:12px}h1{font-size:1.28rem}}
""".strip()


def load_json_no_dups(path: Path) -> dict:
    """Parse a JSON object while rejecting any duplicate keys at any nesting level."""

    def _check_dups(pairs: list[tuple[str, object]]) -> dict:
        obj: dict = {}
        for k, v in pairs:
            if k in obj:
                raise ValueError(f"Duplicate JSON key {k!r} in {path}")
            obj[k] = v
        return obj

    data = json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=_check_dups)
    if not isinstance(data, dict):
        raise ValueError(f"Expected top-level JSON object in {path}")
    return data


def load_families_map(families_js_path: Path = FAMILIES_JS_PATH) -> tuple[list[dict], dict[str, str]]:
    """Parse ALGORITHM_FAMILIES (id, label, tags) directly from site/families.js."""
    src = families_js_path.read_text(encoding="utf-8").split("export const FALLBACK_FAMILY")[0]
    blocks = re.findall(r'id:\s*"([^"]+)",\s*label:\s*"([^"]+)",\s*tags:\s*\[(.*?)\]', src, re.DOTALL)
    if not blocks:
        raise ValueError(f"Could not parse ALGORITHM_FAMILIES from {families_js_path}")
    families: list[dict] = []
    tag_to_family: dict[str, str] = {}
    for fam_id, fam_label, tags_body in blocks:
        tags = re.findall(r'"([^"]+)"', tags_body)
        families.append({"id": fam_id, "label": fam_label, "tags": tags})
        for tag in tags:
            if tag in tag_to_family:
                raise ValueError(f"Duplicate tag {tag!r} in {families_js_path}")
            tag_to_family[tag] = fam_id
    return families, tag_to_family


def parse_simple_yaml_frontmatter(text: str, source_label: str = "frontmatter") -> tuple[dict[str, object] | None, str]:
    """Parse simple scalar/list YAML frontmatter while rejecting duplicate keys."""
    fm_body, body = split_frontmatter(text)
    if fm_body is None:
        return None, body

    parsed: dict[str, object] = {}
    current_list_key: str | None = None
    for raw_line in fm_body.splitlines():
        if not raw_line.strip() or raw_line.strip().startswith("#"):
            continue
        if raw_line.startswith((" ", "\t")) and raw_line.strip().startswith("- "):
            if current_list_key is None:
                raise ValueError(f"Unexpected list item without key in {source_label}: {raw_line!r}")
            item = raw_line.strip()[2:].strip().strip("\"'")
            parsed[current_list_key].append(item)  # type: ignore[union-attr]
            continue

        current_list_key = None
        kv_match = re.match(r"^([A-Za-z_][A-Za-z0-9_]*)\s*:\s*(.*)$", raw_line.strip())
        if not kv_match:
            raise ValueError(f"Unsupported YAML line in {source_label}: {raw_line!r}")
        key = kv_match.group(1)
        val = kv_match.group(2).strip()
        if key in parsed:
            raise ValueError(f"Duplicate frontmatter key {key!r} in {source_label}")
        if val == "":
            parsed[key] = []
            current_list_key = key
        elif val.startswith("[") and val.endswith("]"):
            inner = val[1:-1].strip()
            parsed[key] = [p.strip().strip("\"'") for p in inner.split(",") if p.strip()] if inner else []
        else:
            parsed[key] = val.strip("\"'")
    return parsed, body


def detect_graph_cycle(graph: dict[str, list[str]], label: str) -> None:
    """Raise ValueError with an explicit cycle path if the directed graph contains a cycle."""
    color: dict[str, int] = {node: 0 for node in graph}
    stack: list[str] = []

    def dfs(u: str) -> None:
        color[u] = 1
        stack.append(u)
        for v in graph.get(u, []):
            st = color.get(v, 0)
            if st == 1:
                idx = stack.index(v)
                cycle = " -> ".join(stack[idx:] + [v])
                raise ValueError(f"Cycle detected in {label}: {cycle}")
            if st == 0:
                dfs(v)
        stack.pop()
        color[u] = 2

    for node in sorted(graph):
        if color[node] == 0:
            dfs(node)


def lint_algo_text(
    text: str,
    context_label: str,
    solved_titles: list[str] | None = None,
    *,
    is_markdown: bool = True,
) -> tuple[list[str], list[str]]:
    """Run context-aware LeetCode-independence checks on public algorithm guide text."""
    errors: list[str] = []
    warnings: list[str] = []

    for rule_name, pattern in ALGO_HARD_ERROR_PATTERNS:
        m = pattern.search(text)
        if m:
            errors.append(f"{context_label}: forbidden {rule_name} ({m.group(0)!r})")

    normalized = re.sub(r"[\s\"']+", "", text.lower())
    for lit in NORMALIZED_BANNED_LITERALS:
        if lit in normalized:
            errors.append(f"{context_label}: forbidden iconic dataset literal ({lit!r})")

    hash_scan = text
    if is_markdown:
        hash_scan = re.sub(r"^\s*#{1,6}(?=\s)", "", hash_scan, flags=re.MULTILINE)
    hash_scan = re.sub(r"https?://\S+", "", hash_scan)
    hash_scan = re.sub(r"(?i)(?:color|fill|stroke|background)\s*[:=]\s*['\"]?#[0-9a-f]{3,8}\b", "", hash_scan)
    hash_scan = re.sub(r"(?<![A-Za-z0-9_])#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?\b", "", hash_scan)
    for m in STANDALONE_HASH_NUM_RE.finditer(hash_scan):
        errors.append(f"{context_label}: standalone problem-number pattern ({m.group(0)!r})")

    if solved_titles:
        prose_only = FENCE_RE.sub(" ", text) if is_markdown else text
        prose_lower = prose_only.lower()
        seen_warn: set[str] = set()
        for title in solved_titles:
            t_low = title.strip().lower()
            if not t_low or t_low in UNIVERSAL_CONCEPT_ALLOWLIST or t_low in seen_warn:
                continue
            if len(t_low) >= 12 or t_low in SHORT_DISTINCTIVE_TITLE_WARNINGS:
                if re.search(rf"(?<![a-z0-9]){re.escape(t_low)}(?![a-z0-9])", prose_lower):
                    seen_warn.add(t_low)
                    warnings.append(f"{context_label}: review possible problem-title overlap ({title!r})")

    return errors, warnings


def validate_authored_guide(slug: str, raw_text: str, tax_entry: dict) -> tuple[dict | None, str]:
    """Validate optional frontmatter equality and required teaching completeness for an authored guide."""
    fm, body = parse_simple_yaml_frontmatter(raw_text, source_label=f"algorithms/{slug}.md")
    if fm is not None:
        for key, val in fm.items():
            if key in ALGO_TAXONOMY_FIELDS and val != tax_entry[key]:
                raise ValueError(
                    f"algorithms/{slug}.md frontmatter drift on {key!r}: {val!r} != taxonomy {tax_entry[key]!r}"
                )

    if not body.strip():
        raise ValueError(f"algorithms/{slug}.md has an empty body")

    found_h2_lower = {m.group(1).strip().lower() for m in re.finditer(r"^##\s+(.+?)\s*$", body, re.MULTILINE)}
    missing = [h for h in REQUIRED_ALGO_HEADINGS if h.lower() not in found_h2_lower]
    if missing:
        raise ValueError(f"algorithms/{slug}.md missing required section(s): {missing}")

    lang_has_code: dict[str, bool] = {"cpp": False}
    for raw_lang, code_body in FENCE_RE.findall(body):
        lang = raw_lang.strip().lower()
        if lang in ("cpp", "c++") and code_body.strip():
            lang_has_code["cpp"] = True
    missing_langs = [lang for lang, ok in lang_has_code.items() if not ok]
    if missing_langs:
        raise ValueError(f"algorithms/{slug}.md missing non-empty code fence(s): {missing_langs}")

    return fm, body


def build_algorithms_manifest(
    problem_manifest: dict,
    *,
    algorithms_dir: Path = ALGORITHMS_DIR,
    taxonomy_path: Path = ALGO_TAXONOMY_PATH,
    tag_labels_path: Path = TAG_LABELS_PATH,
    families_js_path: Path = FAMILIES_JS_PATH,
) -> tuple[dict, list[str], dict[str, str], list[dict]]:
    """Load, validate, lint, and assemble site/algorithms.json."""
    if not taxonomy_path.is_file():
        raise FileNotFoundError(f"Missing algorithm taxonomy registry: {taxonomy_path}")

    tag_labels = json.loads(tag_labels_path.read_text(encoding="utf-8"))
    families_list, tag_to_family = load_families_map(families_js_path)
    valid_family_ids = {f["id"] for f in families_list}
    taxonomy = load_json_no_dups(taxonomy_path)

    solved_problems = [p for p in problem_manifest["problems"] if p["solved"]]
    solved_titles = [p["title"] for p in solved_problems]
    lint_errors: list[str] = []
    lint_warnings: list[str] = []

    canonical_slugs = set(taxonomy.keys())
    tag_canonical_slugs: set[str] = set()
    alias_to_canonical: dict[str, str] = {}
    slug_to_canonical: dict[str, str] = {}
    tag_label_to_slug: dict[str, str] = {}

    for slug, entry in sorted(taxonomy.items()):
        if not ALGO_SLUG_RE.match(slug):
            raise ValueError(f"Invalid canonical algorithm slug: {slug!r}")
        if not isinstance(entry, dict):
            raise ValueError(f"Taxonomy entry for {slug!r} must be a JSON object")
        for req_key in ALGO_TAXONOMY_FIELDS:
            if req_key not in entry:
                raise ValueError(f"Taxonomy entry {slug!r} missing field {req_key!r}")

        title = entry["title"]
        fam_id = entry["family"]
        level = entry["level"]
        summary = entry["summary"]
        if not isinstance(title, str) or not title.strip():
            raise ValueError(f"Taxonomy entry {slug!r} has empty title")
        if fam_id not in valid_family_ids:
            raise ValueError(f"Taxonomy entry {slug!r} has unknown family {fam_id!r}")
        if level not in VALID_ALGO_LEVELS:
            raise ValueError(f"Taxonomy entry {slug!r} has invalid level {level!r}")
        if not isinstance(summary, str) or not summary.strip():
            raise ValueError(f"Taxonomy entry {slug!r} has empty summary")

        for lf in ALGO_LIST_FIELDS:
            items = entry[lf]
            if not isinstance(items, list) or not all(isinstance(x, str) for x in items):
                raise ValueError(f"Taxonomy entry {slug!r} field {lf!r} must be a list of strings")
            if len(items) != len(set(items)):
                raise ValueError(f"Taxonomy entry {slug!r} field {lf!r} contains duplicate entries")
            if slug in items:
                raise ValueError(f"Taxonomy entry {slug!r} field {lf!r} contains self-reference")

        non_tag = bool(entry.get("nonTag", False))
        if "nonTag" in entry and not isinstance(entry["nonTag"], bool):
            raise ValueError(f"Taxonomy entry {slug!r} field 'nonTag' must be a boolean")

        if non_tag:
            if slug in tag_labels:
                raise ValueError(f"nonTag slug {slug!r} collides with tag_labels.json")
            if entry["aliases"]:
                raise ValueError(f"nonTag entry {slug!r} must not declare aliases")
            slug_to_canonical[slug] = slug
        else:
            if slug not in tag_labels:
                raise ValueError(f"Canonical slug {slug!r} does not exist in tag_labels.json")
            if title != tag_labels[slug]:
                raise ValueError(f"Canonical slug {slug!r} title {title!r} != tag_labels.json {tag_labels[slug]!r}")
            expected_fam = tag_to_family.get(tag_labels[slug])
            if expected_fam != fam_id:
                raise ValueError(
                    f"Taxonomy entry {slug!r} family {fam_id!r} != site/families.js family {expected_fam!r}"
                )
            tag_canonical_slugs.add(slug)
            slug_to_canonical[slug] = slug
            tag_label_to_slug[tag_labels[slug]] = slug

        for alias in entry["aliases"]:
            if not ALGO_SLUG_RE.match(alias):
                raise ValueError(f"Invalid alias slug {alias!r} under {slug!r}")
            if alias in canonical_slugs:
                raise ValueError(f"Alias {alias!r} under {slug!r} collides with a canonical slug")
            if alias in alias_to_canonical:
                raise ValueError(
                    f"Duplicate alias {alias!r}: declared under both {alias_to_canonical[alias]!r} and {slug!r}"
                )
            if alias not in tag_labels:
                raise ValueError(f"Alias {alias!r} under {slug!r} does not exist in tag_labels.json")
            alias_expected_fam = tag_to_family.get(tag_labels[alias])
            if alias_expected_fam != fam_id:
                raise ValueError(
                    f"Alias {alias!r} family {alias_expected_fam!r} in site/families.js != target {slug!r} family {fam_id!r}"
                )
            alias_to_canonical[alias] = slug
            slug_to_canonical[alias] = slug
            tag_label_to_slug[tag_labels[alias]] = slug

        s_errs, s_warns = lint_algo_text(summary, f"_taxonomy.json[{slug}].summary", solved_titles, is_markdown=False)
        lint_errors.extend(s_errs)
        lint_warnings.extend(s_warns)

    covered_slugs = tag_canonical_slugs | set(alias_to_canonical.keys())
    expected_slugs = set(tag_labels.keys())
    missing_coverage = sorted(expected_slugs - covered_slugs)
    extra_coverage = sorted(covered_slugs - expected_slugs)
    if missing_coverage or extra_coverage:
        raise ValueError(
            f"Tag coverage mismatch vs tag_labels.json: missing={missing_coverage}, extra={extra_coverage}"
        )

    parents_graph: dict[str, list[str]] = {}
    learn_first_graph: dict[str, list[str]] = {}
    children_map: dict[str, list[str]] = {s: [] for s in canonical_slugs}
    for slug, entry in sorted(taxonomy.items()):
        for lf in ("parents", "appliesTo", "learnFirst", "related"):
            for target in entry[lf]:
                if target not in canonical_slugs:
                    raise ValueError(
                        f"Taxonomy entry {slug!r} field {lf!r} references unknown/non-canonical slug {target!r}"
                    )
        parents_graph[slug] = list(entry["parents"])
        learn_first_graph[slug] = list(entry["learnFirst"])
        for parent in entry["parents"]:
            children_map[parent].append(slug)

    detect_graph_cycle(parents_graph, "parents (IS-A hierarchy)")
    detect_graph_cycle(learn_first_graph, "learnFirst (prerequisites)")

    bodies_by_slug: dict[str, str] = {}
    hashes_by_slug: dict[str, str] = {}
    reading_mins_by_slug: dict[str, int] = {}
    if algorithms_dir.is_dir():
        for md_path in sorted(algorithms_dir.glob("*.md"), key=lambda p: p.name):
            if md_path.name.startswith("_"):
                continue
            slug = md_path.stem
            if slug not in canonical_slugs:
                raise ValueError(f"Authored guide {md_path.name} has no matching canonical entry in _taxonomy.json")
            raw_bytes = md_path.read_bytes()
            raw_text = raw_bytes.decode("utf-8")
            _, body = validate_authored_guide(slug, raw_text, taxonomy[slug])
            errs, warns = lint_algo_text(raw_text, f"algorithms/{slug}.md", solved_titles, is_markdown=True)
            lint_errors.extend(errs)
            lint_warnings.extend(warns)
            bodies_by_slug[slug] = body
            hashes_by_slug[slug] = sha256_short(raw_bytes)
            word_count = len(re.findall(r"\b\w+\b", body))
            reading_mins_by_slug[slug] = max(1, round(word_count / 200))

    if lint_errors:
        raise ValueError("Algorithm independence lint failed:\n  - " + "\n  - ".join(lint_errors))

    nodes: list[dict] = []
    for slug in sorted(canonical_slugs):
        entry = taxonomy[slug]
        non_tag = bool(entry.get("nonTag", False))
        display_tags = [] if non_tag else [tag_labels[slug]] + [tag_labels[a] for a in entry["aliases"]]
        authored = slug in bodies_by_slug
        node: dict = {
            "slug": slug,
            "title": entry["title"],
            "family": entry["family"],
            "level": entry["level"],
            "parents": list(entry["parents"]),
            "children": sorted(children_map[slug]),
            "appliesTo": list(entry["appliesTo"]),
            "learnFirst": list(entry["learnFirst"]),
            "related": list(entry["related"]),
            "aliases": list(entry["aliases"]),
            "tags": display_tags,
            "summary": entry["summary"],
            "authored": authored,
        }
        if non_tag:
            node["nonTag"] = True
        if authored:
            node["path"] = f"algorithms/{slug}.md"
            node["hash"] = hashes_by_slug[slug]
            node["readingMinutes"] = reading_mins_by_slug[slug]
        nodes.append(node)

    algo_manifest = {
        "v": 1,
        "counts": {
            "canonical": len(nodes),
            "tagsCovered": len(covered_slugs),
            "authored": len(bodies_by_slug),
            "pending": len(nodes) - len(bodies_by_slug),
        },
        "tagLabelToSlug": dict(sorted(tag_label_to_slug.items())),
        "slugToCanonical": dict(sorted(slug_to_canonical.items())),
        "nodes": nodes,
    }
    return algo_manifest, lint_warnings, bodies_by_slug, families_list


def compute_related_problems(node_tags: list[str], solved_problems: list[dict]) -> list[dict]:
    """Return deduplicated solved problems matching any tag in node_tags, newbie-first."""
    tag_set = set(node_tags)
    matched = [
        p
        for p in solved_problems
        if p.get("solved") and any(t in tag_set for t in (p.get("tags") or []))
    ]
    matched.sort(key=lambda p: (DIFF_SORT_RANK.get(p["diff"], 3), 0 if p["demo"] else 1, p["id"]))
    return matched


def _render_inline_static_md(text: str) -> str:
    """Safely render inline Markdown (`code`, **bold**, *italic*, $math$) to escaped HTML."""
    tokens: dict[str, str] = {}

    def _store(markup: str) -> str:
        key = f"\x00T{len(tokens)}\x00"
        tokens[key] = markup
        return key

    s = re.sub(r"`([^`]+)`", lambda m: _store(f"<code>{html.escape(m.group(1))}</code>"), text)
    s = re.sub(
        r"\$([^$\n]+)\$",
        lambda m: _store(f'<span class="math-inline">{html.escape(m.group(1).strip())}</span>'),
        s,
    )
    s = html.escape(s)
    s = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", s)
    s = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"<em>\1</em>", s)
    for key, markup in tokens.items():
        s = s.replace(key, markup)
    return s


def render_static_algo_body_html(body_md: str) -> str:
    """Convert authored guide Markdown into standalone, safely escaped semantic HTML."""
    lines = body_md.replace("\r\n", "\n").splitlines()
    out: list[str] = []
    i = 0
    n = len(lines)

    while i < n:
        stripped = lines[i].strip()
        if not stripped:
            i += 1
            continue

        if stripped.startswith("```"):
            lang = stripped[3:].strip().lower()
            i += 1
            code_lines: list[str] = []
            while i < n and not lines[i].strip().startswith("```"):
                code_lines.append(lines[i])
                i += 1
            if i < n:
                i += 1
            code_text = "\n".join(code_lines)
            if lang == "mermaid":
                out.append(
                    '<figure class="algo-diagram"><figcaption>Diagram (open interactive guide to view rendered chart)</figcaption>'
                    f"<pre><code>{html.escape(code_text)}</code></pre></figure>"
                )
            else:
                cls = f' class="language-{html.escape(lang, quote=True)}"' if lang else ""
                out.append(f"<pre><code{cls}>{html.escape(code_text)}</code></pre>")
            continue

        if stripped.startswith("$$"):
            if stripped.endswith("$$") and len(stripped) > 4:
                out.append(f'<pre class="math-block">{html.escape(stripped[2:-2].strip())}</pre>')
                i += 1
                continue
            i += 1
            math_lines: list[str] = []
            while i < n and not lines[i].strip().endswith("$$"):
                math_lines.append(lines[i])
                i += 1
            if i < n:
                tail = lines[i].strip()[:-2].strip()
                if tail:
                    math_lines.append(tail)
                i += 1
            out.append(f'<pre class="math-block">{html.escape(chr(10).join(math_lines).strip())}</pre>')
            continue

        det_match = re.match(r"^<details><summary>(.*?)</summary>(.*)$", stripped)
        if det_match:
            summary_md = det_match.group(1)
            ans_parts: list[str] = []
            rest = det_match.group(2)
            if "</details>" in rest:
                ans_parts.append(rest.split("</details>", 1)[0].strip())
                i += 1
            else:
                if rest.strip():
                    ans_parts.append(rest.strip())
                i += 1
                while i < n and "</details>" not in lines[i]:
                    if lines[i].strip():
                        ans_parts.append(lines[i].strip())
                    i += 1
                if i < n:
                    before = lines[i].split("</details>", 1)[0].strip()
                    if before:
                        ans_parts.append(before)
                    i += 1
            ans_html = " ".join(_render_inline_static_md(p) for p in ans_parts)
            out.append(
                f"<details><summary>{_render_inline_static_md(summary_md)}</summary><p>{ans_html}</p></details>"
            )
            continue

        h_match = re.match(r"^(#{1,6})\s+(.+)$", stripped)
        if h_match:
            level = len(h_match.group(1))
            out.append(f"<h{level}>{_render_inline_static_md(h_match.group(2).strip())}</h{level}>")
            i += 1
            continue

        if stripped.startswith("|") and i + 1 < n and re.match(r"^\|[\s:|\-]+\|$", lines[i + 1].strip()):
            def _split_table_row(row_line: str) -> list[str]:
                inner = row_line.strip()
                if inner.startswith("|"):
                    inner = inner[1:]
                if inner.endswith("|") and not inner.endswith(r"\|"):
                    inner = inner[:-1]
                cells: list[str] = []
                buf: list[str] = []
                in_code = False
                in_math = False
                j = 0
                while j < len(inner):
                    ch = inner[j]
                    if ch == "\\" and j + 1 < len(inner) and inner[j + 1] == "|":
                        buf.append("|")
                        j += 2
                        continue
                    if ch == "`" and not in_math:
                        in_code = not in_code
                        buf.append(ch)
                    elif ch == "$" and not in_code:
                        in_math = not in_math
                        buf.append(ch)
                    elif ch == "|" and not in_code and not in_math:
                        cells.append("".join(buf).strip())
                        buf.clear()
                    else:
                        buf.append(ch)
                    j += 1
                cells.append("".join(buf).strip())
                return cells

            headers = _split_table_row(stripped)
            header_line_no = i + 1
            i += 2
            rows: list[list[str]] = []
            while i < n and lines[i].strip().startswith("|"):
                row = _split_table_row(lines[i])
                if len(row) != len(headers):
                    raise ValueError(
                        f"Markdown table row width mismatch near line {header_line_no} "
                        f"(line {i + 1}): expected {len(headers)} cells, got {len(row)} in {lines[i]!r}"
                    )
                rows.append(row)
                i += 1
            thead = "<tr>" + "".join(f"<th>{_render_inline_static_md(h)}</th>" for h in headers) + "</tr>"
            tbody = "\n".join(
                "<tr>" + "".join(f"<td>{_render_inline_static_md(c)}</td>" for c in row) + "</tr>"
                for row in rows
            )
            out.append(f'<div class="table-wrap"><table><thead>{thead}</thead><tbody>\n{tbody}\n</tbody></table></div>')
            continue

        if re.match(r"^[-*]\s+", stripped):
            items: list[str] = []
            while i < n and re.match(r"^[-*]\s+", lines[i].strip()):
                items.append(re.sub(r"^[-*]\s+", "", lines[i].strip()))
                i += 1
            out.append("<ul>" + "".join(f"<li>{_render_inline_static_md(it)}</li>" for it in items) + "</ul>")
            continue

        if re.match(r"^\d+\.\s+", stripped):
            items = []
            while i < n and re.match(r"^\d+\.\s+", lines[i].strip()):
                items.append(re.sub(r"^\d+\.\s+", "", lines[i].strip()))
                i += 1
            out.append("<ol>" + "".join(f"<li>{_render_inline_static_md(it)}</li>" for it in items) + "</ol>")
            continue

        prev_i = i
        para_lines: list[str] = []
        while (
            i < n
            and lines[i].strip()
            and not lines[i].strip().startswith(("```", "$$", "#", "|", "<details>"))
            and not re.match(r"^(?:[-*]|\d+\.)\s+", lines[i].strip())
        ):
            para_lines.append(lines[i].strip())
            i += 1
        if para_lines:
            out.append(f"<p>{_render_inline_static_md(' '.join(para_lines))}</p>")
        elif i == prev_i:
            # Guarantee forward progress for unsupported syntax (e.g., standalone `|` or multiline `<details>`).
            out.append(f"<p>{_render_inline_static_md(stripped)}</p>")
            i += 1

    return "\n".join(out)


def _is_link_or_reparse_point(path: Path) -> bool:
    """Return True if path is a symlink or Windows NTFS junction/reparse point."""
    try:
        st = os.lstat(path)
    except OSError:
        return False
    if path.is_symlink():
        return True
    attrs = getattr(st, "st_file_attributes", 0)
    return bool(attrs & 0x400)  # FILE_ATTRIBUTE_REPARSE_POINT


def cleanup_stale_algo_pages(
    authored_slugs: set[str],
    *,
    static_algo_dir: Path = STATIC_ALGO_DIR,
    tracker_path: Path = GENERATED_ALGO_TRACKER_PATH,
) -> list[str]:
    """Delete ONLY tracked generated index.html files for removed guides, then rmdir only if empty."""
    removed: list[str] = []
    static_algo_dir.mkdir(parents=True, exist_ok=True)
    base_resolved = static_algo_dir.resolve()

    previous: list[str] = []
    if tracker_path.is_file():
        data = json.loads(tracker_path.read_text(encoding="utf-8"))
        if isinstance(data, list):
            previous = [str(s) for s in data]

    for old_slug in sorted(set(previous) - authored_slugs):
        if not ALGO_SLUG_RE.match(old_slug):
            continue
        raw_dir = static_algo_dir / old_slug
        if not raw_dir.exists() or _is_link_or_reparse_point(raw_dir):
            continue
        expected_dir = base_resolved / old_slug
        if raw_dir.resolve() != expected_dir:
            continue
        candidate_index = raw_dir / "index.html"
        if candidate_index.is_file() and not _is_link_or_reparse_point(candidate_index):
            if candidate_index.resolve() == expected_dir / "index.html":
                content = candidate_index.read_text(encoding="utf-8", errors="replace")
                if GENERATED_ALGO_MARKER in content:
                    candidate_index.unlink()
                    removed.append(old_slug)
        if raw_dir.is_dir():
            try:
                raw_dir.rmdir()
            except OSError:
                pass

    write_text_if_changed(
        tracker_path,
        json.dumps(sorted(authored_slugs), indent=2) + "\n",
        newline="\n",
    )
    return removed


def generate_static_algo_pages(
    algo_manifest: dict,
    bodies_by_slug: dict[str, str],
    families_list: list[dict],
    solved_problems: list[dict],
    *,
    exercise_slugs: set[str] | None = None,
    static_algo_dir: Path = STATIC_ALGO_DIR,
    tracker_path: Path = GENERATED_ALGO_TRACKER_PATH,
) -> list[str]:
    """Generate standalone static SEO pages under site/a/<slug>/index.html and site/a/index.html."""
    nodes_by_slug = {n["slug"]: n for n in algo_manifest["nodes"]}
    fam_labels = {f["id"]: f["label"] for f in families_list}
    authored_nodes = [n for n in algo_manifest["nodes"] if n["authored"]]
    authored_slugs = {n["slug"] for n in authored_nodes}
    static_algo_dir.mkdir(parents=True, exist_ok=True)

    def rel_row(label: str, slugs: list[str]) -> str:
        if not slugs:
            return ""
        chips: list[str] = []
        for s in slugs:
            target = nodes_by_slug[s]
            if target["authored"]:
                chips.append(f'<a class="badge badge-tag" href="../{s}/">{html.escape(target["title"])}</a>')
            else:
                chips.append(f'<span class="badge badge-tag">{html.escape(target["title"])}</span>')
        return f'<div class="rel-row"><span class="rel-label">{html.escape(label)}</span>{"".join(chips)}</div>'

    for node in authored_nodes:
        slug = node["slug"]
        title = node["title"]
        fam_label = fam_labels.get(node["family"], node["family"])
        page_url = f"{SITE_BASE_URL}site/a/{slug}/"
        spa_rel_url = f"../../../#/algo/{slug}"
        page_title = f"{title} — Algorithm Guide"
        desc = truncate_text(node["summary"], 158)

        json_ld = safe_json_ld(
            {
                "@context": "https://schema.org",
                "@type": "TechArticle",
                "headline": title,
                "description": desc,
                "url": page_url,
                "image": OG_IMAGE_URL,
                "inLanguage": "en",
                "articleSection": fam_label,
                "proficiencyLevel": node["level"].capitalize(),
                "isPartOf": {"@type": "CollectionPage", "name": "Algorithm Guide", "url": f"{SITE_BASE_URL}site/a/"},
            }
        )

        badges = [
            f'<span class="badge badge-{node["level"]}">{html.escape(node["level"].capitalize())}</span>',
            f'<span class="badge badge-tag">{html.escape(fam_label)}</span>',
            f'<span class="badge badge-viz">{node["readingMinutes"]} min read</span>',
        ]
        if node["aliases"]:
            alias_labels = [a.replace("-", " ").title() for a in node["aliases"]]
            badges.append(f'<span class="badge badge-tag">Also: {html.escape(", ".join(alias_labels))}</span>')

        rel_html = "\n".join(
            r
            for r in (
                rel_row("Broader:", node["parents"]),
                rel_row("Subtopics:", node["children"]),
                rel_row("Applies to:", node["appliesTo"]),
                rel_row("Learn first:", node["learnFirst"]),
                rel_row("Related:", node["related"]),
            )
            if r
        )

        prose_html = render_static_algo_body_html(bodies_by_slug[slug])
        matched = compute_related_problems(node["tags"], solved_problems)
        total_matched = len(matched)
        shown = matched[:12]
        if shown:
            shown_rows = "\n".join(
                f'<li><a href="../../p/{p["id"]}/">'
                f'<span class="dir-title">{p["id"]}. {html.escape(p["title"])}</span>'
                f'<span class="badge badge-{p["diff"].lower()}">{"Viz · " if p["demo"] else ""}{html.escape(p["diff"][0])}</span>'
                f"</a></li>"
                for p in shown
            )
            related_section_html = "\n".join(
                [
                    '  <section class="card" aria-label="Related problems">',
                    f'    <h2>Related Problems ({total_matched:,} total · showing first {len(shown)})</h2>',
                    '    <p class="section-sub">Explanation above is general and independent of any problem set. Practice below starts with Easy and visualized problems.</p>',
                    f'    <ul class="dir-list">\n{shown_rows}\n    </ul>',
                    f'    <a class="cta" href="{html.escape(spa_rel_url, quote=True)}" style="margin-top:16px">Browse all {total_matched:,} problems in interactive app →</a>',
                    "  </section>",
                ]
            )
        else:
            related_section_html = ""

        if exercise_slugs and slug in exercise_slugs:
            ex_rel_url = f"../../../#/algo/{slug}/exercises"
            practice_section_html = "\n".join(
                [
                    '  <section class="card" aria-label="Practice exercises">',
                    "    <h2>Practice Exercises</h2>",
                    '    <p class="section-sub">Generate fresh random exercises for this topic with worked answers hidden by default.</p>',
                    f'    <a class="cta" href="{html.escape(ex_rel_url, quote=True)}">Open dynamic exercises →</a>',
                    "  </section>",
                ]
            )
        else:
            practice_section_html = ""

        page_html = "\n".join(
            [
                "<!DOCTYPE html>",
                GENERATED_ALGO_MARKER,
                '<html lang="en">',
                "<head>",
                '<meta charset="UTF-8">',
                '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
                f"<title>{html.escape(page_title)}</title>",
                '<link rel="icon" type="image/svg+xml" href="../../../site/favicon.svg">',
                f'<meta name="description" content="{html.escape(desc, quote=True)}">',
                f'<link rel="canonical" href="{html.escape(page_url, quote=True)}">',
                '<meta property="og:type" content="article">',
                '<meta property="og:site_name" content="LeetCode Practice">',
                f'<meta property="og:title" content="{html.escape(page_title, quote=True)}">',
                f'<meta property="og:description" content="{html.escape(desc, quote=True)}">',
                f'<meta property="og:url" content="{html.escape(page_url, quote=True)}">',
                f'<meta property="og:image" content="{html.escape(OG_IMAGE_URL, quote=True)}">',
                '<meta name="twitter:card" content="summary_large_image">',
                f'<meta name="twitter:title" content="{html.escape(page_title, quote=True)}">',
                f'<meta name="twitter:description" content="{html.escape(desc, quote=True)}">',
                f'<meta name="twitter:image" content="{html.escape(OG_IMAGE_URL, quote=True)}">',
                f'<script type="application/ld+json">{json_ld}</script>',
                f"<style>{STATIC_PAGE_CSS}</style>",
                "</head>",
                "<body>",
                '<main class="wrap">',
                '  <nav class="crumb" aria-label="Breadcrumb">',
                '    <a href="../../../">LeetCode Practice</a>',
                '    <span aria-hidden="true">/</span>',
                '    <a href="../">Algorithm Guides</a>',
                '    <span aria-hidden="true">/</span>',
                f"    <span>{html.escape(title)}</span>",
                "  </nav>",
                '  <article class="card">',
                f"    <h1>{html.escape(title)}</h1>",
                f'    <div class="meta">{"".join(badges)}</div>',
                f'    <p style="margin:0 0 12px;color:var(--muted)">{html.escape(node["summary"])}</p>',
                rel_html,
                f'    <div class="algo-prose" style="margin-top:20px">{prose_html}</div>',
                f'    <a class="cta" href="{html.escape(spa_rel_url, quote=True)}" style="margin-top:18px">Open interactive guide (diagrams &amp; syntax highlighting) →</a>',
                "  </article>",
                practice_section_html,
                related_section_html,
                '  <p class="foot">Original general CS guide · <a href="../">All Algorithm Guides</a> · <a href="https://github.com/li-chiun-lin/LeetCode" target="_blank" rel="noopener noreferrer">GitHub</a></p>',
                "</main>",
                "</body>",
                "</html>",
                "",
            ]
        )
        write_text_if_changed(static_algo_dir / slug / "index.html", page_html, newline="\n")

    by_fam: dict[str, list[dict]] = {f["id"]: [] for f in families_list}
    for n in authored_nodes:
        by_fam.setdefault(n["family"], []).append(n)
    fam_sections: list[str] = []
    for fam in families_list:
        items = by_fam.get(fam["id"], [])
        if not items:
            continue
        items.sort(key=lambda n: (n["level"] != "beginner", n["level"] != "intermediate", n["title"]))
        rows = "\n".join(
            f'<li><a href="{n["slug"]}/">'
            f'<span class="dir-title">{html.escape(n["title"])}</span>'
            f'<span class="badge badge-{n["level"]}">{html.escape(n["level"].capitalize())}</span>'
            f"</a></li>"
            for n in items
        )
        fam_sections.append(
            f'<section class="card"><h2>{html.escape(fam["label"])} ({len(items)})</h2>'
            f'<ul class="dir-list">\n{rows}\n</ul></section>'
        )

    dir_url = f"{SITE_BASE_URL}site/a/"
    dir_desc = truncate_text(
        f"Beginner-friendly, standalone algorithm guides ({len(authored_nodes)} written so far across {len(algo_manifest['nodes'])} concepts).",
        158,
    )
    dir_html = "\n".join(
        [
            "<!DOCTYPE html>",
            GENERATED_ALGO_MARKER,
            '<html lang="en">',
            "<head>",
            '<meta charset="UTF-8">',
            '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
            "<title>Algorithm Guides — LeetCode Practice</title>",
            '<link rel="icon" type="image/svg+xml" href="../../site/favicon.svg">',
            f'<meta name="description" content="{html.escape(dir_desc, quote=True)}">',
            f'<link rel="canonical" href="{html.escape(dir_url, quote=True)}">',
            f"<style>{STATIC_PAGE_CSS}</style>",
            "</head>",
            "<body>",
            '<main class="wrap">',
            '  <nav class="crumb" aria-label="Breadcrumb">',
            '    <a href="../../">← Back to Interactive App</a>',
            '    <span aria-hidden="true">/</span>',
            '    <a href="../../#/algo">Open Interactive Hierarchy</a>',
            "  </nav>",
            '  <section class="card">',
            f"    <h1>Algorithm Guides ({len(authored_nodes)} written · {algo_manifest['counts']['canonical']} concepts total)</h1>",
            "    <p>Standalone, beginner-friendly explanations with original examples, worked traces, counterexamples, complexity intuition, and generic C++ implementations.</p>",
            "  </section>",
            "\n".join(fam_sections),
            '  <p class="foot">Non-commercial study archive · <a href="https://github.com/li-chiun-lin/LeetCode" target="_blank" rel="noopener noreferrer">GitHub</a></p>',
            "</main>",
            "</body>",
            "</html>",
            "",
        ]
    )
    write_text_if_changed(static_algo_dir / "index.html", dir_html, newline="\n")

    return cleanup_stale_algo_pages(
        authored_slugs,
        static_algo_dir=static_algo_dir,
        tracker_path=tracker_path,
    )


def generate_static_pages_and_sitemap(
    manifest: dict,
    meta_by_id: dict[int, dict],
    algo_manifest: dict | None = None,
) -> None:
    """Emit self-contained solved problem pages under site/p/<id>/, directory site/p/index.html, and site/sitemap.xml."""
    solved = [p for p in manifest["problems"] if p["solved"]]
    expected_ids = {str(p["id"]) for p in solved}
    STATIC_PAGES_DIR.mkdir(parents=True, exist_ok=True)
    tag_label_to_slug = algo_manifest["tagLabelToSlug"] if algo_manifest else {}
    authored_by_slug = {n["slug"]: n["authored"] for n in (algo_manifest["nodes"] if algo_manifest else [])}

    # Remove stale numeric subdirectories if any problem was deleted or became unsolved.
    for entry in STATIC_PAGES_DIR.iterdir():
        if entry.is_dir() and entry.name.isdigit() and entry.name not in expected_ids:
            shutil.rmtree(entry)

    css_esc = STATIC_PAGE_CSS
    for idx, p in enumerate(solved):
        prob_id = p["id"]
        title = p["title"]
        diff = p["diff"]
        tags = p["tags"]
        has_demo = p["demo"]
        meta = meta_by_id.get(prob_id, {"paragraphs": [], "langs": []})
        paragraphs = meta["paragraphs"]
        langs = meta["langs"]

        page_url = f"{SITE_BASE_URL}site/p/{prob_id}/"
        spa_rel_url = f"../../../#/{prob_id}"
        page_title = f"{prob_id}. {title} — LeetCode Practice"
        tag_str = ", ".join(tags) if tags else "Algorithms"
        parts = [f"{diff} LeetCode problem #{prob_id} ({title}). Topics: {tag_str}."]
        if langs:
            parts.append(f"Solutions in {', '.join(langs)}.")
        if has_demo:
            parts.append("Includes an interactive step-by-step visualization.")
        if paragraphs:
            parts.append(paragraphs[0])
        desc = truncate_text(" ".join(parts), 158)

        json_ld = safe_json_ld(
            {
                "@context": "https://schema.org",
                "@type": "TechArticle",
                "headline": f"{prob_id}. {title}",
                "description": desc,
                "url": page_url,
                "image": OG_IMAGE_URL,
                "inLanguage": "en",
                "keywords": tags,
                "proficiencyLevel": diff,
                "isPartOf": {"@type": "CollectionPage", "name": "LeetCode Practice", "url": SITE_BASE_URL},
            }
        )

        badges_html = [f'<span class="badge badge-{diff.lower()}">{html.escape(diff)}</span>']
        if has_demo:
            badges_html.append('<span class="badge badge-viz">Interactive Visualization</span>')
        for tag in tags:
            target_slug = tag_label_to_slug.get(tag)
            if target_slug and authored_by_slug.get(target_slug):
                badges_html.append(
                    f'<a class="badge badge-tag" href="../../a/{target_slug}/">{html.escape(tag)}</a>'
                )
            else:
                badges_html.append(f'<span class="badge badge-tag">{html.escape(tag)}</span>')

        desc_html = (
            "\n".join(f"<p>{html.escape(par)}</p>" for par in paragraphs)
            if paragraphs
            else f"<p>View the full problem notes, solution, and discussion for #{prob_id}. {html.escape(title)}.</p>"
        )

        lang_note = (
            f"Available solution code: {', '.join(html.escape(l) for l in langs)}."
            if langs
            else "Open the interactive page to inspect the full note."
        )
        cta_label = (
            "Open interactive visualization &amp; solution →"
            if has_demo
            else "Open solution &amp; notes →"
        )

        prev_link = (
            f'<a href="../{solved[idx - 1]["id"]}/">← {solved[idx - 1]["id"]}. {html.escape(solved[idx - 1]["title"])}</a>'
            if idx > 0
            else "<span></span>"
        )
        next_link = (
            f'<a href="../{solved[idx + 1]["id"]}/">{solved[idx + 1]["id"]}. {html.escape(solved[idx + 1]["title"])} →</a>'
            if idx + 1 < len(solved)
            else "<span></span>"
        )

        page_html = "\n".join(
            [
                "<!DOCTYPE html>",
                '<html lang="en">',
                "<head>",
                '<meta charset="UTF-8">',
                '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
                f"<title>{html.escape(page_title)}</title>",
                '<link rel="icon" type="image/svg+xml" href="../../../site/favicon.svg">',
                f'<meta name="description" content="{html.escape(desc, quote=True)}">',
                f'<link rel="canonical" href="{html.escape(page_url, quote=True)}">',
                '<meta property="og:type" content="article">',
                '<meta property="og:site_name" content="LeetCode Practice">',
                f'<meta property="og:title" content="{html.escape(page_title, quote=True)}">',
                f'<meta property="og:description" content="{html.escape(desc, quote=True)}">',
                f'<meta property="og:url" content="{html.escape(page_url, quote=True)}">',
                f'<meta property="og:image" content="{html.escape(OG_IMAGE_URL, quote=True)}">',
                '<meta property="og:image:type" content="image/jpeg">',
                f'<meta property="og:image:width" content="{OG_IMAGE_WIDTH}">',
                f'<meta property="og:image:height" content="{OG_IMAGE_HEIGHT}">',
                '<meta name="twitter:card" content="summary_large_image">',
                f'<meta name="twitter:title" content="{html.escape(page_title, quote=True)}">',
                f'<meta name="twitter:description" content="{html.escape(desc, quote=True)}">',
                f'<meta name="twitter:image" content="{html.escape(OG_IMAGE_URL, quote=True)}">',
                f'<script type="application/ld+json">{json_ld}</script>',
                f"<style>{css_esc}</style>",
                "</head>",
                "<body>",
                '<main class="wrap">',
                '  <nav class="crumb" aria-label="Breadcrumb">',
                '    <a href="../../../">LeetCode Practice</a>',
                '    <span aria-hidden="true">/</span>',
                '    <a href="../">All Problems</a>',
                '    <span aria-hidden="true">/</span>',
                f'    <span>#{prob_id}</span>',
                "  </nav>",
                '  <article class="card">',
                f"    <h1>{prob_id}. {html.escape(title)}</h1>",
                f'    <div class="meta">{"".join(badges_html)}</div>',
                f'    <div class="desc">{desc_html}</div>',
                f'    <p style="margin:18px 0 6px;color:var(--muted);font-size:.92rem">{lang_note}</p>',
                f'    <a class="cta" href="{html.escape(spa_rel_url, quote=True)}">{cta_label}</a>',
                "  </article>",
                f'  <nav class="pager" aria-label="Adjacent problems">{prev_link}{next_link}</nav>',
                '  <p class="foot">Non-commercial study archive · <a href="https://github.com/li-chiun-lin/LeetCode" target="_blank" rel="noopener noreferrer">GitHub</a></p>',
                "</main>",
                "</body>",
                "</html>",
                "",
            ]
        )
        write_text_if_changed(STATIC_PAGES_DIR / str(prob_id) / "index.html", page_html, newline="\n")

    # Build crawlable directory site/p/index.html
    by_bucket: dict[str, list[dict]] = {b: [] for b in BUCKETS}
    for p in solved:
        by_bucket.setdefault(p["bucket"], []).append(p)

    dir_title = "All Solved Problems — LeetCode Practice"
    dir_desc = truncate_text(
        f"Complete crawlable directory of {len(solved):,} solved LeetCode problems with static preview pages and interactive visualizations.",
        158,
    )
    dir_url = f"{SITE_BASE_URL}site/p/"
    bucket_nav = "".join(
        f'<a href="#bucket-{b}">{html.escape(BUCKET_LABELS.get(b, b))} ({len(items):,})</a>'
        for b, items in by_bucket.items()
        if items
    )
    sections_html: list[str] = []
    for b, items in by_bucket.items():
        if not items:
            continue
        rows_html = "\n".join(
            f'<li><a href="{p["id"]}/">'
            f'<span class="dir-title">{p["id"]}. {html.escape(p["title"])}</span>'
            f'<span class="badge badge-{p["diff"].lower()}">{"Viz · " if p["demo"] else ""}{html.escape(p["diff"][0])}</span>'
            f"</a></li>"
            for p in items
        )
        sections_html.append(
            f'<section class="card" id="bucket-{b}">'
            f"<h2>Problems {html.escape(BUCKET_LABELS.get(b, b))} ({len(items):,})</h2>"
            f'<ul class="dir-list">\n{rows_html}\n</ul>'
            f"</section>"
        )

    dir_html = "\n".join(
        [
            "<!DOCTYPE html>",
            '<html lang="en">',
            "<head>",
            '<meta charset="UTF-8">',
            '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
            f"<title>{html.escape(dir_title)}</title>",
            '<link rel="icon" type="image/svg+xml" href="../../site/favicon.svg">',
            f'<meta name="description" content="{html.escape(dir_desc, quote=True)}">',
            f'<link rel="canonical" href="{html.escape(dir_url, quote=True)}">',
            '<meta property="og:type" content="website">',
            '<meta property="og:site_name" content="LeetCode Practice">',
            f'<meta property="og:title" content="{html.escape(dir_title, quote=True)}">',
            f'<meta property="og:description" content="{html.escape(dir_desc, quote=True)}">',
            f'<meta property="og:url" content="{html.escape(dir_url, quote=True)}">',
            f'<meta property="og:image" content="{html.escape(OG_IMAGE_URL, quote=True)}">',
            '<meta name="twitter:card" content="summary_large_image">',
            f'<meta name="twitter:title" content="{html.escape(dir_title, quote=True)}">',
            f'<meta name="twitter:description" content="{html.escape(dir_desc, quote=True)}">',
            f'<meta name="twitter:image" content="{html.escape(OG_IMAGE_URL, quote=True)}">',
            f"<style>{css_esc}</style>",
            "</head>",
            "<body>",
            '<main class="wrap">',
            '  <nav class="crumb" aria-label="Breadcrumb">',
            '    <a href="../../">← Back to Interactive App</a>',
            "  </nav>",
            '  <section class="card">',
            f"    <h1>All Solved Problems ({len(solved):,})</h1>",
            "    <p>Static preview pages for search engines and direct sharing. Each problem page links straight into the full interactive app with visualizations and code.</p>",
            f'    <div class="bucket-nav">{bucket_nav}</div>',
            "  </section>",
            "\n".join(sections_html),
            '  <p class="foot">Non-commercial study archive · <a href="https://github.com/li-chiun-lin/LeetCode" target="_blank" rel="noopener noreferrer">GitHub</a></p>',
            "</main>",
            "</body>",
            "</html>",
            "",
        ]
    )
    write_text_if_changed(STATIC_PAGES_DIR / "index.html", dir_html, newline="\n")

    # Build site/sitemap.xml (deterministic, no volatile timestamps)
    url_entries = [
        f"  <url><loc>{html.escape(SITE_BASE_URL)}</loc></url>",
        f"  <url><loc>{html.escape(dir_url)}</loc></url>",
    ]
    if algo_manifest:
        url_entries.append(f"  <url><loc>{html.escape(SITE_BASE_URL + 'site/a/')}</loc></url>")
        for node in algo_manifest["nodes"]:
            if node["authored"]:
                loc = f"{SITE_BASE_URL}site/a/{node['slug']}/"
                url_entries.append(f"  <url><loc>{html.escape(loc)}</loc></url>")
    for p in solved:
        loc = f"{SITE_BASE_URL}site/p/{p['id']}/"
        url_entries.append(f"  <url><loc>{html.escape(loc)}</loc></url>")
    sitemap_xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(url_entries)
        + "\n</urlset>\n"
    )
    write_text_if_changed(SITEMAP_PATH, sitemap_xml, newline="\n")


def stamp_file(filename: str, replacements: list[tuple[str, str]]) -> str:
    """Apply ?v=<hash> replacements to a file under site/, write if changed, return its final hash."""
    path = SITE_DIR / filename
    text = path.read_text(encoding="utf-8")
    for ref, version in replacements:
        text = replace_query_version(text, ref, version)
    write_text_if_changed(path, text)
    return sha256_short(path.read_bytes())


LOCAL_IMPORT_RE = re.compile(
    r"""(?:import|export)\b(?:[\s*{},A-Za-z0-9_$]*?\bfrom\s*)?['"]([^'"]+)['"]|\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)"""
)
CSS_LOCAL_URL_RE = re.compile(r"""url\(\s*['"]?(\./[^'")]+)['"]?\s*\)""")
HTML_LOCAL_REF_RE = re.compile(r"""(?:href|src)=["']((?:\./)?site/[^"']+)["']""")


def verify_local_asset_hashes(
    *,
    site_dir: Path = SITE_DIR,
    index_path: Path = INDEX_HTML_PATH,
    demos_dir: Path = DEMOS_DIR,
    exercises_dir: Path = EXERCISES_DIR,
    expected_registry_hash: str | None = None,
    expected_exercises_registry_hash: str | None = None,
) -> None:
    """Enumerate all local module imports & asset refs, reject unversioned refs, and verify hashes."""
    reg_hash = expected_registry_hash if expected_registry_hash is not None else compute_registry_hash()
    ex_reg_hash = (
        expected_exercises_registry_hash
        if expected_exercises_registry_hash is not None
        else (compute_exercises_registry_hash(exercises_dir) if exercises_dir.is_dir() else "")
    )
    seen_state_refs: set[tuple[str, str]] = set()
    failures: list[str] = []

    def _expected_hash_for(target_path: Path) -> str:
        resolved = target_path.resolve()
        if resolved == (demos_dir / "registry.js").resolve():
            return reg_hash
        if exercises_dir.is_dir() and resolved == (exercises_dir / "registry.js").resolve():
            return ex_reg_hash
        return sha256_short(target_path.read_bytes())

    js_files = sorted(site_dir.glob("*.js"), key=lambda p: p.name)
    if exercises_dir.is_dir():
        js_files.extend(sorted(exercises_dir.glob("*.js"), key=lambda p: p.name))

    for js_file in js_files:
        text = js_file.read_text(encoding="utf-8")
        rel_js = js_file.relative_to(site_dir).as_posix()
        # Strip JS comments before scanning imports so comment examples never trigger false positives.
        scan_text = re.sub(r"/\*[\s\S]*?\*/|(?<!:)//[^\n]*", "", text)

        for m in re.finditer(r"""["'](site/(?:manifest\.min|algorithms)\.json(?:\?v=[A-Za-z0-9_-]+)?)["']""", scan_text):
            raw_ref = m.group(1)
            rel_path, _, query = raw_ref.partition("?v=")
            target = (site_dir.parent / rel_path).resolve()
            if not query:
                failures.append(f"{rel_js}: unversioned JSON ref {raw_ref}")
            elif not target.is_file():
                failures.append(f"{rel_js}: missing target for {raw_ref}")
            elif query != _expected_hash_for(target):
                failures.append(f"{rel_js}: stale hash for {rel_path}: {query} != {_expected_hash_for(target)}")

        for m in LOCAL_IMPORT_RE.finditer(scan_text):
            spec = m.group(1) or m.group(2)
            if not spec or spec.startswith(("http://", "https://", "data:")):
                continue
            if not spec.startswith(("./", "../")):
                continue
            rel_path, _, query = spec.partition("?v=")
            target = (js_file.parent / rel_path).resolve()
            if not query:
                failures.append(f"{rel_js}: unversioned local module import {spec!r}")
                continue
            if not target.is_file():
                failures.append(f"{rel_js}: missing import target for {spec!r}")
                continue
            expected = _expected_hash_for(target)
            if query != expected:
                failures.append(f"{rel_js}: hash mismatch on {rel_path}: {query} != {expected}")
            if target == (site_dir / "state.js").resolve():
                seen_state_refs.add((str(target), query))

    if len(seen_state_refs) != 1:
        failures.append(f"Expected exactly 1 unique versioned state.js ref across site/*.js, found: {sorted(seen_state_refs)}")

    css_file = site_dir / "styles.css"
    if css_file.is_file():
        css_text = css_file.read_text(encoding="utf-8")
        for m in CSS_LOCAL_URL_RE.finditer(css_text):
            raw_ref = m.group(1)
            rel_path, _, query = raw_ref.partition("?v=")
            target = (css_file.parent / rel_path).resolve()
            if not query:
                failures.append(f"styles.css: unversioned asset url {raw_ref!r}")
            elif not target.is_file():
                failures.append(f"styles.css: missing target for {raw_ref!r}")
            elif query != _expected_hash_for(target):
                failures.append(f"styles.css: hash mismatch on {rel_path}: {query} != {_expected_hash_for(target)}")

    if index_path.is_file():
        idx_text = index_path.read_text(encoding="utf-8")
        for m in HTML_LOCAL_REF_RE.finditer(idx_text):
            raw_ref = m.group(1)
            if raw_ref.startswith(("site/p/", "site/a/")):
                continue
            rel_path, _, query = raw_ref.partition("?v=")
            target = (index_path.parent / rel_path).resolve()
            if not query:
                failures.append(f"index.html: unversioned local asset ref {raw_ref!r}")
            elif not target.is_file():
                failures.append(f"index.html: missing target for {raw_ref!r}")
            elif query != _expected_hash_for(target):
                failures.append(f"index.html: hash mismatch on {rel_path}: {query} != {_expected_hash_for(target)}")
        im_match = re.search(r'<script\s+type="importmap">\s*(\{[\s\S]*?\})\s*</script>', idx_text)
        if im_match:
            im_data = json.loads(im_match.group(1))
            for _, mapped in (im_data.get("imports") or {}).items():
                if isinstance(mapped, str) and mapped.startswith(("./site/", "site/")):
                    rel_path, _, query = mapped.partition("?v=")
                    target = (index_path.parent / rel_path).resolve()
                    if not query:
                        failures.append(f"index.html importmap: unversioned ref {mapped!r}")
                    elif not target.is_file():
                        failures.append(f"index.html importmap: missing target for {mapped!r}")
                    elif query != _expected_hash_for(target):
                        failures.append(f"index.html importmap: hash mismatch on {rel_path}: {query} != {_expected_hash_for(target)}")

    if failures:
        raise AssertionError("Post-stamp asset hash verification failed:\n  - " + "\n  - ".join(failures))


def stamp_assets_and_prerender(
    manifest: dict,
    compact_bytes: bytes,
    algo_bytes: bytes,
    authored_algo_count: int,
) -> dict[str, str]:
    """Deterministically stamp ?v=<sha256[:10]> in topological order and prerender index.html."""
    solved = [p for p in manifest["problems"] if p["solved"]]
    demo_count = sum(1 for p in solved if p["demo"])
    topic_count = len({tag for p in solved for tag in p["tags"]})

    # Layer 0: leaf asset hashes
    h_favicon = sha256_short((SITE_DIR / "favicon.svg").read_bytes())
    h_banner_light = sha256_short((SITE_DIR / "banner-atelier-light.webp").read_bytes())
    h_banner_dark = sha256_short((SITE_DIR / "banner-atelier-dark.webp").read_bytes())
    h_topbar_light = sha256_short((SITE_DIR / "topbar-atelier-light.webp").read_bytes())
    h_topbar_dark = sha256_short((SITE_DIR / "topbar-atelier-dark.webp").read_bytes())
    h_atelier_svg = sha256_short((SITE_DIR / "atelier_svg.js").read_bytes())
    h_families = sha256_short((SITE_DIR / "families.js").read_bytes())
    h_random_inputs = sha256_short((SITE_DIR / "random_inputs.js").read_bytes())
    h_state = sha256_short((SITE_DIR / "state.js").read_bytes())
    h_router = sha256_short((SITE_DIR / "router.js").read_bytes())
    h_manifest_json = sha256_short(compact_bytes)
    h_algo_json = sha256_short(algo_bytes)
    h_registry = compute_registry_hash()
    h_exercises_helpers = sha256_short((EXERCISES_DIR / "helpers.js").read_bytes())
    for ex_file in sorted(EXERCISES_DIR.glob("*.js"), key=lambda p: p.name):
        if ex_file.name in ("registry.js", "helpers.js"):
            continue
        ex_text = ex_file.read_text(encoding="utf-8")
        if "./helpers.js?v=" in ex_text:
            ex_text = replace_query_version(ex_text, "./helpers.js", h_exercises_helpers)
            write_text_if_changed(ex_file, ex_text)
    h_exercises_registry = compute_exercises_registry_hash(EXERCISES_DIR)

    # Layer 1: direct consumers of leaves
    h_styles = stamp_file(
        "styles.css",
        [
            ("./topbar-atelier-light.webp", h_topbar_light),
            ("./banner-atelier-light.webp", h_banner_light),
            ("./topbar-atelier-dark.webp", h_topbar_dark),
            ("./banner-atelier-dark.webp", h_banner_dark),
        ],
    )
    h_player = stamp_file("player.js", [("./random_inputs.js", h_random_inputs)])
    h_manifest_js = stamp_file("manifest.js", [("site/manifest.min.json", h_manifest_json)])
    h_algo_manifest_js = stamp_file(
        "algo_manifest.js",
        [
            ("site/algorithms.json", h_algo_json),
            ("./state.js", h_state),
        ],
    )
    h_theme = stamp_file("theme.js", [("./state.js", h_state)])
    h_sidebar = stamp_file("sidebar.js", [("./state.js", h_state)])
    h_markdown = stamp_file("markdown.js", [("./state.js", h_state)])

    # Layer 2: filters.js & algo_sidebar.js
    h_filters = stamp_file(
        "filters.js",
        [
            ("./families.js", h_families),
            ("./sidebar.js", h_sidebar),
            ("./state.js", h_state),
        ],
    )
    h_algo_sidebar = stamp_file(
        "algo_sidebar.js",
        [
            ("./algo_manifest.js", h_algo_manifest_js),
            ("./families.js", h_families),
            ("./sidebar.js", h_sidebar),
            ("./state.js", h_state),
        ],
    )

    # Layer 3: overview.js
    h_overview = stamp_file(
        "overview.js",
        [
            ("./algo_manifest.js", h_algo_manifest_js),
            ("./families.js", h_families),
            ("./filters.js", h_filters),
            ("./sidebar.js", h_sidebar),
            ("./state.js", h_state),
        ],
    )

    # Layer 4: problem_view.js & algo_view.js
    h_problem_view = stamp_file(
        "problem_view.js",
        [
            ("../demos/registry.js", h_registry),
            ("./algo_manifest.js", h_algo_manifest_js),
            ("./families.js", h_families),
            ("./filters.js", h_filters),
            ("./markdown.js", h_markdown),
            ("./overview.js", h_overview),
            ("./player.js", h_player),
            ("./sidebar.js", h_sidebar),
            ("./state.js", h_state),
        ],
    )
    h_algo_exercises_view = stamp_file(
        "algo_exercises_view.js",
        [
            ("./algo_manifest.js", h_algo_manifest_js),
            ("./algo_sidebar.js", h_algo_sidebar),
            ("./exercises/helpers.js", h_exercises_helpers),
            ("./exercises/registry.js", h_exercises_registry),
            ("./families.js", h_families),
            ("./sidebar.js", h_sidebar),
            ("./state.js", h_state),
        ],
    )
    h_algo_view = stamp_file(
        "algo_view.js",
        [
            ("./algo_manifest.js", h_algo_manifest_js),
            ("./algo_sidebar.js", h_algo_sidebar),
            ("./exercises/registry.js", h_exercises_registry),
            ("./families.js", h_families),
            ("./filters.js", h_filters),
            ("./markdown.js", h_markdown),
            ("./overview.js", h_overview),
            ("./sidebar.js", h_sidebar),
            ("./state.js", h_state),
        ],
    )

    # Layer 5: app.js
    h_app = stamp_file(
        "app.js",
        [
            ("./algo_exercises_view.js", h_algo_exercises_view),
            ("./algo_manifest.js", h_algo_manifest_js),
            ("./algo_sidebar.js", h_algo_sidebar),
            ("./algo_view.js", h_algo_view),
            ("./filters.js", h_filters),
            ("./manifest.js", h_manifest_js),
            ("./overview.js", h_overview),
            ("./problem_view.js", h_problem_view),
            ("./router.js", h_router),
            ("./sidebar.js", h_sidebar),
            ("./state.js", h_state),
            ("./theme.js", h_theme),
        ],
    )

    # Layer 6: index.html (depends on styles, atelier_svg, app, plus SEO meta & prerendered overview)
    index_text = INDEX_HTML_PATH.read_text(encoding="utf-8")
    index_text = replace_query_version(index_text, "site/favicon.svg", h_favicon)
    index_text = replace_query_version(index_text, "site/styles.css", h_styles)
    index_text = replace_query_version(index_text, "./site/atelier_svg.js", h_atelier_svg)
    index_text = replace_query_version(index_text, "site/app.js", h_app)
    index_text = replace_marker_block(index_text, "SEO_META", build_seo_meta_html(len(solved), demo_count, topic_count))
    index_text = replace_marker_block(
        index_text,
        "PRERENDER",
        build_prerender_overview_html(solved, demo_count, topic_count, authored_algo_count),
    )
    write_text_if_changed(INDEX_HTML_PATH, index_text)

    verify_local_asset_hashes(
        expected_registry_hash=h_registry,
        expected_exercises_registry_hash=h_exercises_registry,
    )

    return {
        "favicon": h_favicon,
        "styles": h_styles,
        "app": h_app,
        "problem_view": h_problem_view,
        "algo_view": h_algo_view,
        "algo_exercises_view": h_algo_exercises_view,
        "algo_sidebar": h_algo_sidebar,
        "algo_manifest_js": h_algo_manifest_js,
        "overview": h_overview,
        "filters": h_filters,
        "markdown": h_markdown,
        "sidebar": h_sidebar,
        "theme": h_theme,
        "manifest_js": h_manifest_js,
        "router": h_router,
        "state": h_state,
        "player": h_player,
        "registry": h_registry,
        "exercises_helpers": h_exercises_helpers,
        "exercises_registry": h_exercises_registry,
        "families": h_families,
        "random_inputs": h_random_inputs,
        "atelier_svg": h_atelier_svg,
        "manifest": h_manifest_json,
        "algorithms": h_algo_json,
    }


def main() -> None:
    """Generate manifests, static SEO pages, sitemap, prerendered overview, and content hashes."""
    manifest, meta_by_id = build_index_with_meta()
    full_bytes = json.dumps(manifest, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    if not MANIFEST_FULL_PATH.is_file() or MANIFEST_FULL_PATH.read_bytes() != full_bytes:
        MANIFEST_FULL_PATH.parent.mkdir(parents=True, exist_ok=True)
        MANIFEST_FULL_PATH.write_bytes(full_bytes)

    compact = build_compact_manifest(manifest)
    compact_bytes = json.dumps(compact, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    if not MANIFEST_COMPACT_PATH.is_file() or MANIFEST_COMPACT_PATH.read_bytes() != compact_bytes:
        MANIFEST_COMPACT_PATH.write_bytes(compact_bytes)

    algo_manifest, lint_warnings, bodies_by_slug, families_list = build_algorithms_manifest(manifest)
    algo_bytes = json.dumps(algo_manifest, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    if not ALGO_MANIFEST_PATH.is_file() or ALGO_MANIFEST_PATH.read_bytes() != algo_bytes:
        ALGO_MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
        ALGO_MANIFEST_PATH.write_bytes(algo_bytes)

    solved = [p for p in manifest["problems"] if p["solved"]]
    exercise_slugs = discover_exercise_slugs(EXERCISES_DIR)
    removed_algos = generate_static_algo_pages(
        algo_manifest,
        bodies_by_slug,
        families_list,
        solved,
        exercise_slugs=exercise_slugs,
    )
    generate_static_pages_and_sitemap(manifest, meta_by_id, algo_manifest)
    hashes = stamp_assets_and_prerender(manifest, compact_bytes, algo_bytes, algo_manifest["counts"]["authored"])

    counts = manifest["counts"]
    ac = algo_manifest["counts"]
    print(
        f"Wrote {MANIFEST_FULL_PATH.relative_to(ROOT)} ({len(full_bytes):,} B), "
        f"{MANIFEST_COMPACT_PATH.relative_to(ROOT)} ({len(compact_bytes):,} B), & "
        f"{ALGO_MANIFEST_PATH.relative_to(ROOT)} ({len(algo_bytes):,} B): "
        f"total={counts['total']}, solved={counts['solved']}, "
        f"unsolved={counts['unsolved']}, tagged={counts['tagged']}, "
        f"demos={counts['demos']}, uniqueTags={len(counts['byTag'])}"
    )
    print(
        f"Algorithms: canonical={ac['canonical']}, tagsCovered={ac['tagsCovered']}, "
        f"authored={ac['authored']}, pending={ac['pending']}, removedStale={removed_algos}"
    )
    print(
        f"Generated {counts['solved']} static problem pages in site/p/<id>/index.html, "
        f"{ac['authored']} static guide pages in site/a/<slug>/index.html (+ site/a/index.html), "
        f"and site/sitemap.xml"
    )
    if lint_warnings:
        print(f"Independence lint warnings ({len(lint_warnings)}):")
        for w in lint_warnings:
            print(f"  [WARN] {w}")
    print("byBucket:", counts["byBucket"])
    print("byDifficulty:", counts["byDifficulty"])
    print("hashes:", hashes)


if __name__ == "__main__":
    main()
