---
title: Borůvka's Algorithm
---

## Everyday Observation & Mental Model

Each island group nominates its cheapest ferry link to another group. Collect all nominations before merging groups. Repeat until everyone is connected.

## Before You Start

Review **Union-Find**, **Minimum Spanning Tree**. The setting involves **Minimum Spanning Tree**. Each vertex begins in its own connected group, or component. Follow parent pointers to find its root. Joining distinct roots attaches the smaller group to the larger one. Break cost ties by input position so all groups use one ordering. Across any split of the vertices into two sides, a cheapest crossing edge is safe if no chosen edge crosses yet. Adding it to an optimal tree creates a cycle. Removing another crossing edge on that cycle restores a tree without increasing cost.

## Worked Trace

```mermaid
graph LR
    0[0] ---|4| 1[1]
    0[0] ---|2| 2[2]
    1[1] ---|1| 2[2]
    1[1] ---|5| 3[3]
    2[2] ---|3| 3[3]
```

1. Group 0 nominates 0–2 for 2. Groups 1 and 2 both nominate 1–2 for 1. Group 3 nominates 2–3 for 3.
2. Process nominations in group order. Join 0–2, then 1–2. Skip the repeated 1–2.
3. Join 2–3. One round leaves one group and prints `6`.

## Counterexample: When It Breaks

With two islands and a single ferry costing 7, both groups nominate it. Summing nominations would charge 14. Recheck roots before paying.

## Standalone Reference Implementation

Number vertices from 0 through n − 1. Pass a list of undirected edges as (u, v, weight) tuples. An empty graph prints no values.

### C++

```cpp
#include <algorithm>
#include <functional>
#include <iostream>
#include <limits>
#include <numeric>
#include <queue>
#include <stdexcept>
#include <tuple>
#include <utility>
#include <vector>
using namespace std;

using Edge = tuple<int, int, int>;
void show(int n, const vector<Edge>& edges) {
    if (n < 0) throw invalid_argument("negative count");
    for (auto [u, v, w] : edges) {
        if (u < 0 || v < 0 || u >= n || v >= n)
            throw invalid_argument("invalid endpoint");
    }
    if (n == 0) return;
    vector<int> parent(n), size(n, 1);
    iota(parent.begin(), parent.end(), 0);
    auto root = [&](int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];
            x = parent[x];
        }
        return x;
    };
    auto join = [&](int a, int b) {
        a = root(a);
        b = root(b);
        if (a == b) return false;
        if (size[a] < size[b]) swap(a, b);
        parent[b] = a;
        size[a] += size[b];
        return true;
    };
    long long total = 0;
    int remaining = n - 1;
    while (remaining) {
        vector<size_t> best(n, edges.size());
        for (size_t i = 0; i < edges.size(); ++i) {
            auto [u, v, w] = edges[i];
            int a = root(u), b = root(v);
            if (a == b) continue;
            for (int r : {a, b})
                if (best[r] == edges.size() || w < get<2>(edges[best[r]]))
                    best[r] = i;
        }
        int before = remaining;
        for (size_t i : best) {
            if (i == edges.size()) continue;
            auto [u, v, w] = edges[i];
            if (join(u, v)) {
                total += w;
                --remaining;
            }
        }
        if (remaining == before) break;
    }
    if (remaining) cout << "disconnected";
    else cout << total;
}

int main() {
    show(4, {{0, 1, 4}, {0, 2, 2}, {1, 2, 1}, {1, 3, 5}, {2, 3, 3}});
    cout << '\n';
}
```

## Complexity Intuition

V counts vertices and E counts input edges. Each round scans vertices and edges. Groups with outgoing edges merge in sets of at least two, halving the active count or better. α is the slowly growing inverse Ackermann factor for root operations.

| Time | Extra space |
| --- | --- |
| O((V + E) α(V) log(V + 1)) amortized | O(V) |

## Common Beginner Pitfalls

- Reset nominations each round.
- Stop when a round makes no progress.

## Quick Self-Check

<details><summary>Why consider both endpoints?</summary>

Either group might need this link as its cheapest exit.

</details>

<details><summary>What does a stalled round mean with several groups left?</summary>

No edge connects those groups. A spanning tree is impossible.

</details>
