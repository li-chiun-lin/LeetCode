---
title: Longest Common Subsequence
---

## Everyday Observation & Mental Model

Imagine comparing two drafts of a playlist or two DNA strands. You want to measure how many items appear in the **same relative order** in both lists, even if extra items were inserted in between (so matched items need **not** be adjacent!).

That shared ordered chain is a **Longest Common Subsequence (LCS)**. It is the classic building block behind text diff tools (`git diff`) and sequence alignment.

## Before You Start

Read **Dynamic Programming** and **Matrix** first (the state table is a 2D grid comparing prefixes of both sequences). Read **String** to keep **subsequence** (gaps allowed) distinct from **substring** (contiguous).

## Worked Trace

Find the LCS length of `A = "STONE"` and `B = "TONES"`:
- Let `dp[i][j]` = LCS length of `A[:i]` and `B[:j]`.
- If `A[i - 1] == B[j - 1]`: extend diagonal match `dp[i - 1][j - 1] + 1`.
- Otherwise: skip one character from either side `max(dp[i - 1][j], dp[i][j - 1])`.

| `A \ B` | `""` | `T` | `O` | `N` | `E` | `S` |
| --- | --- | --- | --- | --- | --- | --- |
| `""` | `0` | `0` | `0` | `0` | `0` | `0` |
| `S` | `0` | `0` | `0` | `0` | `0` | `1` |
| `T` | `0` | `1` | `1` | `1` | `1` | `1` |
| `O` | `0` | `1` | `2` | `2` | `2` | `2` |
| `N` | `0` | `1` | `2` | `3` | `3` | `3` |
| `E` | `0` | `1` | `2` | `3` | **`4`** | `4` |

```mermaid
flowchart LR
    M["dp[i-1][j-1] + 1 (chars match)"] --> C["dp[i][j]"]
    U["dp[i-1][j] (skip A[i-1])"] -. "max" .-> C
    L["dp[i][j-1] (skip B[j-1])"] -. "max" .-> C
```

Result: length **`4`** (`"TONE"`).

## Counterexample: When It Breaks

Trying to match characters **greedily** from left to right fails! Comparing `"ABX"` and `"XAB"`: greedily locking `'A'` works once (`"AB"` = 2), yet comparing `"ZABC"` and `"ABCZ"` by greedily picking `'Z'` immediately jumps to the end of `"ABCZ"`, producing only `"Z"` (length `1`) instead of `"ABC"` (length `3`)! DP compares both skipping choices fairly.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <cstddef>
#include <string>
#include <vector>

std::size_t lcs_length(const std::string& a, const std::string& b) {
    std::size_t m = a.size();
    std::size_t n = b.size();
    std::vector<std::size_t> prev(n + 1, 0);
    std::vector<std::size_t> curr(n + 1, 0);

    for (std::size_t i = 1; i <= m; ++i) {
        curr[0] = 0;
        for (std::size_t j = 1; j <= n; ++j) {
            if (a[i - 1] == b[j - 1]) {
                curr[j] = prev[j - 1] + 1;
            } else {
                curr[j] = std::max(prev[j], curr[j - 1]);
            }
        }
        prev.swap(curr);
    }
    return prev[n];
}
```

## Complexity Intuition

| Variant (`m = len(a)`, `n = len(b)`) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Rolling two-row DP (above) | $O(m \cdot n)$ | $O(n)$ | Each row depends only on the immediately preceding row. |
| Full 2D DP (for backtracking the actual string) | $O(m \cdot n)$ | $O(m \cdot n)$ | Keeps all cells so you can walk back from `(m, n)` to `(0, 0)`. |

## Common Beginner Pitfalls

- Confusing **subsequence** (`dp[i][j] = max(dp[i-1][j], dp[i][j-1])` on mismatch) with **common substring** (resets to `0` on mismatch!).
- Overwriting `prev[j]` before saving `prev[j - 1]` when attempting a single-row optimization without a `diag` variable.
- Passing `prev, curr = curr, prev` without resetting `curr[0] = 0` (explicitly reset here for clarity).

## Quick Self-Check

<details><summary>1. On a mismatch, why do we take `max(dp[i - 1][j], dp[i][j - 1])` instead of `0`?</summary>
Because subsequences allow gaps, dropping a mismatched character from either `A` or `B` keeps any earlier matched characters intact.
</details>

<details><summary>2. What is the space cost if you also need to reconstruct the actual LCS string?</summary>
$O(m \cdot n)$ for the full 2D table (so you can follow diagonals/max neighbors back from `(m, n)` to `(0, 0)`).
</details>
