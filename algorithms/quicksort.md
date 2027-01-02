---
title: Quicksort
---

## Everyday Observation & Mental Model

A shop sorts books by thickness. Pick one thickness as a pivot (reference value), group thinner books left and thicker books right, and leave matching books between them. Repeat on the outer groups.

## Before You Start

This array sorting method uses divide and conquer, splitting work into smaller tasks. Recursion means a function calls itself on a smaller range. Here [lo, hi) includes lo and excludes hi. The code recurses on the smaller group and loops over the larger one.

## Worked Trace

For [8, 2, 5, 5, 1], choose the middle value 5. Swap 8 with the last 1. Scan 1 and 2 into the smaller region, then pass both equal values. The equal region spans indices 2 and 3. The right group [8] needs no work. The left group [1, 2] uses pivot 2, leaving [1] and an empty group. Result: [1, 2, 5, 5, 8].

```mermaid
flowchart LR
    A["Pivot 5"] --> B["1 2"]
    A --> C["5 5 settled"]
    A --> D["8"]
    B --> E["Pivot 2"]
```

## Counterexample: When It Breaks

On [6, 6, 6], sending all values equal to 6 into the next recursive call repeats the original input forever. Excluding the equal group guarantees progress because it contains at least the pivot.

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

void quick(std::vector<int>& a, Index lo, Index hi) {
    while (hi - lo > 1) {
        auto [left, right] = split(a, lo, hi);
        if (left - lo < hi - right) {
            quick(a, lo, left);
            lo = right;
        } else {
            quick(a, right, hi);
            hi = left;
        }
    }
}

int main() {
    std::vector<int> a{8, 2, 5, 5, 1};
    quick(a, 0, a.size());
    for (int x : a) std::cout << x << ' ';
}
```

## Complexity Intuition

For n randomly permuted distinct values the middle pivot yields O(n log n) average time. Repeated extreme pivots give O(n²) time. Each nested call handles at most half the current range, limiting stack space to O(log n) even with bad pivots.

## Common Beginner Pitfalls

- Copy the pivot value before swapping. Its original slot may change.
- The range from i up to right is unclassified. A value swapped in from the right still needs inspection.

## Quick Self-Check

<details><summary>What happens on all equal values?</summary>

One linear scan settles the entire range.

</details>

<details><summary>Why is the right boundary decreased before swapping?</summary>

It starts just past the last unknown item.

</details>
