---
title: Meet in the Middle
---

## Everyday Observation & Mental Model

Can a courier load exactly 10 kg by taking some parcels? Meet in the middle lists possible loads on each of two shelves and pairs loads that fill each other's gap.

## Before You Start

Divide and conquer splits the input. Enumeration lists every subset, including taking nothing. A hash table supports fast membership checks. Binary search on a sorted list is another way to check membership.

## Worked Trace

Split [2, 5, 4, 8] into [2, 5] and [4, 8]. Starting with zero, add each weight to every previous total. Left totals are [0, 2, 5, 7], right totals [0, 4, 8, 12]. The first left total needs 10, absent. The next needs 8, present.

```mermaid
flowchart LR
    A[Left 2] --> C[Load 10]
    B[Right 8] --> C
```

## Counterexample: When It Breaks

Demanding equal halves of 5 kg misses the fit because the right shelf cannot supply 5. The halves need complementary totals.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <vector>
#include <unordered_set>
using namespace std;

vector<long long> totals(const vector<int>& a, size_t lo, size_t hi) {
    vector<long long> out{0};
    for (size_t i = lo; i < hi; ++i) {
        size_t old = out.size();
        for (size_t j = 0; j < old; ++j)
            out.push_back(out[j] + a[i]);
    }
    return out;
}

bool fits(const vector<int>& a, int target) {
    size_t mid = a.size() / 2;
    auto right = totals(a, mid, a.size());
    unordered_set<long long> seen(right.begin(), right.end());
    for (long long x : totals(a, 0, mid))
        if (seen.count(target - x)) return true;
    return false;
}

int main() {
    cout << boolalpha << fits({2, 5, 4, 8}, 10) << '\n';
}
```

## Complexity Intuition

Let M = 2^⌈n/2⌉ for n parcels. Each list doubles per item, with at most M entries. Expected time and extra space are O(M). Severe hash collisions can increase time to O(M²).

## Common Beginner Pitfalls

- Freeze the old length to avoid using one parcel repeatedly.
- A set loses multiplicity if you need to count all ways.

## Quick Self-Check

<details><summary>What can an empty input make?</summary>

Only zero, from the empty subset.

</details>

<details><summary>Why avoid comparing all pairs of totals?</summary>

Their product brings the work back to 2^n comparisons.

</details>
