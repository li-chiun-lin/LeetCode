---
title: Brute-Force Search
---

## Everyday Observation & Mental Model

A parcel desk wants the two boxes closest in weight. Brute force tests every eligible pair and keeps the smallest gap. Its guarantee comes from exhausting the choices.

## Before You Start

A loop repeats a check. The absolute difference is the distance between two numbers, always zero or positive.

## Worked Trace

For weights [9, 3, 7], compare 9 with 3 for gap 6. Comparing 9 with 7 improves the best to 2. Comparing 3 with 7 gives 4, so return 2.

```mermaid
flowchart LR
    A[Gap 6] --> B[Best 2] --> C[Gap 4 keeps 2]
```

## Counterexample: When It Breaks

Checking neighboring boxes alone gives gaps 6 and 4. The best pair sits at opposite ends of this unsorted shelf.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <vector>
#include <cstdlib>
using namespace std;

long long closest(const vector<int>& w) {
    if (w.size() < 2) return -1;
    long long best = llabs(1LL * w[0] - w[1]);
    for (size_t i = 0; i < w.size(); ++i)
        for (size_t j = i + 1; j < w.size(); ++j) {
            long long gap = llabs(1LL * w[i] - w[j]);
            if (gap < best) best = gap;
        }
    return best;
}

int main() {
    cout << closest({9, 3, 7}) << '\n';
}
```

## Complexity Intuition

The loops test n(n−1)/2 pairs for n weights, taking O(n²) time. Only indices and numbers persist, so extra space is O(1).

## Common Beginner Pitfalls

- Subtract in a wider type before taking the absolute value.
- Starting the best gap at zero prevents any positive answer.

## Quick Self-Check

<details><summary>Why return −1 for one box?</summary>

No pair exists and a real gap cannot be negative.

</details>

<details><summary>Can equal weights win?</summary>

Yes. Two distinct boxes can have gap zero.

</details>
