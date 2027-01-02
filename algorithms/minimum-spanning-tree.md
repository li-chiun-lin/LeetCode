---
title: Minimum Spanning Tree
---

## Everyday Observation & Mental Model

Connect four cabins with cable. A spanning tree links every cabin without cycles. A minimum spanning tree (MST) has the smallest total cable cost among such trees.

## Before You Start

Review **Graph Theory**, **Tree**. This is a kind of **Tree**. The setting involves **Graph Theory**. The example grows one connected side with **Prim's Algorithm**. A priority queue gives the cheapest available link. Across any split of the vertices into two sides, a cheapest crossing edge is safe if no chosen edge crosses yet. Adding it to an optimal tree creates a cycle. Removing another crossing edge on that cycle restores a tree without increasing cost.

## Worked Trace

```mermaid
graph LR
    0[0] ---|4| 1[1]
    0[0] ---|2| 2[2]
    1[1] ---|1| 2[2]
    1[1] ---|5| 3[3]
    2[2] ---|3| 3[3]
```

1. Start at 0. Choose 0–2 for 2 over 0–1 for 4.
2. From {0, 2}, take 2–1 for 1. Total so far is 3.
3. Take 2–3 for 3 instead of 1–3 for 5. Three links cover four sites. Print `6`.

## Counterexample: When It Breaks

A triangle with costs 2 on 0–1, 2 on 0–2 and 1 on 1–2 has direct shortest routes from 0 costing 4 together. A spanning tree costs just 3 by using the link between 1 and 2.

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
    vector<vector<pair<int, int>>> g(n);
    for (auto [u, v, w] : edges) {
        if (u < 0 || v < 0 || u >= n || v >= n)
            throw invalid_argument("invalid endpoint");
        g[u].push_back({v, w});
        g[v].push_back({u, w});
    }
    if (n == 0) return;
    using Offer = pair<int, int>;
    priority_queue<Offer, vector<Offer>, greater<Offer>> heap;
    heap.push({0, 0});
    vector<bool> seen(n);
    long long total = 0;
    int count = 0;
    while (!heap.empty()) {
        auto [cost, u] = heap.top();
        heap.pop();
        if (seen[u]) continue;
        seen[u] = true;
        ++count;
        total += cost;
        for (auto [v, w] : g[u])
            if (!seen[v]) heap.push({w, v});
    }
    if (count == n) cout << total;
    else cout << "disconnected";
}

int main() {
    show(4, {{0, 1, 4}, {0, 2, 2}, {1, 2, 1}, {1, 3, 5}, {2, 3, 3}});
    cout << '\n';
}
```

## Complexity Intuition

V counts vertices and E counts input edges. The lists store both directions. Each edge offers at most one heap entry, and old offers can remain queued.

| Time | Extra space |
| --- | --- |
| O(V + E log(E + 2)) | O(V + E) |

## Common Beginner Pitfalls

- Count each selected edge once.
- A disconnected network has no spanning tree.

## Quick Self-Check

<details><summary>How many edges span five sites in a tree?</summary>

Four. Each edge merges two groups until only one remains.

</details>

<details><summary>Can two optimal trees differ?</summary>

Yes. Any two sides of an equal-cost triangle work.

</details>
