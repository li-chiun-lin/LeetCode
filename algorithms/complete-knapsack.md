---
title: Complete Knapsack
---

## Everyday Observation & Mental Model

Imagine stocking a pantry shelf with jars of spices, bags of rice, and bottles of oil where the store has **unlimited stock** of every item type. You can put two, three, or ten bags of rice inside a bag of capacity `W` as long as total weight stays within `W`.

**Complete Knapsack** (also called **unbounded knapsack**) differs from **0-1 Knapsack** in just one line of the 1D DP loop: capacity `w` iterates **forward** from `weight` up to `W`, intentionally allowing the current item to be chosen again!

## Before You Start

Read **0-1 Knapsack** and **Knapsack Problem** first so the contrast between backward (`0-1`) and forward (unbounded) updates clicks immediately.

## Worked Trace

Capacity `W = 7`, item types `(weight, value)`: `A=(2, 5)`, `B=(3, 8)` (unlimited copies allowed):

| After item | `dp[0]` | `dp[1]` | `dp[2]` | `dp[3]` | `dp[4]` | `dp[5]` | `dp[6]` | `dp[7]` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Start | `0` | `0` | `0` | `0` | `0` | `0` | `0` | `0` |
| `A (2, 5)` forward | `0` | `0` | `5` | `5` | `10` | `10` | `15` | `15` |
| `B (3, 8)` forward | `0` | `0` | `5` | `8` | `10` | `13` | `16` | `18` |

```mermaid
flowchart LR
    U["Update w from weight UP to W"] --> R["dp[w - weight] may already include this item!"]
    R --> A["Allows 0, 1, 2, ... copies cleanly"]
```

Best value at `W = 7`: **`18`** (`A + A + B` → weight `2 + 2 + 3 = 7`, value `5 + 5 + 8 = 18`).

## Counterexample: When It Breaks

Running the exact same **forward** loop with an item of **`weight == 0` and positive `value`** breaks immediately if you naively allow unlimited copies: total value diverges to $+\infty$! Check `weight <= 0` explicitly before updating `dp`.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <cstddef>
#include <optional>
#include <vector>

struct StockItem {
    int weight;
    long long value;
};

// Returns max value with unlimited copies of each positive-weight item,
// or std::nullopt if an unbounded positive-value zero-weight item makes it infinite.
std::optional<long long> complete_knapsack(int capacity, const std::vector<StockItem>& items) {
    if (capacity < 0) {
        return 0;
    }
    std::vector<long long> dp(static_cast<std::size_t>(capacity) + 1, 0);
    for (const auto& item : items) {
        if (item.value <= 0 || item.weight < 0) {
            continue;
        }
        if (item.weight == 0) {
            return std::nullopt; // unbounded gain
        }
        if (item.weight > capacity) {
            continue;
        }
        for (int w = item.weight; w <= capacity; ++w) {
            dp[static_cast<std::size_t>(w)] = std::max(
                dp[static_cast<std::size_t>(w)],
                dp[static_cast<std::size_t>(w - item.weight)] + item.value
            );
        }
    }
    return dp[static_cast<std::size_t>(capacity)];
}
```

## Complexity Intuition

| Measure (`n` item types, capacity `W`) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| 1D forward DP | $O(n \cdot W)$ | $O(W)$ | Each item type updates `dp[weight..W]` once in ascending order. |

## Common Beginner Pitfalls

- Mixing up forward (complete) vs. backward (0-1) loop direction.
- Forgetting to guard against `weight == 0` with `value > 0` (infinite score).
- Forgetting that `dp[w]` already represents "best using items seen so far up to capacity `w`," so dominated items (heavier with smaller/equal value) never improve the answer.

## Quick Self-Check

<details><summary>1. Why does scanning `w` upward from `weight` to `W` allow unlimited copies of one item?</summary>
By the time the loop reaches `w`, `dp[w - weight]` has already been updated during the same item's pass, so it may contain one or more copies of that item already.
</details>

<details><summary>2. How does the answer behave if an item has `weight = 0` and `value = 5`?</summary>
Taking it infinitely many times adds unbounded value while consuming zero capacity, so there is no finite maximum.
</details>
