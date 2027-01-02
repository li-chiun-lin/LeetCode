---
title: Kosaraju's Algorithm
---

## Everyday Observation & Mental Model

A courier follows one-way corridors. Group rooms that allow round trips by making two tours, first to record when exploration finishes and then to collect groups.

## Before You Start

Review **Depth-First Search**, **Strongly Connected Component**. The setting involves **Strongly Connected Component**. A strongly connected component (SCC) is a largest possible group around a given vertex in which every member can reach every other along arrows. Record a vertex after exploring its outgoing neighbors. Across a link between distinct groups, the upstream group finishes last among the two. If reached first it explores downstream, and if reached second it finds downstream already finished.

## Worked Trace

```mermaid
graph LR
    0[0] --> 1[1]
    1[1] --> 0[0]
    1[1] --> 2[2]
    2[2] --> 3[3]
    3[3] --> 2[2]
    3[3] --> 4[4]
```

1. Starting at 0, depth-first search descends through 1, 2, 3, 4. Finish order is 4, 3, 2, 1, 0.
2. Reverse every edge. Start at 0 in decreasing finish order and print `0 1`. The reversed link 2 → 1 cannot leak into 2.
3. Skip visited 1. Start at 2 and print `2 3`. Finally print `4`.

## Counterexample: When It Breaks

On just 0 → 1, finish order is 1, 0. Starting the reversed search at 1 in that same order follows 1 → 0 and incorrectly combines both rooms.

## Standalone Reference Implementation

Number vertices from 0 through n − 1. Pass a list of directed edges as (u, v) tuples. An empty graph prints no values. Use small examples with these recursive functions. Deep paths can exhaust the call stack.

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
    vector<vector<int>> back(n);
    for (auto [u, v] : edges) back[v].push_back(u);
    vector<bool> seen(n);
    vector<int> order;
    function<void(int)> finish = [&](int u) {
        seen[u] = true;
        for (int v : g[u])
            if (!seen[v]) finish(v);
        order.push_back(u);
    };
    function<void(int)> collect = [&](int u) {
        seen[u] = true;
        cout << u << ' ';
        for (int v : back[u])
            if (!seen[v]) collect(v);
    };
    for (int u = 0; u < n; ++u)
        if (!seen[u]) finish(u);
    fill(seen.begin(), seen.end(), false);
    reverse(order.begin(), order.end());
    for (int u : order) {
        if (seen[u]) continue;
        collect(u);
        cout << '\n';
    }
}

int main() {
    show(5, {{0, 1}, {1, 0}, {1, 2}, {2, 3}, {3, 2}, {3, 4}});
    cout << '\n';
}
```

## Complexity Intuition

V counts vertices and E counts input edges. Each pass scans every list once. Both graphs, the finish list and up to V recursive calls fit in this bound.

| Time | Extra space |
| --- | --- |
| O(V + E) | O(V + E) |

## Common Beginner Pitfalls

- Reset visited flags between passes.
- Record exits, since entry order need not separate groups.

## Quick Self-Check

<details><summary>Why reverse the edges?</summary>

The next upstream group has no reversed edge to another unvisited group.

</details>

<details><summary>How do isolated rooms appear?</summary>

Each starts a separate search and prints on its own line.

</details>
