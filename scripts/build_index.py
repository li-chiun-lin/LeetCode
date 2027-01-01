"""Build site manifests, static SEO problem pages, sitemap, and asset hashes."""

from __future__ import annotations

import hashlib
import html
import json
import re
import shutil
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE_DIR = ROOT / "site"
DEMOS_DIR = ROOT / "demos"
TAG_LABELS_PATH = Path(__file__).resolve().parent / "tag_labels.json"
MANIFEST_FULL_PATH = SITE_DIR / "problems.json"
MANIFEST_COMPACT_PATH = SITE_DIR / "manifest.min.json"
STATIC_PAGES_DIR = SITE_DIR / "p"
SITEMAP_PATH = SITE_DIR / "sitemap.xml"
INDEX_HTML_PATH = ROOT / "index.html"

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


def build_prerender_overview_html(solved: list[dict], demo_count: int, topic_count: int) -> str:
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
            f'        <div class="result-count"><a href="site/p/">Open full crawlable directory ({len(solved):,} problems)</a></div>',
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
.badge-viz{color:var(--teal);border-color:var(--teal);background:transparent}
.cta{display:inline-block;margin-top:8px;padding:10px 18px;border-radius:8px;background:var(--accent);color:var(--bg);font-weight:600}
.cta:hover{text-decoration:none;opacity:.92}
.desc p{margin:0 0 12px;color:var(--text)}
.desc p:last-child{margin-bottom:0}
.pager{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;font-size:.92rem}
.bucket-nav{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0 0}
.bucket-nav a{padding:5px 12px;border:1px solid var(--border);border-radius:999px;font-size:.85rem}
.dir-list{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:8px}
.dir-list a{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--text);font-size:.9rem}
.dir-list a:hover{border-color:var(--brass);text-decoration:none}
.dir-title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.foot{font-size:.82rem;color:var(--muted);text-align:center;margin-top:24px}
""".strip()


def generate_static_pages_and_sitemap(manifest: dict, meta_by_id: dict[int, dict]) -> None:
    """Emit self-contained solved problem pages under site/p/<id>/, directory site/p/index.html, and site/sitemap.xml."""
    solved = [p for p in manifest["problems"] if p["solved"]]
    expected_ids = {str(p["id"]) for p in solved}
    STATIC_PAGES_DIR.mkdir(parents=True, exist_ok=True)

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


def stamp_assets_and_prerender(manifest: dict, compact_bytes: bytes) -> dict[str, str]:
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
    h_registry = compute_registry_hash()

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
    h_theme = stamp_file("theme.js", [("./state.js", h_state)])
    h_sidebar = stamp_file("sidebar.js", [("./state.js", h_state)])
    h_markdown = stamp_file("markdown.js", [("./state.js", h_state)])

    # Layer 2: filters.js
    h_filters = stamp_file(
        "filters.js",
        [
            ("./families.js", h_families),
            ("./sidebar.js", h_sidebar),
            ("./state.js", h_state),
        ],
    )

    # Layer 3: overview.js
    h_overview = stamp_file(
        "overview.js",
        [
            ("./families.js", h_families),
            ("./filters.js", h_filters),
            ("./sidebar.js", h_sidebar),
            ("./state.js", h_state),
        ],
    )

    # Layer 4: problem_view.js
    h_problem_view = stamp_file(
        "problem_view.js",
        [
            ("../demos/registry.js", h_registry),
            ("./families.js", h_families),
            ("./filters.js", h_filters),
            ("./markdown.js", h_markdown),
            ("./overview.js", h_overview),
            ("./player.js", h_player),
            ("./sidebar.js", h_sidebar),
            ("./state.js", h_state),
        ],
    )

    # Layer 5: app.js
    h_app = stamp_file(
        "app.js",
        [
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
    index_text = replace_marker_block(index_text, "PRERENDER", build_prerender_overview_html(solved, demo_count, topic_count))
    write_text_if_changed(INDEX_HTML_PATH, index_text)

    return {
        "favicon": h_favicon,
        "styles": h_styles,
        "app": h_app,
        "problem_view": h_problem_view,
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
        "families": h_families,
        "random_inputs": h_random_inputs,
        "atelier_svg": h_atelier_svg,
        "manifest": h_manifest_json,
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

    generate_static_pages_and_sitemap(manifest, meta_by_id)
    hashes = stamp_assets_and_prerender(manifest, compact_bytes)

    counts = manifest["counts"]
    print(
        f"Wrote {MANIFEST_FULL_PATH.relative_to(ROOT)} ({len(full_bytes):,} B) & "
        f"{MANIFEST_COMPACT_PATH.relative_to(ROOT)} ({len(compact_bytes):,} B): "
        f"total={counts['total']}, solved={counts['solved']}, "
        f"unsolved={counts['unsolved']}, tagged={counts['tagged']}, "
        f"demos={counts['demos']}, uniqueTags={len(counts['byTag'])}"
    )
    print(f"Generated {counts['solved']} static pages in site/p/<id>/index.html, site/p/index.html, and site/sitemap.xml")
    print("byBucket:", counts["byBucket"])
    print("byDifficulty:", counts["byDifficulty"])
    print("hashes:", hashes)


if __name__ == "__main__":
    main()
