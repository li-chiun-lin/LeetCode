---
title: Quickselect
---

## Everyday Observation & Mental Model

A coach wants the second fastest lap. Choose a reference time (pivot) and group laps into faster, equal and slower. Counting the groups tells you which one contains the answer. Only that group needs more work.

## Before You Start

Review quicksort's partition step on an array. Rank k means index k in sorted order, starting at zero. The active interval includes lo and excludes hi. Partition returns the start and exclusive end of the equal group.

## Worked Trace

Seek k = 1 in [8, 2, 5, 5, 1]. The middle pivot is 5. Swap 8 with 1, then scan 1, 2 and both copies of 5. The groups are [1, 2], [5, 5], [8]. Since 1 is below index 2, keep indices 0 and 1. Pivot 2 occupies index 1, so return 2.

```mermaid
flowchart LR
    A["Pivot 5"] --> B["Ranks 0 and 1"]
    A --> C["Discard ranks 2 through 4"]
    B --> D["Pivot 2 at rank 1"]
```

## Counterexample: When It Breaks

Treating the second item as k = 2 returns 5 here. Convert a one-based position to a zero-based index first. No rank exists for an empty array.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <vector>
#include <utility>
#include <stdexcept>

using Index = std::size_t;

std::pair<Index, Index> split(std::vector<int>& a, Index lo, Index hi) {
    int pivot = a[lo + (hi - lo) / 2];
    Index left = lo, i = lo, right = hi;
    while (i < right) {
        if (a[i] < pivot) {
            std::swap(a[left++], a[i++]);
        } else if (a[i] > pivot) {
            std::swap(a[i], a[--right]);
        } else {
            ++i;
        }
    }
    return {left, right};
}

int select_rank(std::vector<int>& a, Index k) {
    if (k >= a.size()) throw std::out_of_range("rank");
    Index lo = 0, hi = a.size();
    while (true) {
        auto [left, right] = split(a, lo, hi);
        if (k < left) hi = left;
        else if (k >= right) lo = right;
        else return a[k];
    }
}

int main() {
    std::vector<int> a{8, 2, 5, 5, 1};
    std::cout << select_rank(a, 1);
}
```

## Complexity Intuition

Each partition scans its active range once. On randomly permuted distinct inputs the middle position supplies a random rank, giving O(n) average time for n values. Repeatedly discarding just one value costs O(n²). The loop rearranges the array using O(1) extra space.

## Common Beginner Pitfalls

- Keep k unchanged when moving lo because the indices still refer to the original array.
- After swapping from the right, inspect the incoming value before advancing i.

## Quick Self-Check

<details><summary>What if k is 3 in the trace?</summary>

Return 5 after the first partition.

</details>

<details><summary>Is the entire array guaranteed sorted?</summary>

No. A discarded group can still contain values in any order.

</details>
