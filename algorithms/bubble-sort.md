---
title: Bubble Sort
---

## Everyday Observation & Mental Model

Line up parcel weights from lightest to heaviest. Compare neighbors and swap if the left parcel is heavier. As you walk right, the heaviest parcel seen so far travels with you. One pass puts a maximum at the end.

## Before You Start

Sorting rearranges values into order. In a zero-based array of length n, the final position is n − 1. Track the length of the unfinished prefix (the part starting at index zero).

## Worked Trace

Start with [4, 2, 3, 1]. Pass one swaps 4 with 2, then 3, then 1, leaving [2, 3, 1, 4]. Pass two keeps 2 before 3 and swaps 3 with 1. Pass three swaps 2 with 1. The passes use 3 + 2 + 1 = 6 comparisons.

```mermaid
flowchart LR
    A["4 2 3 1"] --> B["2 3 1 4"] --> C["2 1 3 4"] --> D["1 2 3 4"]
```

## Counterexample: When It Breaks

Stopping after one unchanged pair fails on [2, 3, 1]. The first pair is ordered but the next needs a swap. Only a whole pass without swaps proves the remaining prefix is sorted.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <vector>
#include <utility>

void bubble(std::vector<int>& a) {
    for (std::size_t end = a.size(); end > 1; --end) {
        bool changed = false;
        for (std::size_t j = 1; j < end; ++j) {
            if (a[j - 1] > a[j]) {
                std::swap(a[j - 1], a[j]);
                changed = true;
            }
        }
        if (!changed) break;
    }
}

int main() {
    std::vector<int> a{4, 2, 3, 1};
    bubble(a);
    for (int x : a) std::cout << x << ' ';
}
```

## Complexity Intuition

For n values, a sorted input needs one scan, O(n). Reverse order needs (n − 1) + … + 1 comparisons, O(n²). It uses O(1) extra space.

## Common Beginner Pitfalls

- Start j at 1 so j − 1 exists. Empty and singleton inputs skip the loops.
- Swap only on strict inequality to keep equal parcels in arrival order (stability).

## Quick Self-Check

<details><summary>Why shrink the prefix?</summary>

The last item of each pass is already in its final position.

</details>

<details><summary>How many comparisons for five already ordered items?</summary>

Four, followed by an early exit.

</details>
