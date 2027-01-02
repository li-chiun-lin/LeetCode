---
title: String
---

## Everyday Observation & Mental Model

Think of a string as a strip of letter tiles laid side by side — much like an **Array** of characters. You can read the tile at position `3`, measure the strip's length, or slide a magnifying glass across consecutive tiles (a **substring**).

One subtle twist surprises many beginners: in languages like Python (and Java/JavaScript), strings are **immutable** — once created, you cannot swap a single tile in place. You must build a new strip instead. In C++, `std::string` is mutable, though building repeatedly at the front is still slow.

## Before You Start

Read **Array** first so indexing, contiguous storage, and zero-based bounds (`0` to `n - 1`) already feel comfortable.

## Worked Trace

Suppose you want to normalize a noisy title tag `"  Sun_Beam  "` into lowercase letters with spaces trimmed and underscores turned into hyphens.

| Stage | Current string | Action |
| --- | --- | --- |
| Start | `"  Sun_Beam  "` | Raw input (length 12) |
| Trim ends | `"Sun_Beam"` | Drop leading and trailing spaces |
| Lowercase & replace | `"sun-beam"` | Map `'S'->'s'`, `'_'->'-'`, `'B'->'b'` |

```mermaid
flowchart LR
    S0["'  Sun_Beam  '"] --> S1["Trim spaces: 'Sun_Beam'"]
    S1 --> S2["Lowercase + '-': 'sun-beam'"]
```

Notice the difference between a **substring** (contiguous slice like `"sun-b"`) and a **subsequence** (same order, gaps allowed, like `"sbm"`). Mixing those two words up is a frequent source of bugs.

## Counterexample: When It Breaks

Building a long string in Python or C++ by doing `result = result + ch` inside a loop of length $n$ when immutability (or reallocation without reserve) copies the whole string each time turns a simple loop into $1 + 2 + \dots + n = O(n^2)$ work. Collecting pieces into a list/buffer and joining once at the end restores $O(n)$ time.

## Standalone Reference Implementation

### C++

```cpp
#include <cctype>
#include <string>

std::string normalize_label(const std::string& raw) {
    std::size_t start = 0;
    while (start < raw.size() && std::isspace(static_cast<unsigned char>(raw[start]))) {
        ++start;
    }
    std::size_t end = raw.size();
    while (end > start && std::isspace(static_cast<unsigned char>(raw[end - 1]))) {
        --end;
    }
    std::string out;
    out.reserve(end - start);
    for (std::size_t i = start; i < end; ++i) {
        unsigned char ch = static_cast<unsigned char>(raw[i]);
        out.push_back(ch == '_' ? '-' : static_cast<char>(std::tolower(ch)));
    }
    return out;
}
```

## Complexity Intuition

| Operation | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Read character at index `i` | $O(1)$ | $O(1)$ | Fixed-width byte/code-unit indexing (note: UTF-8 multi-byte characters differ from byte indices). |
| Build normalized string via buffer + join | $O(n)$ | $O(n)$ | Each character is appended once into a resizable buffer. |
| Repeated immutable concatenation | $O(n^2)$ | $O(n)$ | Each `+` copies the entire prefix built so far. |

## Common Beginner Pitfalls

- Confusing **substring** (must be contiguous) with **subsequence** (may skip characters).
- Calling `std::tolower` in C++ directly on a signed `char` (casting to `unsigned char` avoids undefined behavior for non-ASCII bytes).
- Assuming one character always equals one byte when handling Unicode text (emoji or accented letters can span multiple bytes).

## Quick Self-Check

<details><summary>1. Why is `"".join(parts)` faster than `out += ch` in immutable-string languages?</summary>
Appending to a mutable list takes amortized $O(1)$ per character and `join` allocates the exact final string once, keeping total work $O(n)$ instead of repeatedly copying prefixes.
</details>

<details><summary>2. Is `"nbe"` a substring or a subsequence of `"sun-beam"`?</summary>
It is a **subsequence** — the letters appear in order, but `'-'` sits between `'n'` and `'b'`, so it is not contiguous.
</details>
