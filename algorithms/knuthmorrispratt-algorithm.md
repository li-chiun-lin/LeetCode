---
title: Knuth–Morris–Pratt Algorithm
---

## Everyday Observation & Mental Model

Imagine searching for `"ababc"` inside a long string and matching `"abab"` before hitting `'d'` instead of `'c'`. A naive search throws everything away and backs up! **Knuth–Morris–Pratt (KMP)** notices that the ending `"ab"` of what we *already matched* is ALSO the beginning `"ab"` of the pattern — so the text pointer **never moves backward**!

KMP precomputes a **failure / LPS array** (`lps[i]` = length of the longest **proper prefix** of `pattern[0..i]` that also equals a **suffix** of `pattern[0..i]`).

## Before You Start

Read **String Matching** first. (Note: KMP's "prefix function" `lps` measures matching string borders — it is completely unrelated to numeric prefix sums!)

## Worked Trace

Build `lps` for `pattern = "ababc"`:

| `i` | `pattern[0..i]` | Longest proper prefix == suffix | `lps[i]` |
| --- | --- | --- | --- |
| `0` | `"a"` | `""` | `0` |
| `1` | `"ab"` | `""` | `0` |
| `2` | `"aba"` | `"a"` | `1` |
| `3` | `"abab"` | `"ab"` | `2` |
| `4` | `"ababc"` | `""` | `0` |

```mermaid
flowchart LR
    M["Mismatch after 'abab' (len=4)"] --> F["Fallback j = lps[3] = 2 ('ab')"] --> C["Keep text cursor moving forward!"]
```

## Counterexample: When It Breaks

Allowing a **full** prefix (`lps[i] == i + 1`) instead of a **proper** prefix causes `j = lps[j - 1]` to loop **forever** on mismatch! The `lps` table must always be strictly less than the prefix length (`lps[i] <= i`).

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <string>
#include <vector>

std::vector<std::size_t> build_lps(const std::string& pattern) {
    std::vector<std::size_t> lps(pattern.size(), 0);
    std::size_t len = 0;
    for (std::size_t i = 1; i < pattern.size(); ++i) {
        while (len > 0 && pattern[i] != pattern[len]) {
            len = lps[len - 1];
        }
        if (pattern[i] == pattern[len]) {
            ++len;
            lps[i] = len;
        }
    }
    return lps;
}

std::vector<std::size_t> kmp_search(const std::string& text, const std::string& pattern) {
    if (pattern.empty() || pattern.size() > text.size()) {
        return {};
    }
    auto lps = build_lps(pattern);
    std::vector<std::size_t> hits;
    std::size_t j = 0;
    for (std::size_t i = 0; i < text.size(); ++i) {
        while (j > 0 && text[i] != pattern[j]) {
            j = lps[j - 1];
        }
        if (text[i] == pattern[j]) {
            ++j;
            if (j == pattern.size()) {
                hits.push_back(i + 1 - pattern.size());
                j = lps[j - 1]; // allow overlapping matches
            }
        }
    }
    return hits;
}
```

## Complexity Intuition

| Phase (`n = len(text)`, `m = len(pattern)`) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Build `lps` | $O(m)$ | $O(m)$ | `len` increases at most `m` times and strictly shrinks on each `while` step. |
| Search scan | $O(n)$ | $O(1)$ (plus output) | `i` never decrements; `j` drops at most as many times as it grew. |

## Common Beginner Pitfalls

- Resetting `j = 0` after a full match instead of `j = lps[j - 1]`, which misses overlapping matches (e.g., `"aba"` inside `"ababa"`).
- Resetting `len = 0` instead of `len = lps[len - 1]` inside the `while` loop (loses shorter valid borders!).
- Writing `i - pattern.size() + 1` in C++ with unsigned `size_t` before verifying match completion (`i + 1 >= pattern.size()`).

## Quick Self-Check

<details><summary>1. Why does KMP reset `j = lps[j - 1]` after finding a full match?</summary>
So the longest proper suffix of the matched pattern that matches its own prefix stays aligned, allowing overlapping matches like `"aba"` at indices `0` and `2` of `"ababa"`.
</details>

<details><summary>2. Why is KMP guaranteed $O(n + m)$ even though it has a `while` loop inside a `for` loop?</summary>
Each loop iteration increments `j` by at most `1`, while each `while` fallback strictly decreases `j >= 0`; therefore total fallbacks cannot exceed total increments!
</details>
