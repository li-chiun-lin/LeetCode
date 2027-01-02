---
title: Binary Search
---

## Everyday Observation & Mental Model

Imagine looking up the word `"maple"` inside a thick printed dictionary. You do not read page 1, page 2, page 3... You flip open near the middle, see `"light"`, realize `"maple"` must live in the **second half**, and ignore the entire first half forever. Each flip cuts the remaining pages roughly in two.

Even a million-entry sorted catalog needs at most $\lceil \log_2(1{,}000{,}000) \rceil = 20$ checks!

## Before You Start

Read **Array** and **Sorting** first. Binary search requires **random access** (jumping straight to `mid`) and a **monotonic** condition (either sorted values, or a yes/no predicate that switches from `false` to `true` exactly once).

## Worked Trace

Search for `target = 23` inside sorted array `[4, 9, 15, 23, 31, 42, 58]` using inclusive bounds `[lo, hi]`:

| Step | `lo` | `hi` | `mid` | `values[mid]` | Action |
| --- | --- | --- | --- | --- | --- |
| 1 | `0` | `6` | `3` | `23` | Exact match → return `3` |

Now search for `target = 42` in the same array:

| Step | `lo` | `hi` | `mid` | `values[mid]` | Action |
| --- | --- | --- | --- | --- | --- |
| 1 | `0` | `6` | `3` | `23` | `23 < 42` → discard left half (`lo = 4`) |
| 2 | `4` | `6` | `5` | `42` | Exact match → return `5` |

```mermaid
flowchart LR
    R["[4, 9, 15, 23, 31, 42, 58] mid=23"] -->|"23 < 42"| R2["[31, 42, 58] mid=42 -> Found idx 5"]
```

For duplicate keys, a **lower-bound** search returns the **first** index where `values[i] >= target`, keeping `hi = mid` instead of stopping on the first match encountered.

## Counterexample: When It Breaks

Running binary search on an **unsorted** list `[19, 3, 27, 8, 12]` looking for `3`: `mid = 2` holds `27 > 3`, which works once, yet on `[19, 27, 3, 8, 12]` looking for `27`, `mid = 2` holds `3 < 27`, so the search discards the left half and **misses `27` completely**. Without sorted/monotonic order, discarding half is invalid.

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <optional>
#include <vector>

std::optional<std::size_t> binary_search_exact(const std::vector<int>& sorted_vals, int target) {
    std::size_t lo = 0;
    std::size_t hi = sorted_vals.size(); // half-open [lo, hi)
    while (lo < hi) {
        std::size_t mid = lo + (hi - lo) / 2;
        if (sorted_vals[mid] == target) {
            return mid;
        }
        if (sorted_vals[mid] < target) {
            lo = mid + 1;
        } else {
            hi = mid;
        }
    }
    return std::nullopt;
}

// First index i in [0, n] such that sorted_vals[i] >= target
std::size_t lower_bound_index(const std::vector<int>& sorted_vals, int target) {
    std::size_t lo = 0;
    std::size_t hi = sorted_vals.size();
    while (lo < hi) {
        std::size_t mid = lo + (hi - lo) / 2;
        if (sorted_vals[mid] < target) {
            lo = mid + 1;
        } else {
            hi = mid;
        }
    }
    return lo;
}
```

## Complexity Intuition

| Measure | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Exact / lower-bound search | $O(\log n)$ | $O(1)$ | Every step halves the remaining interval length `hi - lo`. |

Notice the half-open interval `[lo, hi)` never underflows `std::size_t` even when `sorted_vals` is empty (`lo = 0, hi = 0`), and `lo + (hi - lo) / 2` avoids signed integer overflow in fixed-width languages.

## Common Beginner Pitfalls

- Infinite loops when `hi - lo == 1` and neither bound strictly shrinks (half-open `[lo, hi)` with `lo = mid + 1` and `hi = mid` guarantees progress because `lo <= mid < hi`).
- Using `(lo + hi) / 2` in C++/Java where large indices could overflow.
- Mixing up inclusive `[lo, hi]` with half-open `[lo, hi)` boundary rules mid-function.

## Quick Self-Check

<details><summary>1. Why does `lo = mid + 1` and `hi = mid` always terminate for half-open `[lo, hi)`?</summary>
Whenever `lo < hi`, integer division gives `lo <= mid < hi`. Setting `lo = mid + 1` strictly increases `lo`, and setting `hi = mid` strictly decreases `hi`, so `hi - lo` shrinks every iteration.
</details>

<details><summary>2. What does `lower_bound_index([2, 4, 4, 4, 9], 4)` return?</summary>
It returns `1` — the first index whose value is at least `4` (even when `4` appears multiple times).
</details>
