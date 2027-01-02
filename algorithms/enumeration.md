---
title: Enumeration
---

## Everyday Observation & Mental Model

A café offers a tasting of two different teas. Listing every possible selection exactly once is enumeration. Give each pair a fixed order by putting the earlier menu entry first.

## Before You Start

An array stores entries in numbered positions, starting at zero. Use positions as identities even when labels repeat.

## Worked Trace

For mint, rose and lime, fix position 0 and visit 1 then 2. That prints mint/rose and mint/lime. Fix 1 and visit 2 for rose/lime. Position 2 has no later partner.

```mermaid
flowchart LR
    A[Mint] --> B[Rose]
    A --> C[Lime]
    B --> C
```

## Counterexample: When It Breaks

Starting both loops at zero prints mint/mint and also prints rose/mint after mint/rose. Requiring i < j excludes both mistakes.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <vector>
#include <string>
using namespace std;

void pairs(const vector<string>& menu) {
    for (size_t i = 0; i < menu.size(); ++i)
        for (size_t j = i + 1; j < menu.size(); ++j)
            cout << menu[i] << "/" << menu[j] << '\n';
}

int main() {
    pairs({"mint", "rose", "lime"});
}
```

## Complexity Intuition

For n entries there are n(n−1)/2 pairs. With short fixed-size labels, printing takes O(n²) time and the loops use O(1) extra space.

## Common Beginner Pitfalls

- Storing the output would require space for every pair.
- An empty or single-entry menu correctly prints nothing.

## Quick Self-Check

<details><summary>How many pairs from four entries?</summary>

Three plus two plus one gives six.

</details>

<details><summary>What if serving order matters?</summary>

Visit every j except i for each i. Both orders now count.

</details>
