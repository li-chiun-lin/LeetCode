---
title: Shortest Path
---

## Everyday Observation & Mental Model

Count hops between shuttle stops. A shortest path minimizes total cost. When every hop costs one, explore all stops one hop away before any two hops away.

## Before You Start

Review **Graph Theory**, **Breadth-First Search**. The setting involves **Graph Theory**. A queue serves the earliest arrival first. A distance of −1 means unseen. The example prints distances from stop 0.

## Worked Trace

```mermaid
graph LR
    0[0] --- 1[1]
    0[0] --- 2[2]
    1[1] --- 3[3]
    2[2] --- 3[3]
    3[3] --- 4[4]
```

1. Start with queue [0] and distance 0 there.
2. Processing 0 enqueues 1 and 2 at distance 1.
3. Stop 1 discovers 3 at distance 2. Stop 2 sees 3 already marked.
4. Stop 3 discovers 4 at distance 3. The output is `0 1 1 2 3`. Following first discoveries gives one shortest route 0 → 1 → 3 → 4.

## Counterexample: When It Breaks

If 0–2 takes nine minutes and 0–1–2 takes one minute per leg, the direct hop wins on hops but loses on time. Use **Dijkstra's Algorithm** for nonnegative unequal times.

## Standalone Reference Implementation

Number vertices from 0 through n − 1. Pass a list of undirected edges as (u, v) tuples. An empty graph prints no values.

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
        g[v].push_back(u);
    }
    if (n == 0) return;
    vector<int> dist(n, -1);
    queue<int> q;
    dist[0] = 0;
    q.push(0);
    while (!q.empty()) {
        int u = q.front();
        q.pop();
        for (int v : g[u]) {
            if (dist[v] != -1) continue;
            dist[v] = dist[u] + 1;
            q.push(v);
        }
    }
    for (int x : dist) cout << x << ' ';
}

int main() {
    show(5, {{0, 1}, {0, 2}, {1, 3}, {2, 3}, {3, 4}});
    cout << '\n';
}
```

## Complexity Intuition

V counts vertices and E counts input edges. Each stop enters the queue once at most. Scanning the lists examines each reachable edge twice.

| Time | Extra space |
| --- | --- |
| O(V + E) | O(V + E) |

## Common Beginner Pitfalls

- Mark on enqueue so two parents cannot enqueue the same child.
- Save a predecessor on first discovery if you need to print a route.

## Quick Self-Check

<details><summary>Why can't a shorter route arrive later?</summary>

The queue processes distances in increasing layers. A shorter route would have reached the preceding layer earlier.

</details>

<details><summary>What if edge 3–4 disappears?</summary>

Stop 4 keeps −1.

</details>
