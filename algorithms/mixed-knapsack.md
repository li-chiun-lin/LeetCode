---
title: Mixed Knapsack
---

## Everyday Observation & Mental Model

Imagine packing a picnic basket where:
- a single artisan cheese wheel is unique (**0-1 Knapsack**: `count = 1`),
- apples are available in unlimited supply (**Complete Knapsack**: `count = ∞`), and
- sparkling juice bottles come in a 4-pack (**Multiple Knapsack**: `count = 4`).

**Mixed Knapsack** simply combines all three update rules inside **one shared `dp[0..W]` array**, dispatching each item type to its matching rule!

## Before You Start

Read **0-1 Knapsack**, **Complete Knapsack**, and **Multiple Knapsack** first — mixed knapsack introduces zero new DP formulas, just clean rule dispatch.

## Worked Trace

Capacity `W = 6` with three items `(weight, value, kind)`:
- Cheese `(3, 8, single)` → backward 0-1 loop
- Apple `(2, 4, unlimited)` → forward complete loop
- Juice `(1, 2, limit=2)` → binary split `1 + 1` backward 0-1 loops

| After item | `dp[0]` | `dp[1]` | `dp[2]` | `dp[3]` | `dp[4]` | `dp[5]` | `dp[6]` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Start | `0` | `0` | `0` | `0` | `0` | `0` | `0` |
| Cheese `(3, 8, 1)` | `0` | `0` | `0` | `8` | `8` | `8` | `8` |
| Apple `(2, 4, inf)` | `0` | `0` | `4` | `8` | `8` | `12` | `12` |
| Juice `(1, 2, 2)` | `0` | `2` | `4` | `8` | `10` | `12` | `14` |

```mermaid
flowchart TD
    I["Item type (weight, value, mode)"] -->|single| Z["0-1 backward loop"]
    I -->|unlimited| C["Complete forward loop"]
    I -->|bounded k| M["Binary split -> 0-1 loops"]
    Z --> DP["Shared dp[0..W]"]
    C --> DP
    M --> DP
```

Best value at `W = 6`: **`14`** (cheese `3` + apple `2` + juice `1`, value `8 + 4 + 2 = 14`).

## Counterexample: When It Breaks

Dispatching an item with `count == -1` (our sentinel for unlimited) into the bounded branch skips it completely, while dispatching a single-use item into the forward loop reuses it multiple times. Always model item kinds explicitly (an enum or clear sentinel convention) and reject unknown modes!

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <cstddef>
#include <optional>
#include <vector>

struct MixedItem {
    int weight;
    long long value;
    int count; // -1 = unlimited, 1 = 0-1, >1 = bounded count
};

// Returns std::nullopt if an unlimited positive-value zero-weight item makes value unbounded.
std::optional<long long> mixed_knapsack(int capacity, const std::vector<MixedItem>& items) {
    if (capacity < 0) {
        return 0;
    }
    long long bonus = 0;
    std::vector<long long> dp(static_cast<std::size_t>(capacity) + 1, 0);

    auto run_zero_one = [&](long long cost_ll, long long val) {
        if (cost_ll > capacity) {
            return;
        }
        int cost = static_cast<int>(cost_ll);
        for (int w = capacity; w >= cost; --w) {
            dp[static_cast<std::size_t>(w)] = std::max(
                dp[static_cast<std::size_t>(w)],
                dp[static_cast<std::size_t>(w - cost)] + val
            );
        }
    };

    for (const auto& item : items) {
        if (item.weight < 0 || item.value <= 0 || item.count == 0 || item.count < -1) {
            continue;
        }
        if (item.count == -1) {
            if (item.weight == 0) {
                return std::nullopt;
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
        } else if (item.weight == 0) {
            bonus += static_cast<long long>(item.count) * item.value;
        } else {
            int rem = std::min(item.count, capacity / item.weight);
            for (int take = 1; rem > 0; take <<= 1) {
                int bundle = std::min(take, rem);
                run_zero_one(static_cast<long long>(bundle) * item.weight,
                             static_cast<long long>(bundle) * item.value);
                rem -= bundle;
            }
        }
    }
    return bonus + dp[static_cast<std::size_t>(capacity)];
}
```

## Complexity Intuition

| Item Type | Cost per Type (capacity `W`) |
| --- | --- |
| Single (`0-1`) | $O(W)$ |
| Unlimited (`complete`) | $O(W)$ |
| Bounded (`count = c_i`, binary split) | $O(W \log(c_i + 1))$ |

Space complexity stays $O(W)$ regardless of the mix!

## Common Beginner Pitfalls

- Thinking item order changes the maximum value — knapsack DP over a shared `dp[0..W]` array is commutative across item types.
- Forgetting to handle the unbounded `weight == 0` case when `count == -1`.
- Accidentally writing `for w in range(weight, capacity + 1)` inside the bounded branch.

## Quick Self-Check

<details><summary>1. Does the order in which you process single, unlimited, and bounded items affect the final `dp[W]`?</summary>
No — each item type transitions `dp` from "best using previous items" to "best including this item type's allowed copies," so all valid combinations are explored regardless of item order.
</details>

<details><summary>2. How many 0-1 updates happen for a bounded item with `count = 1`?</summary>
Just `1` (the `while rem > 0` loop runs a single iteration with `bundle = 1`), matching standard 0-1 knapsack cleanly.
</details>
