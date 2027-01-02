---
title: Lowest Common Ancestor
---

## Everyday Observation & Mental Model

Two folders sit inside a filing cabinet. The smallest folder containing both is their lowest common ancestor (LCA). A folder counts as containing itself.

## Before You Start

A rooted tree has one path from the root to each node. Depth counts edges along that path. Depth-first search can record parents as it visits children. Here an array already gives each parent, with root 0 pointing to itself and parents numbered before children.

## Worked Trace

Find the LCA of 4 and 2. Their depths are 3 and 2. Raise 4 to 3 to match depths. Now raise 3 and 2 together. Both reach 1, the first shared folder.

```mermaid
flowchart TD
    A["0"] --> B["1"]
    B --> C["2"]
    B --> D["3"]
    D --> E["4"]
```

## Counterexample: When It Breaks

Moving both immediately sends (4, 2) to (3, 1), then (1, 0), then (0, 0). This misses 1 because the walks started at different depths.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <vector>
int lca(const std::vector<int>& p, int a, int b) {
    if (p.empty() || p[0] != 0) throw std::invalid_argument("root");
    if (a < 0 || b < 0 || std::size_t(std::max(a,b)) >= p.size())
        throw std::out_of_range("node");
    for (std::size_t i = 1; i < p.size(); ++i)
        if (p[i] < 0 || std::size_t(p[i]) >= i)
            throw std::invalid_argument("parent");
    auto depth = [&](int v) {
        int d = 0;
        while (v) { v = p[v]; ++d; }
        return d;
    };
    int x = depth(a), y = depth(b);
    while (x > y) { a = p[a]; --x; }
    while (y > x) { b = p[b]; --y; }
    while (a != b) { a = p[a]; b = p[b]; }
    return a;
}

int main() {
    std::cout << lca({0,0,1,1,3}, 4, 2) << '\n';
}
```

## Complexity Intuition

| Operation | Time | Extra space |
| --- | --- | --- |
| Parent walks alone | O(h + 1) | O(1) |
| Complete call | O(n) | O(1) |

Height h is the greatest depth. Walks take at most a few passes up that height. Each call also validates all n entries.

## Common Beginner Pitfalls

- Compare nodes before moving again or you may skip the answer.
- Compare folder identifiers even if names repeat.

## Quick Self-Check

<details><summary>What is the LCA of 3 and 4?</summary>

3, because it already contains 4.

</details>

<details><summary>Why must equal-depth walks meet?</summary>

At worst both arrive at the root simultaneously.

</details>
