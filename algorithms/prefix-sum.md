---
title: Prefix Sum
---

## Everyday Observation & Mental Model

Think of a car's odometer. If the odometer reads `120 km` when you pass town A and `310 km` when you pass town B, you immediately know the distance between A and B is `310 - 120 = 190 km` — no need to re-measure every kilometer along the highway!

A **prefix sum** array stores running totals from index `0` up to each position. Once built in one linear pass, **any** contiguous range sum `[l, r]` comes back in a single subtraction.

## Before You Start

Read **Array** first. Prefix sums operate directly on **Array** (and 2D **Matrix**) data.

## Worked Trace

Suppose daily ticket sales are `sales = [6, 3, 9, 4, 7]`. Build a length `(n + 1)` prefix array starting with `prefix[0] = 0`:

| Index `i` | `sales[i - 1]` | `prefix[i]` (sum of first `i` items) |
| --- | --- | --- |
| `0` | — | `0` |
| `1` | `6` | `6` |
| `2` | `3` | `9` |
| `3` | `9` | `18` |
| `4` | `4` | `22` |
| `5` | `7` | `29` |

```mermaid
flowchart LR
    P0["prefix[0]=0"] --> P1["prefix[1]=6"] --> P2["prefix[2]=9"] --> P3["prefix[3]=18"] --> P4["prefix[4]=22"] --> P5["prefix[5]=29"]
```

Using `prefix[r + 1] - prefix[l]` answers inclusive queries `[l, r]` cleanly with zero special case for `l == 0`:
- Sum of `[1, 3]` (`3 + 9 + 4`): `prefix[4] - prefix[1] = 22 - 6 = 16`.
- Sum of `[0, 2]` (`6 + 3 + 9`): `prefix[3] - prefix[0] = 18 - 0 = 18`.

## Counterexample: When It Breaks

If values **change frequently** between queries (say, alternating updates and range-sum queries on 100,000 items), updating one element at index `0` forces rebuilding the entire prefix array ($O(n)$ per update). For dynamic updates plus range queries, switch to a **Binary Indexed Tree** or **Segment Tree** ($O(\log n)$ for both).

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <optional>
#include <vector>

class PrefixSumTable {
    std::vector<long long> prefix_;

public:
    explicit PrefixSumTable(const std::vector<int>& values) : prefix_(values.size() + 1, 0) {
        for (std::size_t i = 0; i < values.size(); ++i) {
            prefix_[i + 1] = prefix_[i] + values[i];
        }
    }

    // Returns sum of inclusive range [left, right]
    std::optional<long long> range_sum(std::size_t left, std::size_t right) const {
        if (left > right || right >= prefix_.size() - 1) {
            return std::nullopt;
        }
        return prefix_[right + 1] - prefix_[left];
    }
};
```

## Complexity Intuition

| Operation | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Build table | $O(n)$ | $O(n)$ | One pass accumulates running totals into `n + 1` slots. |
| Range-sum query `[l, r]` | $O(1)$ | $O(1)$ | Single subtraction `prefix[r + 1] - prefix[l]`. |
| Single element update | $O(n)$ | $O(1)$ | Every prefix entry from `i + 1` onward shifts by the delta. |

## Common Beginner Pitfalls

- Mixing up inclusive `[l, r]` (`prefix[r + 1] - prefix[l]`) vs. half-open `[l, r)` (`prefix[r] - prefix[l]`). Putting a leading `0` in `prefix[0]` prevents `l - 1 == -1` bugs.
- Integer overflow in C++ when summing many large `int` values — store prefixes in `long long`.
- Trying to use subtraction for operations without an inverse (such as `min` or `max` — use **Sparse Table** or **Segment Tree** instead).

## Quick Self-Check

<details><summary>1. Why do most implementations allocate `n + 1` slots with `prefix[0] = 0`?</summary>
It represents the empty prefix sum, so querying any inclusive range `[l, r]` — including `[0, r]` — uses one identical formula `prefix[r + 1] - prefix[l]` with no `if (l == 0)` branch.
</details>

<details><summary>2. Why can't you answer range-minimum queries by subtracting two prefix minimums?</summary>
Addition has an inverse (subtraction), whereas `min` does not: knowing `min(0..r)` and `min(0..l-1)` cannot recover `min(l..r)` if the overall minimum occurred before `l`.
</details>
