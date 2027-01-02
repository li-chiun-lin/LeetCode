---
title: Lyndon Factorization
---

## Everyday Observation & Mental Model

A non-empty string `w` is called a **Lyndon word** if it is strictly smaller alphabetically than **every non-trivial cyclic rotation** of itself (for example, `"ab"`, `"aab"`, `"a"`, NOT `"aba"` because `"aab" < "aba"`, and NOT `"aa"` because rotating gives `"aa"` equal, not strictly smaller).

The **Chen–Fox–Lyndon Theorem** guarantees every string splits **uniquely** into a non-increasing sequence of Lyndon words: `s = w1 + w2 + ... + wk` with `w1 >= w2 >= ... >= wk`. **Duval's Algorithm** finds that exact split in **$O(n)$ time and $O(1)$ extra space**!

## Before You Start

Read **String** first. Pair with **Lexicographically Minimal String Rotation** (Duval's algorithm solves that too by running on `s + s`!).

## Worked Trace

Factor `s = "bbabaa"` using Duval's pointers (`i` = start of current group, `j` = candidate base, `k` = advancing reader):
- Starts at `i = 0 ("b")`, sees `'b' == 'b'` (repeats period `k - j = 1`), then `'a' < 'b'` → emits `"b"`, `"b"`.
- From `i = 2 ("abaa")`: `"ab"` keeps `j` cycling, `'a' < 'b'` breaks → emits `"ab"`.
- From `i = 4 ("aa")`: emits `"a"`, `"a"`.
Result: **`["b", "b", "ab", "a", "a"]`** (check: `"b" >= "b" >= "ab" >= "a" >= "a"`!).

```mermaid
flowchart LR
    S["'bbabaa'"] --> F["['b', 'b', 'ab', 'a', 'a'] (each Lyndon, non-increasing!)"]
```

## Counterexample: When It Breaks

Stopping the emission loop at `i += k - j` only **once** (with `if` instead of `while i <= j`) fails when a Lyndon word repeats multiple times! On `"ababac"`, `"ab"` repeats **twice** before `'a' < 'b'` breaks, so the `while i <= j` loop emits **both** `"ab"` copies!

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <string>
#include <vector>

// Duval's algorithm: O(n) time, O(1) working space (excluding output vector).
std::vector<std::string> lyndon_factorization(const std::string& s) {
    std::size_t n = s.size();
    std::vector<std::string> factors;
    std::size_t i = 0;
    while (i < n) {
        std::size_t j = i;
        std::size_t k = i + 1;
        while (k < n && s[j] <= s[k]) {
            if (s[j] < s[k]) {
                j = i;
            } else {
                ++j;
            }
            ++k;
        }
        std::size_t period = k - j;
        while (i <= j) {
            factors.push_back(s.substr(i, period));
            i += period;
        }
    }
    return factors;
}
```

## Complexity Intuition

| Operation (`n = len(s)`) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Duval's algorithm | $O(n)$ | $O(1)$ working (+ $O(n)$ output) | Every outer step advances `i` and total comparisons are bounded by `2n`. |

## Common Beginner Pitfalls

- Replacing `while i <= j` with `if` (drops repeated identical Lyndon factors like `"ab", "ab"`).
- Allowing `w` equal to its rotation (`"aa"`) to count as one single Lyndon word (it splits into `["a", "a"]`!).
- Thinking `j = i` happens on `s[j] == s[k]` instead of strictly `s[j] < s[k]`.

## Quick Self-Check

<details><summary>1. What is the Lyndon factorization of `"aaaa"`?</summary>
`["a", "a", "a", "a"]`, because `"a"` is strictly smaller than all its (zero) non-trivial rotations, whereas `"aa"` equals its own rotation.
</details>

<details><summary>2. What does `period = k - j` represent when the inner `while` loop stops?</summary>
The exact length of the repeating Lyndon word forming the prefix `s[i .. k - 1]`.
</details>
