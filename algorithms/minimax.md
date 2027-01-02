---
title: Minimax
---

## Everyday Observation & Mental Model

At a festival, you choose a gate and a rival chooses the lane behind it. Your score depends on the lane. **Minimax** evaluates alternating decisions using the largest score on your turns and the smallest on your rival's.

## Before You Start

Review **Recursion**, **Depth-First Search** and **Game Theory**. This game has visible moves, opposing goals and no chance events. A leaf is an ending with a known score from your perspective.

## Worked Trace

The four leaves in left-to-right order are 8, 2, 4, 5. Search the entire west branch before entering east.

- West returns min(8, 2) = 2.
- East returns min(4, 5) = 4.
- The root, your opening decision, returns max(2, 4) = 4. Choose east.

The code splits a range into equal halves. Its upper index is excluded. A power of two leaves gives every decision exactly two children at the same level.

```mermaid
flowchart LR
A[Max: 4] --> B[West min: 2]
A --> C[East min: 4]
B --> D[8]
B --> E[2]
C --> F[4]
C --> G[5]
```

## Counterexample: When It Breaks

If a fair spinner picks the lane, west averages (8 + 2) / 2 = 5 and east averages 4.5. A chance decision needs a weighted average, which changes the preferred gate.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <vector>

int minimax(const std::vector<int>& scores) {
    auto n = scores.size();
    if (!n || (n & (n - 1)) != 0)
        throw std::invalid_argument("need a power of two leaves");
    auto visit = [&](auto&& self, std::size_t lo, std::size_t hi, bool high) -> int {
        if (hi - lo == 1) return scores[lo];
        auto mid = lo + (hi - lo) / 2;
        int a = self(self, lo, mid, !high);
        int b = self(self, mid, hi, !high);
        return high ? std::max(a, b) : std::min(a, b);
    };
    return visit(visit, 0, n, true);
}

int main() {
    std::cout << minimax({8,2,4,5});
}
```

## Complexity Intuition

| Language | Time | Extra space |
| --- | --- | --- |
| C++ | O(n) | O(log n) |

For n leaves the full tree has n − 1 decisions. Only one path of recursive calls is active at once. Indices avoid copying ranges. The bit test rejects positive lengths with more than one set bit.

## Common Beginner Pitfalls

- Alternate the decision rule at every level.
- Keep scores in the same player's units even on minimizing turns.

## Quick Self-Check

<details><summary>Why ignore the chance of scoring 8?</summary>

The rival can force 2 on that branch.

</details>

<details><summary>How many nodes does this trace visit?</summary>

Seven, including four leaves and three decisions.

</details>
