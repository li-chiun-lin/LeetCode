---
title: Articulation Point
---

## Everyday Observation & Mental Model

Close one room in a gallery and remove all its doorways. An articulation point is a room whose removal increases the number of connected pieces.

## Before You Start

Review **Depth-First Search**. The setting involves **Graph Theory**. Depth-first search numbers vertices on entry. The low value of a subtree is the earliest number reachable by descending within it and optionally using one edge back to an ancestor. A nonroot vertex u separates a child v when low[v] ≥ entry[u]. Returning to u itself cannot help once u disappears. A search root qualifies only with at least two direct search children.

## Worked Trace

```mermaid
graph LR
    0[0] --- 1[1]
    1[1] --- 2[2]
    2[2] --- 3[3]
    3[3] --- 1[1]
    3[3] --- 4[4]
```

1. Visit 0, 1, 2, 3, 4 in order, with matching entry numbers. Edge 3–1 lowers low[3] to 1.
2. Vertex 4 has low 4. Removing 3 strands 4, so mark 3.
3. Pass low 1 from 3 to 2. Vertex 2 has a bypass to 1. At 1, equality with low[2] marks 1. Root 0 has one child. Print `1 3`.

## Counterexample: When It Breaks

Treating the root like any other vertex would mark 0 here. Removing 0 leaves 1, 2, 3, 4 connected, so the piece count stays one.

## Standalone Reference Implementation

Number vertices from 0 through n − 1. Pass a list of undirected edges as (u, v) tuples. An empty graph prints no values. Use small examples with these recursive functions. Deep paths can exhaust the call stack.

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
    vector<int> entry(n, -1), low(n);
    vector<bool> cut(n);
    int timer = 0;
    function<void(int, int)> visit = [&](int u, int parent) {
        entry[u] = low[u] = timer++;
        bool skipped = false;
        int children = 0;
        for (int v : g[u]) {
            if (v == parent && !skipped) {
                skipped = true;
                continue;
            }
            if (entry[v] != -1) {
                low[u] = min(low[u], entry[v]);
                continue;
            }
            ++children;
            visit(v, u);
            low[u] = min(low[u], low[v]);
            if (parent != -1 && low[v] >= entry[u]) cut[u] = true;
        }
        if (parent == -1 && children >= 2) cut[u] = true;
    };
    for (int u = 0; u < n; ++u)
        if (entry[u] == -1) visit(u, -1);
    for (int u = 0; u < n; ++u)
        if (cut[u]) cout << u << ' ';
}

int main() {
    show(5, {{0, 1}, {1, 2}, {2, 3}, {3, 1}, {3, 4}});
    cout << '\n';
}
```

## Complexity Intuition

V counts vertices and E counts input edges. Every vertex starts one call. Each edge appears twice in the lists. At most V calls are active.

| Time | Extra space |
| --- | --- |
| O(V + E) | O(V + E) |

## Common Beginner Pitfalls

- Start a search in every untouched component.
- Count search children, since a neighbor may already be a descendant.
- Skip one parent edge so parallel edges still contribute.

## Quick Self-Check

<details><summary>Is a leaf ever a cut vertex?</summary>

No. Removing a vertex with one neighbor cannot separate other vertices.

</details>

<details><summary>What remains after removing 1?</summary>

Two pieces, {0} and {2, 3, 4}.

</details>
