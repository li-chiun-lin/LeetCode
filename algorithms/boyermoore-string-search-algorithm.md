---
title: Boyer–Moore String-Search Algorithm
---

## Everyday Observation & Mental Model

Imagine checking whether `"compass"` appears at position `0` of `"xxxxxxx..."`. Instead of matching left-to-right (`c`, `o`, ...), **Boyer–Moore** compares **right-to-left** starting at `'s'`. Seeing `'x'` — which never appears anywhere in `"compass"` — lets you **skip past all 7 characters in one giant jump**!

On large alphabets and real text, the **bad-character heuristic** (paired with the **good-suffix rule** for worst-case linear time) often inspects only a **fraction** of the characters in `text` (sublinear in practice!).

## Before You Start

Read **String Matching** first. Contrast with **Knuth–Morris–Pratt Algorithm** (which scans strictly left-to-right with guaranteed $O(n + m)$ worst case).

## Worked Trace

Trace **Boyer–Moore–Horspool** (the concise bad-character variant) searching `pattern = "needle"` (`m = 6`) in `text = "xxxxxxneedle"`:
- Skip table from the pattern's first `m - 1` characters: `'n': 5, 'e': 1, 'd': 2, 'l': 1` (default `6` for any other letter).
- At `pos = 0` (`"xxxxxx"`): compare rightmost character `text[5] = 'x'` vs `pattern[5] = 'e'` (mismatch!). Because `'x'` is absent, jump **`pos += 6`** straight to `pos = 6`!
- At `pos = 6` (`"needle"`): all 6 characters match right-to-left → **match at index `6`!**

```mermaid
flowchart LR
    T["text[0..5] = 'xxxxxx'"] -->|"mismatch on 'x' (absent!)"| J["Jump +6 straight to i=6 ('needle')!"]
```

## Counterexample: When It Breaks

Using **only** the bad-character rule on text `"aaaaaaaaaa"` and pattern `"baaaa"` shifts by only **`1`** on every single mismatch, degrading to **$O(n \cdot m)$** worst case! Full Boyer–Moore adds the **good-suffix rule** (and Galil's rule) to guarantee linear worst-case time even on repetitive alphabets.

## Standalone Reference Implementation

### C++

```cpp
#include <array>
#include <cstddef>
#include <string>
#include <vector>

// Boyer-Moore-Horspool (bad-character shift table): super fast in practice, O(n*m) worst case.
std::vector<std::size_t> bmh_search(const std::string& text, const std::string& pattern) {
    std::size_t n = text.size();
    std::size_t m = pattern.size();
    if (m == 0 || m > n) {
        return {};
    }
    std::array<std::size_t, 256> shift;
    shift.fill(m);
    for (std::size_t i = 0; i + 1 < m; ++i) {
        shift[static_cast<unsigned char>(pattern[i])] = m - 1 - i;
    }

    std::vector<std::size_t> hits;
    std::size_t pos = 0;
    while (pos + m <= n) {
        std::size_t j = m;
        while (j > 0 && text[pos + j - 1] == pattern[j - 1]) {
            --j;
        }
        if (j == 0) {
            hits.push_back(pos);
        }
        pos += shift[static_cast<unsigned char>(text[pos + m - 1])];
    }
    return hits;
}
```

## Complexity Intuition

| Variant | Average Time | Worst-Case Time | Extra Space | Why |
| --- | --- | --- | --- | --- |
| Boyer–Moore–Horspool (above) | $O(n / m)$ on rich alphabets | $O(n \cdot m)$ | $O(\lvert\Sigma\rvert)$ | Skips up to `m` characters per mismatch. |
| Full Boyer–Moore + good-suffix + Galil | $O(n / m)$ | $O(n + m)$ | $O(m + \lvert\Sigma\rvert)$ | Good-suffix guarantees progress even on `"aaaa..."`. |

## Common Beginner Pitfalls

- Including the **last** character (`i == m - 1`) in Horspool's shift table — setting `shift[pattern[m - 1]] = 0` causes an **infinite loop**! Always build for `0 <= i < m - 1`.
- Casting signed `char` directly to array index in C++ (use `unsigned char`).
- Confusing the simple Horspool variant with full Boyer–Moore's linear worst-case guarantee.

## Quick Self-Check

<details><summary>1. Why must the shift table loop stop at `m - 2` (excluding `pattern[m - 1]`)?</summary>
Otherwise `shift[pattern[m - 1]]` would be `0`, so matching the final character before mismatching earlier would shift by `0` and loop forever.
</details>

<details><summary>2. Why can Boyer–Moore scan *faster* than $O(n)$ on typical English text?</summary>
Mismatches on letters absent from the pattern jump straight past `m` characters without ever inspecting the intermediate letters.
</details>
