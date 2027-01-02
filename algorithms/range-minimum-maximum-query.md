---
title: Range Minimum/Maximum Query
---

## Everyday Observation & Mental Model

A weather log holds one temperature per hour. A range query asks for the coldest and hottest readings between two hours. A single scan can track both as it goes.

## Before You Start

Know how an array maps positions to values. Positions start at zero. The interval [l, r] includes both ends, so it contains r − l + 1 readings.

## Worked Trace

For [6, −3, 4, −1, 9], query [1, 3]. Start both records at −3. Reading 4 raises the high to 4. Reading −1 changes neither record. The answer is (−3, 4).

```mermaid
flowchart TD
    A["Index 1 • low −3, high −3"] --> B["Index 2 • low −3, high 4"]
    B --> C["Index 3 • low −3, high 4"]
```

## Counterexample: When It Breaks

Prefix minima lose information. Both [1, 8] and [1, 5] have prefix minima [1, 1], yet querying index 1 gives different answers. Removing the earlier minimum requires more information.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <vector>
#include <utility>

std::pair<int,int> extremes(const std::vector<int>& a, int l, int r) {
    if (l < 0 || r < l || std::size_t(r) >= a.size())
        throw std::out_of_range("invalid interval");
    int low = a[l], high = a[l];
    for (std::size_t i = std::size_t(l) + 1; i <= std::size_t(r); ++i) {
        low = std::min(low, a[i]);
        high = std::max(high, a[i]);
    }
    return {low, high};
}

int main() {
    auto [low, high] = extremes({6,-3,4,-1,9}, 1, 3);
    std::cout << low << " " << high << '\n';
}
```

## Complexity Intuition

| Operation | Time | Extra space |
| --- | --- | --- |
| Scan k readings | O(k) | O(1) |

Each step uses two running records. For many queries on fixed data, a sparse table can trade setup time for faster answers.

## Common Beginner Pitfalls

- Starting the high at zero fails on all-negative data.
- Stopping before r drops the last reading.

## Quick Self-Check

<details><summary>What does [3, 3] return?</summary>

Both records equal −1.

</details>

<details><summary>Does reversing the scan change the answer?</summary>

No. Each record depends only on which values appear.

</details>
