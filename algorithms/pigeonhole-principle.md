---
title: Pigeonhole Principle
---

## Everyday Observation & Mental Model

Imagine putting **10 pigeons** into **9 wooden cubbyholes**. No matter how cleverly you arrange them, at least one cubbyhole **must** contain `2` or more pigeons!

The **Pigeonhole Principle** guarantees existence without scanning every arrangement: if `n` items are placed into `k` buckets (`n > k > 0`), at least one bucket holds at least $\lceil n / k \rceil$ items.

## Before You Start

Read **Counting** first. This idea explains why **Hash Table** collisions are unavoidable when keys outnumber buckets, and often cuts search proofs down to one sentence!

## Worked Trace

Check **guaranteed duplicate birthdays**: if you gather `n = 13` people and sort them into `k = 12` birth months, $\lceil 13 / 12 \rceil = 2$, so at least two people share a birth month — guaranteed without even asking them!

```mermaid
flowchart LR
    P["13 items (pigeons)"] --> B["12 buckets (months)"] --> G["At least one bucket has >= ceil(13/12) = 2 items!"]
```

Using integer arithmetic (no floats!), the guaranteed minimum maximum bucket size is `(n + k - 1) // k`.

## Counterexample: When It Breaks

Asking whether two people share a month among **`n = 12` people** gives $\lceil 12 / 12 \rceil = 1$: each month can hold exactly `1` person, so a duplicate is **not** guaranteed! Also, the principle only proves **existence** (someone collides) — not *which* bucket collided.

## Standalone Reference Implementation

### C++

```cpp
#include <optional>
#include <vector>

// Guaranteed minimum count in the fullest bucket when placing items into buckets.
std::optional<long long> min_max_bucket_load(long long items, long long buckets) {
    if (items < 0 || buckets <= 0) {
        return std::nullopt;
    }
    if (items == 0) {
        return 0;
    }
    return 1 + (items - 1) / buckets; // overflow-safe ceil(items / buckets)
}

// Given n numbers, returns true immediately if > mod values guarantee a repeated remainder mod m.
bool guaranteed_same_remainder(const std::vector<int>& values, int mod) {
    if (mod <= 0) {
        return false;
    }
    return static_cast<long long>(values.size()) > static_cast<long long>(mod);
}
```

## Complexity Intuition

| Operation | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Pigeonhole bound / shortcut check | $O(1)$ | $O(1)$ | Pure arithmetic comparison without inspecting items. |

## Common Beginner Pitfalls

- Writing `(items + buckets - 1) / buckets` in C++ (can overflow near `LLONG_MAX`) instead of `1 + (items - 1) / buckets` after checking `items > 0`.
- Forgetting the non-constructive caveat: knowing a collision exists doesn't tell you its value until you locate it.
- Passing `buckets == 0` (division by zero!).

## Quick Self-Check

<details><summary>1. If `25` parcels are sorted into `6` delivery bins, what is the minimum possible load of the fullest bin?</summary>
`ceil(25 / 6) = 5` parcels (`1 + (25 - 1) // 6 = 5`).
</details>

<details><summary>2. Why can't a hash function eliminate all collisions when mapping arbitrary strings to 64-bit integers?</summary>
There are vastly more possible strings than $2^{64}$ possible hash buckets, so by the pigeonhole principle collisions must exist.
</details>
