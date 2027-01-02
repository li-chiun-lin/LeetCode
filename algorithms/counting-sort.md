---
title: Counting Sort
---

## Everyday Observation & Mental Model

A teacher sorts quiz slips by points from zero through a small maximum. Give each score a counter. Once you know how many slips earned each score, you can reserve exactly enough positions for them.

## Before You Start

This array sorting method uses counting (one tally per key) and prefix sums (running totals). A key is the score used for ordering. The running total through score x counts all scores at most x, so it marks the end just past that score's block.

## Worked Trace

For [2, 0, 2, 1], counts at scores 0 through 2 are [1, 1, 2]. Running totals are [1, 2, 4]. Read backward and decrease the corresponding end before writing. The 1 goes to index 1, the later 2 to 3, the 0 to 0 and the earlier 2 to 2. Result: [0, 1, 2, 2].

```mermaid
flowchart LR
    A["Counts 1 1 2"] --> B["Ends 1 2 4"] --> C["Scores 0 1 2 2"]
```

## Counterexample: When It Breaks

Two scores 0 and 900000000 would need 900000001 counters. Use a comparison sort for such sparse scores. These examples require a small, nonnegative maximum and reject scores outside the declared range.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <vector>
#include <stdexcept>

std::vector<int> counting(const std::vector<int>& a, int limit) {
    if (limit < 0) throw std::invalid_argument("negative limit");
    if (a.empty()) return {};
    std::vector<std::size_t> end(static_cast<std::size_t>(limit) + 1);
    for (int x : a) {
        if (x < 0 || x > limit) throw std::out_of_range("score");
        ++end[x];
    }
    for (std::size_t i = 1; i < end.size(); ++i)
        end[i] += end[i - 1];
    std::vector<int> out(a.size());
    for (auto it = a.rbegin(); it != a.rend(); ++it)
        out[--end[*it]] = *it;
    return out;
}

int main() {
    auto a = counting({2, 0, 2, 1}, 2);
    for (int x : a) std::cout << x << ' ';
}
```

## Complexity Intuition

For n slips and k possible scores, the two slip scans and one counter scan cost O(n + k) time. Counters and output together occupy O(n + k) additional space.

## Common Beginner Pitfalls

- Include score zero when sizing the counter array.
- Filling from block ends requires backward traversal to preserve ties (stability).

## Quick Self-Check

<details><summary>Where does the last 2 go if its end is 4?</summary>

Index 3, after decrementing.

</details>

<details><summary>What does a repeated running total indicate?</summary>

The corresponding score has no slips.

</details>
