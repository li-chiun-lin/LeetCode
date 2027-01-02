---
title: 0-1 Knapsack
---

## Everyday Observation & Mental Model

Think of packing unique museum artifacts into a crate with fixed weight capacity `W`. Each artifact is one-of-a-kind: you either pack it (**`1`**) or leave it behind (**`0`**) — never pack two copies and never saw an artifact in half.

**0-1 Knapsack** is the foundational **Knapsack Problem** variant where each item is processed once, choosing `max(skip item, take item)`.

## Before You Start

Read **Knapsack Problem** and **Dynamic Programming** first.

## Worked Trace

Crate capacity `W = 5`, items `(weight, value)`: `(2, 3)`, `(3, 4)`, `(4, 5)`:

Using a 1D rolling array `dp[0..5]`, loop capacity **`w` from `W` down to `weight`** so `dp[w - weight]` still holds the previous row (before the current item was available!):

| After item | `dp[0]` | `dp[1]` | `dp[2]` | `dp[3]` | `dp[4]` | `dp[5]` |
| --- | --- | --- | --- | --- | --- | --- |
| Start | `0` | `0` | `0` | `0` | `0` | `0` |
| `(2, 3)` | `0` | `0` | `3` | `3` | `3` | `3` |
| `(3, 4)` | `0` | `0` | `3` | `4` | `4` | `7` |
| `(4, 5)` | `0` | `0` | `3` | `4` | `5` | `7` |

```mermaid
flowchart LR
    R["Previous row: dp[w - weight]"] --> U["Update w from W DOWN to weight"]
    U --> N["Guarantees each item used at most ONCE"]
```

Maximum value for `W = 5`: **`7`** (items `(2, 3)` + `(3, 4)`).

## Counterexample: When It Breaks

Change the inner loop direction from **backward** (`5 -> 2`) to **forward** (`2 -> 5`) on item `(2, 3)` alone: `dp[2]` becomes `3`, then `dp[4]` reads the *already-updated* `dp[2]` and becomes `6` — accidentally packing item `(2, 3)` **twice**! Forward iteration turns 0-1 knapsack into **Complete Knapsack**.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <cstddef>
#include <vector>

struct Artifact {
    int weight;
    long long value;
};

// Space-optimized 0-1 knapsack (strictly negative weights ignored; zero-weight positive value added directly).
long long zero_one_knapsack(int capacity, const std::vector<Artifact>& items) {
    if (capacity < 0) {
        return 0;
    }
    long long bonus = 0;
    std::vector<long long> dp(static_cast<std::size_t>(capacity) + 1, 0);
    for (const auto& item : items) {
        if (item.weight < 0 || item.value <= 0) {
            continue;
        }
        if (item.weight == 0) {
            bonus += item.value;
            continue;
        }
        if (item.weight > capacity) {
            continue;
        }
        for (int w = capacity; w >= item.weight; --w) {
            dp[static_cast<std::size_t>(w)] = std::max(
                dp[static_cast<std::size_t>(w)],
                dp[static_cast<std::size_t>(w - item.weight)] + item.value
            );
        }
    }
    return bonus + dp[static_cast<std::size_t>(capacity)];
}
```

## Complexity Intuition

| Measure (`n` items, capacity `W`) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| 1D rolling DP | $O(n \cdot W)$ | $O(W)$ | Each item updates up to `W` slots in reverse order. |
| 2D DP table (if reconstructing chosen items) | $O(n \cdot W)$ | $O(n \cdot W)$ | Stores every row so you can backtrack which items were picked. |

## Common Beginner Pitfalls

- Running the inner capacity loop forward instead of backward in the 1D formulation.
- Forgetting to preserve the 2D table (or choice pointers) if you need to print **which** items were selected, not just the best score.
- Assuming all inputs require filling capacity *exactly* vs. *at most* `W` (exact-fill initializes `dp[0] = 0` and all others to `-infinity`).

## Quick Self-Check

<details><summary>1. Why does reverse capacity iteration enforce at-most-once usage in 1D 0-1 knapsack?</summary>
When updating `dp[w]`, smaller index `w - weight` has not been touched during the current item's loop yet, so it still represents the previous row excluding the current item.
</details>

<details><summary>2. How would you initialize `dp` if the crate had to be filled to **exact** weight `W`?</summary>
Set `dp[0] = 0` and all `dp[1..W] = -infinity` so transitions can only build from genuinely reachable weights.
</details>
