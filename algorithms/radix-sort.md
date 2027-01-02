---
title: Radix Sort
---

## Everyday Observation & Mental Model

A mailroom orders locker codes by dealing cards into ten piles. Start with the ones digit, collect piles from 0 to 9, then repeat for tens and higher places. The radix is the number of possible digits, here ten.

## Before You Start

Review counting sort and its stable placement step. Stable means equal keys keep their earlier order. This array sorting method uses queues of equal digits instead of counters. Fixed-width strings work similarly by reading characters from right to left in a chosen alphabet order.

## Worked Trace

Treat 3 as 03 in [32, 21, 3, 12]. Ones piles are 1 → [21], 2 → [32, 12], 3 → [3]. Collect [21, 32, 12, 3]. Tens piles now give [3], [12], [21], [32]. After each pass, all digits processed so far are in order.

```mermaid
flowchart LR
    A["32 21 03 12"] -->|ones| B["21 32 12 03"] -->|tens| C["03 12 21 32"]
```

## Counterexample: When It Breaks

Suppose the ones pass puts [14, 11] into [11, 14]. Reversing the tens pile now restores [14, 11]. Stability is what preserves earlier digit work.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <vector>
#include <algorithm>
#include <stdexcept>

void radix(std::vector<int>& a) {
    if (a.empty()) return;
    if (*std::min_element(a.begin(), a.end()) < 0)
        throw std::invalid_argument("negative code");
    int high = *std::max_element(a.begin(), a.end());
    for (int place = 1; place <= high; ) {
        std::vector<std::vector<int>> bins(10);
        for (int x : a) bins[x / place % 10].push_back(x);
        std::size_t i = 0;
        for (const auto& row : bins)
            for (int x : row) a[i++] = x;
        if (place > high / 10) break;
        place *= 10;
    }
}

int main() {
    std::vector<int> a{32, 21, 3, 12};
    radix(a);
    for (int x : a) std::cout << x << ' ';
}
```

## Complexity Intuition

For n machine-sized codes with at most d decimal digits, each pass distributes n items and visits ten piles. Time is O(d(n + 10)) and extra space is O(n + 10). All zeros need only the initial scans.

## Common Beginner Pitfalls

- Negative values need separate handling and are rejected here.
- Check before multiplying the C++ place by ten to avoid overflow.

## Quick Self-Check

<details><summary>Which digit does 307 contribute at place 10?</summary>

Zero, since 30 leaves remainder zero on division by ten.

</details>

<details><summary>Why can short codes use leading zeros?</summary>

Leading zeros preserve numeric value and put shorter codes before larger ones at higher places.

</details>
