---
title: Multiple Knapsack
---

## Everyday Observation & Mental Model

Imagine ordering supplies for a camping trip when the store has **limited shelf stock**: maybe `3` lanterns, `5` fuel canisters, and `2` sleeping pads. You cannot treat items as single-use (**0-1 Knapsack**) or infinite (**Complete Knapsack**).

**Multiple Knapsack** handles per-item copy limits `count[i]`. The cleanest intermediate trick is **binary splitting**: break `count[i]` into powers of two (`1, 2, 4, ..., remainder`). Every integer from `0` through `count[i]` can be formed uniquely as a subset of those bundles, turning multiple knapsack into **0-1 Knapsack** with only $O(\log(\text{count}[i]))$ bundles per item!

## Before You Start

Read **0-1 Knapsack** and **Knapsack Problem** first. Knowing **Bit Manipulation** helps explain why powers of two represent every integer up to `count[i]`.

## Worked Trace

Suppose item type `A = (weight=2, value=5)` has **`count = 6` copies**:
- Take `1` bundle (`1 × A` → `(2, 5)`), remaining `5`.
- Take `2` bundles (`2 × A` → `(4, 10)`), remaining `3`.
- Remaining `3` is smaller than `4`, so keep `3` (`3 × A` → `(6, 15)`).

```mermaid
flowchart LR
    C["6 copies of A"] --> B1["1x A (2, 5)"]
    C --> B2["2x A (4, 10)"]
    C --> B3["3x A (6, 15)"]
```

Check every integer `0..6`: `0=none`, `1=1`, `2=2`, `3=3`, `4=1+3`, `5=2+3`, `6=1+2+3` — and never exceeds `6`! Feed those `3` bundles straight into **0-1 Knapsack**!

## Counterexample: When It Breaks

Naive unrolling — looping `for k in range(count[i])` — runs in $O(W \cdot \sum \text{count}[i])$. When one item has `count = 1000`, naive unrolling does `1000` passes, whereas binary splitting does just **`10` passes** (`1+2+4+8+16+32+64+128+256+489 = 1000`)! Also, if you mistakenly group powers of two **larger** than the remaining stock (e.g., `1, 2, 4` for `count = 6`), you could accidentally combine `1 + 2 + 4 = 7 > 6`!

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <cstddef>
#include <vector>

struct BoundedItem {
    int weight;
    long long value;
    int count;
};

long long multiple_knapsack(int capacity, const std::vector<BoundedItem>& items) {
    if (capacity < 0) {
        return 0;
    }
    long long bonus = 0;
    std::vector<long long> dp(static_cast<std::size_t>(capacity) + 1, 0);

    auto apply_zero_one = [&](long long w_cost, long long val) {
        if (w_cost > capacity) {
            return;
        }
        int cost = static_cast<int>(w_cost);
        for (int w = capacity; w >= cost; --w) {
            dp[static_cast<std::size_t>(w)] = std::max(
                dp[static_cast<std::size_t>(w)],
                dp[static_cast<std::size_t>(w - cost)] + val
            );
        }
    };

    for (const auto& item : items) {
        if (item.weight < 0 || item.value <= 0 || item.count <= 0) {
            continue;
        }
        if (item.weight == 0) {
            bonus += static_cast<long long>(item.count) * item.value;
            continue;
        }
        int max_useful = capacity / item.weight;
        int rem = std::min(item.count, max_useful);
        for (int take = 1; rem > 0; take <<= 1) {
            int bundle = std::min(take, rem);
            apply_zero_one(static_cast<long long>(bundle) * item.weight,
                           static_cast<long long>(bundle) * item.value);
            rem -= bundle;
        }
    }
    return bonus + dp[static_cast<std::size_t>(capacity)];
}
```

## Complexity Intuition

| Approach (`n` types, capacity `W`, max count `C`) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Naive unrolling | $O(W \cdot \sum c_i)$ | $O(W)$ | One 0-1 pass per individual copy. |
| Binary splitting (above) | $O(W \cdot \sum \log(c_i + 1))$ | $O(W)$ | Splits each count into $\lceil \log_2(c_i + 1) \rceil$ bundles. |
| Monotonic-queue optimization (advanced) | $O(n \cdot W)$ | $O(W)$ | Slides over each remainder class mod `weight`. |

## Common Beginner Pitfalls

- Letting the final bundle push the sum of bundles above `count[i]`: always bundle the exact leftover `rem`.
- Forgetting integer overflow when computing `bundle * weight` or `bundle * value` in C++ (`long long` promotion prevents it!).
- Forgetting to cap `count` at `capacity // weight` (extra copies can never fit anyway).

## Quick Self-Check

<details><summary>1. How does binary splitting break `13` copies of an item into bundles?</summary>
`1, 2, 4`, then the remaining `6` — four bundles total (`1 + 2 + 4 + 6 = 13`) representing every count `0..13`.
</details>

<details><summary>2. Why can we safely cap `rem = min(count, capacity // weight)`?</summary>
Taking more than `floor(capacity / weight)` copies of a positive-weight item always exceeds `capacity`, so those extra copies are unusable.
</details>
