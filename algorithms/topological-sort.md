---
title: Topological Sort
---

## Everyday Observation & Mental Model

Bake bread with tasks 0 (mix dough), 1 (heat oven), 2 (bake), 3 (cool). A topological order lists each prerequisite before its dependent task.

## Before You Start

Review **Directed Acyclic Graph**, **Queue**, **Depth-First Search**. The setting involves **Directed Acyclic Graph**. Indegree counts incoming arrows. Queue every vertex with zero remaining indegree. Removing a ready vertex erases its outgoing requirements. If work remains with no ready vertex, following remaining prerequisites backward must eventually repeat a vertex, proving a cycle.

## Worked Trace

```mermaid
graph LR
    0[0] --> 2[2]
    1[1] --> 2[2]
    2[2] --> 3[3]
```

1. Incoming counts are [0, 0, 2, 1]. Start the queue with 0 and 1.
2. Remove 0. Vertex 2 still needs 1. Remove 1 and enqueue 2.
3. Remove 2 to release 3. Finally remove 3. Print `0 1 2 3`. Swapping the first two also works.

## Counterexample: When It Breaks

Add 3 → 2. Tasks 2 and 3 now wait for each other. The prefix 0, 1 hides the cycle if you forget to check the output length.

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
    else for (int u : order) cout << u << ' ';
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

- Read u → v as u before v.
- Count duplicate arrows consistently when adding and removing requirements.

## Quick Self-Check

<details><summary>Can 2 come first?</summary>

No. Both 0 and 1 must precede it.

</details>

<details><summary>When is the order unique?</summary>

For a DAG, exactly one vertex must be ready at every choice.

</details>
