---
title: Knapsack Problem
---

## Everyday Observation & Mental Model

Imagine packing a hiking backpack with a strict weight limit (say `10 kg`). Each item on your table (camera, stove, tent, water filter) has a **weight** and a **usefulness score**. You want the highest total usefulness without ripping the backpack straps.

The **knapsack problem** is a classic family of resource-allocation models solved via **Dynamic Programming**. The four main flavors differ only by **how many copies** of each item are allowed:
- **0-1 Knapsack:** at most `1` copy per item.
- **Complete Knapsack:** unlimited copies per item.
- **Multiple Knapsack:** up to `count[i]` copies per item.
- **Mixed Knapsack:** some items single-use, some unlimited, some bounded.

## Before You Start

Read **Dynamic Programming** and **Array** first so defining a capacity state `dp[cap]` and updating it step by step feels comfortable.

## Worked Trace

Capacity `W = 6`, items `(weight, value)`: `A=(2, 5)`, `B=(3, 7)`, `C=(4, 10)` (take at most one of each):

| Item considered | Best value for `cap = 0..6` |
| --- | --- |
| None | `[0, 0, 0, 0, 0, 0, 0]` |
| `A (2, 5)` | `[0, 0, 5, 5, 5, 5, 5]` |
| `B (3, 7)` | `[0, 0, 5, 7, 7, 12, 12]` |
| `C (4, 10)` | `[0, 0, 5, 7, 10, 12, 15]` |

```mermaid
flowchart TD
    K["Knapsack Family (capacity W)"] --> Z["0-1 Knapsack (<=1 copy)"]
    K --> C["Complete Knapsack (unlimited)"]
    K --> M["Multiple Knapsack (<=k_i copies)"]
    K --> X["Mixed Knapsack (combined rules)"]
```

Picking `A (2, 5)` + `C (4, 10)` fills `2 + 4 = 6` for value **`15`**.

## Counterexample: When It Breaks

Trying to solve integer knapsack **greedily** by sorting items by `value / weight` ratio fails! With capacity `W = 6` and items `(4, 10)` (ratio `2.5`), `(3, 7)` (ratio `2.33`), `(3, 7)` (ratio `2.33`), greedy grabs `(4, 10)` leaving useless gap `2` (total `10`), whereas taking both `(3, 7)` items yields **`14`**. (Ratio greedy works only for *fractional* knapsack where items can be sliced!)

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <cstddef>
#include <vector>

struct KnapsackItem {
    int weight;
    long long value;
};

// Reference 0-1 knapsack overview solver (max value within capacity).
long long knapsack_max_value(int capacity, const std::vector<KnapsackItem>& items) {
    if (capacity <= 0) {
        return 0;
    }
    std::vector<long long> dp(static_cast<std::size_t>(capacity) + 1, 0);
    for (const auto& item : items) {
        if (item.weight <= 0 || item.weight > capacity) {
            continue;
        }
        for (int w = capacity; w >= item.weight; --w) {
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

| Variant (`n` item types, capacity `W`) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| 0-1 / Complete DP | $O(n \cdot W)$ | $O(W)$ | Updates one row of `W + 1` capacities per item (pseudo-polynomial in `W`). |

Because runtime depends on the *numeric value* of `W`, knapsack DP is called **pseudo-polynomial**: if `W` is huge (say `10^9`), swap dimensions or use different methods!

## Common Beginner Pitfalls

- Using greedy `value / weight` ratios when items cannot be split into fractions.
- Iterating capacity **forward** when you meant **0-1** (forward allows reusing the same item multiple times!).
- Ignoring items with `weight == 0` (positive-value zero-weight items can be taken separately without affecting capacity).

## Quick Self-Check

<details><summary>1. Why is $O(n \cdot W)$ called pseudo-polynomial instead of strictly polynomial?</summary>
Input size measures the *number of bits* needed to write `W` ($\log W$), whereas $W$ itself grows exponentially with its bit length.
</details>

<details><summary>2. What separates the four knapsack variants?</summary>
The allowed copy count per item: at most `1` (**0-1**), unlimited (**Complete**), per-item cap (**Multiple**), or a mixture of those rules (**Mixed**).
</details>
