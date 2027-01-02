---
title: Binary Lifting
---

## Everyday Observation & Mental Model

A museum folder has a parent folder. Save shortcuts to ancestors one, two, four and eight folders up. Binary lifting combines those shortcuts to travel an exact distance.

## Before You Start

Review bit manipulation and depth-first search, which explores one branch before returning. Here parents already precede children, so no traversal is needed. A rooted tree is a directed acyclic graph when arrows point upward. Each nonroot must have one parent. Folder 0 points to itself for convenience.

## Worked Trace

In the chain below, ask for five steps from 6. Since 5 = 1 + 4, move to 5, skip the two-step shortcut, then jump to 1. The four-step jump from 5 comes from joining 5 → 3 and 3 → 1.

```mermaid
flowchart TD
    A["6"] --> B["5"] --> C["4"] --> D["3"] --> E["2"] --> F["1"] --> G["0"]
    B -. four steps .-> F
```

## Counterexample: When It Breaks

Following the root’s self-link can hide an impossible request. Seven steps from 6 should report missing. Check depth, the number of edges to the root, first.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <vector>
class Jumps {
    std::vector<std::vector<int>> up;
    std::vector<std::size_t> depth;
public:
    explicit Jumps(const std::vector<int>& p) : up{p}, depth(p.size()) {
        if (p.empty() || p[0] != 0) throw std::invalid_argument("root");
        for (std::size_t i = 1; i < p.size(); ++i) {
            if (p[i] < 0 || std::size_t(p[i]) >= i)
                throw std::invalid_argument("parent");
            depth[i] = depth[p[i]] + 1;
        }
        for (auto n = p.size(); n > 1; n /= 2) {
            const auto& prev = up.back();
            std::vector<int> row;
            for (int v : prev) row.push_back(prev[v]);
            up.push_back(std::move(row));
        }
    }
    int ancestor(int v, int k) const {
        if (v < 0 || std::size_t(v) >= depth.size() || k < 0)
            throw std::invalid_argument("query");
        if (std::size_t(k) > depth[v]) return -1;
        for (int j = 0; k; ++j, k >>= 1)
            if (k & 1) v = up[j][v];
        return v;
    }
};

int main() {
    Jumps j({0,0,1,2,3,4,5});
    std::cout << j.ancestor(6,5) << '\n';
}
```

## Complexity Intuition

| Operation | Time | Extra space |
| --- | --- | --- |
| Build for n nodes | O(n log n) | O(n log n) |
| Query | O(log(k + 2)) | O(1) |

Each row doubles the jump for every node. A query inspects one bit per iteration.

## Common Beginner Pitfalls

- Use the previous row twice to double distance.
- A zero step count leaves the node unchanged.

## Quick Self-Check

<details><summary>Which jumps make six?</summary>

Two and four.

</details>

<details><summary>Can one parent table represent every path in a graph with multiple parents?</summary>

No. It selects just one upward route.

</details>
