---
title: Divide and Conquer
---

## Everyday Observation & Mental Model

Two helpers each find the warmest reading on part of a weather chart. Compare their winners to find the overall maximum. Divide and conquer repeats that split until each part is trivial.

## Before You Start

Recursion means calling the same function on a smaller input. A base case supplies an answer directly. The range [lo, hi) includes lo and excludes hi.

## Worked Trace

Split [4, 8, 3] at index 1. The left range [0, 1) returns 4. The right range [1, 3) compares 8 and 3 and returns 8. The final comparison picks 8.

```mermaid
flowchart LR
    A[4] --> D[Overall 8]
    B[8] --> E[Right winner 8]
    C[3] --> E
    E --> D
```

## Counterexample: When It Breaks

Reusing [mid, hi) with no single-element base case makes [0, 1) call itself forever because mid is zero.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <algorithm>
#include <vector>
#include <stdexcept>
using namespace std;

int peakRange(const vector<int>& a, size_t lo, size_t hi) {
    if (hi - lo == 1) return a[lo];
    size_t mid = lo + (hi - lo) / 2;
    return max(peakRange(a, lo, mid), peakRange(a, mid, hi));
}

int warmest(const vector<int>& a) {
    if (a.empty()) throw invalid_argument("no readings");
    return peakRange(a, 0, a.size());
}

int main() {
    cout << warmest({4, 8, 3}) << '\n';
}
```

## Complexity Intuition

For n readings, n leaves feed n−1 comparisons, giving O(n) time. Halving limits active calls to O(log n) extra space. The function shares the original array without copying it.

## Common Beginner Pitfalls

- Keep the midpoint in exactly one half.
- Zero is a bad default maximum on a freezing day.

## Quick Self-Check

<details><summary>What does a single reading cost?</summary>

One base case and no comparisons.

</details>

<details><summary>Why can the losing half discard its other readings?</summary>

Every reading there is at most its local winner.

</details>
