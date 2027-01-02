---
title: Longest Increasing Subsequence
---

## Everyday Observation & Mental Model

Imagine reading yearly record temperatures from a chart and picking the longest sequence of years that gets **strictly warmer** every step — you may skip cooler years in between, as long as you keep chronological order.

That longest strictly rising chain is a **Longest Increasing Subsequence (LIS)**. Two classic solutions showcase algorithmic growth beautifully:
1. Simple **Dynamic Programming** in $O(n^2)$: `dp[i]` = longest rising chain ending at index `i`.
2. **Patience-sorting tails + Binary Search** in $O(n \log n)$: `tails[k]` = smallest possible ending value of any strictly rising chain of length `k + 1`.

## Before You Start

Read **Dynamic Programming** and **Binary Search** first (especially `lower_bound`, finding the first entry `>= target`).

## Worked Trace

Trace `tails` on `[12, 5, 8, 3, 10, 7, 15]`:

| Value `x` | Action (`lower_bound` in `tails`) | `tails` afterward |
| --- | --- | --- |
| `12` | Append | `[12]` |
| `5` | Replace `12` (idx `0`) | `[5]` |
| `8` | Append | `[5, 8]` |
| `3` | Replace `5` (idx `0`) | `[3, 8]` |
| `10` | Append | `[3, 8, 10]` |
| `7` | Replace `8` (idx `1`) | `[3, 7, 10]` |
| `15` | Append | `[3, 7, 10, 15]` |

```mermaid
flowchart LR
    T["tails = [3, 7, 10, 15]"] --> L["Length = 4 (e.g., 5 -> 8 -> 10 -> 15)"]
```

Notice `tails` stays **strictly sorted**, allowing binary search! Its **length** (`4`) is exact, even though `tails` itself is not always a valid subsequence in original order!

## Counterexample: When It Breaks

Two subtle errors:
1. Printing `tails` directly as "the LIS" fails on `[5, 8, 1]`: `tails` ends up `[1, 8]`, which is **not** a subsequence of `[5, 8, 1]` (index of `1` came *after* `8`!). Track predecessor pointers if you need the actual subsequence.
2. Using `upper_bound` (`> x`) instead of `lower_bound` (`>= x`) breaks **strictly** increasing rules by turning `[4, 4]` into length `2` instead of `1`!

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <cstddef>
#include <vector>

// Strictly increasing LIS length in O(n log n) via tails + lower_bound.
std::size_t lis_length(const std::vector<int>& values) {
    std::vector<int> tails;
    for (int x : values) {
        auto it = std::lower_bound(tails.begin(), tails.end(), x);
        if (it == tails.end()) {
            tails.push_back(x);
        } else {
            *it = x;
        }
    }
    return tails.size();
}
```

## Complexity Intuition

| Method | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Quadratic DP | $O(n^2)$ | $O(n)$ | Each index `i` scans all earlier indices `j < i`. |
| Patience tails + binary search | $O(n \log n)$ | $O(n)$ | One `lower_bound` search per element on a sorted `tails` list. |

## Common Beginner Pitfalls

- Returning `tails` directly instead of `len(tails)` (only the length is guaranteed, not the sequence itself).
- Mixing up **strictly increasing** (`lower_bound` / `bisect_left`) with **non-decreasing** (`upper_bound` / `bisect_right`).
- Forgetting the empty-list case (returns `0` naturally here).

## Quick Self-Check

<details><summary>1. Why is replacing a larger tail with a smaller value `x` always safe?</summary>
A smaller ending value for a chain of the exact same length can only make it **easier** for future elements to extend that chain, never harder.
</details>

<details><summary>2. What changes if equal elements are allowed (non-decreasing subsequence)?</summary>
Replace `lower_bound` / `bisect_left` with `upper_bound` / `bisect_right` so equal values append after identical tails instead of overwriting them.
</details>
