---
title: String Matching
---

## Everyday Observation & Mental Model

Imagine hitting `Ctrl+F` in a book to locate every appearance of the word `"maple"`. A naive search aligns `"maple"` at position `0`, compares letter by letter, shifts right by `1`, and forgets **everything** it just read!

**String Matching** studies how to reuse information from partial matches or fingerprints so locating a length-`m` **pattern** inside a length-`n` **text** runs in **$O(n + m)$** instead of $O(n \cdot m)$!

## Before You Start

Read **String** first. Specialized linear-time techniques in this shelf include **Knuth–Morris–Pratt Algorithm**, **Z Algorithm**, **Boyer–Moore String-Search Algorithm**, **Rolling Hash**, and **Aho–Corasick Algorithm** (multiple patterns at once).

## Worked Trace

Trace naive matching of pattern `"aba"` inside text `"ababa"` (highlighting overlapping hits!):
- Start `0`: `"aba"` vs `"aba"` → **match at `0`**!
- Start `1`: `"bab"` vs `"aba"` → mismatch at `'b' != 'a'`.
- Start `2`: `"aba"` vs `"aba"` → **match at `2`**!

```mermaid
flowchart LR
    T["Text: a b a b a"] --> M0["Match at idx 0: [aba]ba"]
    T --> M2["Match at idx 2: ab[aba]"]
```

Matches: **`[0, 2]`** (notice overlaps count when shifting by `1`!).

## Counterexample: When It Breaks

Running naive matching on text `"aaaa...ab"` (length `n`) and pattern `"aa...ab"` (length `m`) matches `m - 1` characters before failing on the very last letter `'b'`, repeating that wasted work at nearly every start index → **`O(n * m)` worst-case runtime**!

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <string>
#include <vector>

// Returns all 0-based starting indices of pattern inside text (naive baseline).
std::vector<std::size_t> find_all_naive(const std::string& text, const std::string& pattern) {
    if (pattern.empty() || pattern.size() > text.size()) {
        return {};
    }
    std::vector<std::size_t> hits;
    for (std::size_t i = 0; i + pattern.size() <= text.size(); ++i) {
        std::size_t j = 0;
        while (j < pattern.size() && text[i + j] == pattern[j]) {
            ++j;
        }
        if (j == pattern.size()) {
            hits.push_back(i);
        }
    }
    return hits;
}
```

## Complexity Intuition

| Algorithm (`n = len(text)`, `m = len(pattern)`) | Worst-Case Time | Extra Space | Why |
| --- | --- | --- | --- |
| Naive matching (above) | $O(n \cdot m)$ | $O(1)$ (plus output) | May re-scan `m - 1` matching letters at every shift. |
| KMP / Z Algorithm | $O(n + m)$ | $O(m)$ / $O(n + m)$ | Never backs up in `text`. |
| Rolling Hash | $O(n + m)$ expected | $O(1)$ | Slides hash fingerprint in $O(1)$ (verify collisions if exactness is mandatory). |

## Common Beginner Pitfalls

- Writing `i <= text.size() - pattern.size()` in C++ without first checking `pattern.size() <= text.size()` (unsigned underflow!).
- Skipping overlapping matches by jumping `i += len(pattern)` when overlapping occurrences count.
- Returning `0` instead of `[]` for an empty pattern without stating the convention explicitly.

## Quick Self-Check

<details><summary>1. Why does naive matching perform poorly on `"aaaa...ab"` vs `"aaa...ab"`?</summary>
Every shift compares nearly the entire pattern before mismatching on `'b'`, discarding all prefix knowledge and re-reading the same `'a'` characters repeatedly.
</details>

<details><summary>2. How many matches does `"aa"` have inside `"aaaa"` when overlaps are allowed?</summary>
`3` matches — at starting indices `0`, `1`, and `2`.
</details>
