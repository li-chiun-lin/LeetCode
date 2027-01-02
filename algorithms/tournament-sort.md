---
title: Tournament Sort
---

## Everyday Observation & Mental Model

Four train platforms each post a departure time. Compare pairs and send the earlier time forward until one winner remains. After announcing that train, erase its entry and replay only comparisons on its path. Other matches still have the same contestants.

## Before You Start

Review binary trees and heap priority queues. Both put a minimum at the root. In this array sorting method the leaves (bottom positions) hold contestants, and each internal position records the winning input index. The code reserves slot zero and uses n as an absent index for n times.

## Worked Trace

For [7, 4, 6, 2], slots 4 through 7 store indices 0 through 3. The pair winners have times 4 and 2, so the root reports 2. Clear slot 7. Its sibling 6 advances and loses to 4. Clear slot 5 after reporting 4. Now 7 faces 6. Report 6, then 7. The bracket has four leaves and three match positions.

```mermaid
flowchart LR
    A["7 vs 4"] --> B["4 vs 2"]
    C["6 vs 2"] --> B
    B --> D["Winner 2"]
```

## Counterexample: When It Breaks

Replacing the winner with zero fails for [5, 8]. Zero wins the replay and creates a fake departure. Mark an index absent and always let a real entry beat it.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <vector>
#include <stdexcept>

std::vector<int> tournament(const std::vector<int>& a) {
    const std::size_t n = a.size();
    if (!n) return {};
    std::vector<std::size_t> tree;
    std::size_t base = 1;
    while (base < n) {
        if (base > tree.max_size() / 2) throw std::length_error("tree");
        base *= 2;
    }
    if (base > tree.max_size() / 2) throw std::length_error("tree");
    tree.assign(2 * base, n);
    for (std::size_t i = 0; i < n; ++i) tree[base + i] = i;
    auto replay = [&](std::size_t p) {
        auto x = tree[2 * p], y = tree[2 * p + 1];
        if (x == n) tree[p] = y;
        else if (y == n || a[x] <= a[y]) tree[p] = x;
        else tree[p] = y;
    };
    for (std::size_t p = base - 1; p > 0; --p) replay(p);
    std::vector<int> out;
    while (tree[1] != n) {
        auto winner = tree[1];
        out.push_back(a[winner]);
        auto p = base + winner;
        tree[p] = n;
        while (p > 1) {
            p /= 2;
            replay(p);
        }
    }
    return out;
}

int main() {
    auto a = tournament({7, 4, 6, 2});
    for (int x : a) std::cout << x << ' ';
}
```

## Complexity Intuition

Round the leaf count up to the next power of two, keeping it below 2n for n positive entries. Building the bracket takes O(n). Each of n removals replays O(log n) matches, for O(n log n) total time and O(n) extra space including output.

## Common Beginner Pitfalls

- Keep the winning index so duplicate times can be removed separately.
- Build from the bottom up so both child results are ready before each match.

## Quick Self-Check

<details><summary>How many leaves are reserved for five trains?</summary>

Eight, including three absent entries.

</details>

<details><summary>What happens with a single train?</summary>

The root is its leaf. Clearing it ends the loop without a replay.

</details>
