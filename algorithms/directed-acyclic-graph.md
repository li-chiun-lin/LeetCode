---
title: Directed Acyclic Graph
---

## Everyday Observation & Mental Model

Draw arrows between stages of a newsletter. Writing and photography feed layout, then layout feeds printing. A directed acyclic graph (DAG) has arrows and no way to follow one or more arrows back to where you started.

## Before You Start

Review **Graph Theory**. Indegree counts incoming arrows. Queue every vertex with zero remaining indegree. Removing a ready vertex erases its outgoing requirements. If work remains with no ready vertex, following remaining prerequisites backward must eventually repeat a vertex, proving a cycle.

## Worked Trace

```mermaid
graph LR
    0[0] --> 2[2]
    1[1] --> 2[2]
    2[2] --> 3[3]
```

1. Incoming counts are [0, 0, 2, 1]. Start the queue with 0 and 1.
2. Remove 0. Vertex 2 still needs 1. Remove 1 and enqueue 2.
3. Remove 2 to release 3. Finally remove 3. All four vertices came out, so print `DAG`. The removal order witnesses that every arrow points forward.

## Counterexample: When It Breaks

Add printing → writing. Photography can still run first, yet writing, layout and printing form a cycle. One ready vertex does not prove acyclicity.

## Standalone Reference Implementation

Number vertices from 0 through n − 1. Pass a list of directed edges as (u, v) tuples. An empty graph prints no values.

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

using Edge = pair<int, int>;
void show(int n, const vector<Edge>& edges) {
    if (n < 0) throw invalid_argument("negative count");
    vector<vector<int>> g(n);
    for (auto [u, v] : edges) {
        if (u < 0 || v < 0 || u >= n || v >= n)
            throw invalid_argument("invalid endpoint");
        g[u].push_back(v);
    }
    if (n == 0) return;
    vector<size_t> degree(n);
    for (auto [u, v] : edges) ++degree[v];
    queue<int> ready;
    for (int u = 0; u < n; ++u)
        if (degree[u] == 0) ready.push(u);
    vector<int> order;
    while (!ready.empty()) {
        int u = ready.front();
        ready.pop();
        order.push_back(u);
        for (int v : g[u])
            if (--degree[v] == 0) ready.push(v);
    }
    if (order.size() != g.size()) cout << "cycle";
    else cout << "DAG";
}

int main() {
    show(4, {{0, 2}, {1, 2}, {2, 3}});
    cout << '\n';
}
```

## Complexity Intuition

V counts vertices and E counts input edges. Each arrow contributes one count and at most one decrement. A vertex becomes ready at most once.

| Time | Extra space |
| --- | --- |
| O(V + E) | O(V + E) |

## Common Beginner Pitfalls

- Keep arrow directions when testing cycles.
- Include isolated stages in the initial queue.

## Quick Self-Check

<details><summary>Can a DAG have two sources?</summary>

Yes. Both 0 and 1 have no incoming edges.

</details>

<details><summary>Is every DAG a tree?</summary>

No. A DAG may have disconnected parts or several parents per vertex.

</details>
