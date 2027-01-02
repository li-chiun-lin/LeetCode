---
title: Ternary Search
---

## Everyday Observation & Mental Model

A baker tests a row of oven settings. Loaf height rises to one peak and then falls. Ternary search compares two interior settings to discard a part that cannot contain the peak.

## Before You Start

Binary search uses one midpoint. Here two probes reveal the direction on a strictly unimodal array, meaning strictly rising up to a maximum and strictly falling afterward. Either slope may be empty.

## Worked Trace

For [1, 4, 9, 7, 3, 2, 0], the inclusive bounds are 0 and 6. Probe indices 2 and 4. Since 9 exceeds 3, keep 0 through 3. Probe 1 and 2. Since 4 is smaller than 9, keep 2 through 3. Scan those two and return index 2.

```mermaid
flowchart LR
    A[Indices 0 to 6] --> B[0 to 3] --> C[2 to 3] --> D[Index 2]
```

## Counterexample: When It Breaks

For [12, 1, 2, 3, 4, 5, 6], probes 2 and 4 favor the right. Discarding indices 0 through 2 loses 12. A second high point invalidates the reasoning.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <vector>
#include <stdexcept>
using namespace std;

size_t peak(const vector<int>& a) {
    if (a.empty()) throw invalid_argument("empty input");
    size_t lo = 0, hi = a.size() - 1;
    while (hi - lo >= 3) {
        size_t step = (hi - lo) / 3;
        size_t x = lo + step, y = hi - step;
        if (a[x] < a[y]) lo = x + 1;
        else hi = y - 1;
    }
    size_t best = lo;
    for (size_t i = lo + 1; i <= hi; ++i)
        if (a[i] > a[best]) best = i;
    return best;
}

int main() {
    cout << peak({1, 4, 9, 7, 3, 2, 0}) << '\n';
}
```

## Complexity Intuition

Each round removes roughly a third of n remaining positions. O(log n) time and O(1) extra space assume the shape is guaranteed. Checking that shape would take O(n) time.

## Common Beginner Pitfalls

- Stop before integer division makes the step zero.
- Return the position, which may differ from the height.

## Quick Self-Check

<details><summary>What if both probes have equal height?</summary>

Strict slopes put the peak between them, so dropping the right probe and everything beyond it is safe.

</details>

<details><summary>How many settings need the final scan?</summary>

At most three.

</details>
