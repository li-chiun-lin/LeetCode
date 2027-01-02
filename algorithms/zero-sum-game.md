---
title: Zero-Sum Game
---

## Everyday Observation & Mental Model

At a school fair, two teams transfer points after each round. If Red earns four points, Blue loses four. A zero-sum game has payoffs that add to zero in every outcome, so one score describes both sides.

## Before You Start

Start with **Game Theory**. Red chooses a row, then Blue sees it and chooses a column. Each entry shows Red's net gain. Blue maximizes its own gain by minimizing Red's.

## Worked Trace

| Red choice | Blue left | Blue right | Lowest Red gain |
| --- | --- | --- | --- |
| Ribbon | 4 | -2 | -2 |
| Badge | 1 | 3 | 1 |

Blue answers ribbon with right and badge with left. Red chooses badge because 1 exceeds -2. This **maximin** value is the largest guaranteed minimum. The resulting gains are 1 and -1.

```mermaid
flowchart LR
A[Red] --> R[Ribbon] --> X[Blue picks right: minus 2]
A --> B[Badge] --> Y[Blue picks left: plus 1]
```

## Counterexample: When It Breaks

A sponsor awarding both teams two bonus points gives gains (2, 2) for that outcome. Negating Red's score would incorrectly predict a loss for Blue.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <vector>

int guarantee(const std::vector<std::vector<int>>& scores) {
    if (scores.empty() || scores.front().empty())
        throw std::invalid_argument("missing moves");
    int best = scores.front().front();
    bool first = true;
    for (const auto& row : scores) {
        if (row.size() != scores.front().size())
            throw std::invalid_argument("unequal rows");
        int low = *std::min_element(row.begin(), row.end());
        if (first || low > best) best = low;
        first = false;
    }
    return best;
}

int main() {
    std::cout << guarantee({{4,-2}, {1,3}});
}
```

## Complexity Intuition

| Language | Time | Extra space |
| --- | --- | --- |
| C++ | O(r × c) | O(1) |

Each of r rows has c entries. The scan retains one row minimum at a time.

## Common Beginner Pitfalls

- A negative guarantee can still be the best available outcome.
- With simultaneous hidden choices, randomizing over rows may improve the guarantee in expectation.

## Quick Self-Check

<details><summary>What does Red gaining -2 mean?</summary>

Blue gains 2.

</details>

<details><summary>What if only ribbon is available?</summary>

Blue chooses right, leaving Red with -2.

</details>
