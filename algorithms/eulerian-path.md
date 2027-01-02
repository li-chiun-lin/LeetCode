---
title: Eulerian Path
---

## Everyday Observation & Mental Model

A painter wants to stripe every lane once and may finish at a different corner.

An undirected edge joins two vertices. Degree counts the ends of edges touching a vertex. Every arrival pairs with a departure except at the ends of an open trail (a walk without repeated edges). An Eulerian path allows either zero or two odd degrees. With two, begin at either odd vertex.

## Before You Start

Review **Graph Theory**, **Depth-First Search**. Use undirected edges with endpoints numbered from zero. Parallel edges have separate identities and a loop contributes two ends. The stack holds the unfinished walk. Each edge has one shared used flag for both directions. With no edges we require at least one vertex for a stationary walk.

## Worked Trace

```mermaid
flowchart LR
    A[0] --- B[1] --- C[2] --- A
    A --- D[3]
```

Degrees in numerical order are 3, 2, 2, 1. Start at 0 and take 0 → 3 first. Save 3 when stuck. Resume from 0 along 0 → 2 → 1 → 0. The saved list becomes 3, 0, 1, 2, 0. Reverse it to get 0 → 2 → 1 → 0 → 3.

## Counterexample: When It Breaks

A lone edge beside a disconnected triangle has exactly two odd endpoints. No continuous walk can jump between the pieces. Check that the final list has one more vertex than the number of edges.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <iostream>
#include <vector>
#include <queue>
#include <functional>
#include <stdexcept>
#include <utility>
using namespace std;
using Matrix = vector<vector<int>>;

vector<int> check(int n, const vector<pair<int,int>>& edges) {
    if (n <= 0) return {};
    vector<vector<pair<int,size_t>>> g(n);
    for (size_t id = 0; id < edges.size(); ++id) {
        auto [u,v] = edges[id];
        if (min(u,v) < 0 || max(u,v) >= n) return {};
        g[u].push_back({v,id});
        g[v].push_back({u,id});
    }
    int start = 0;
    vector<int> odd;
    for (int u = 0; u < n; ++u) {
        if (!g[u].empty()) start = u;
        if (g[u].size() % 2) odd.push_back(u);
    }
    if (!odd.empty() && odd.size() != 2) return {};
    if (!odd.empty()) start = odd.front();
    vector<int> st{start};
    vector<bool> used(edges.size());
    vector<int> route;
    while (!st.empty()) {
        int u = st.back();
        if (g[u].empty()) {
            route.push_back(u);
            st.pop_back();
            continue;
        }
        auto [v,id] = g[u].back();
        g[u].pop_back();
        if (!used[id]) {
            used[id] = true;
            st.push_back(v);
        }
    }
    if (route.size() != edges.size() + 1) return {};
    reverse(route.begin(), route.end());
    return route;
}

int main() {
    for (int v : check(4, {{0,1}, {1,2}, {2,0}, {0,3}})) cout << v << ' ';
}
```

## Complexity Intuition

| Worst case | Time | Extra space |
| --- | --- | --- |
| C++ | O(V + E) | O(V + E) |

For V vertices and E edges, building the neighbor lists stores two entries per edge. Each entry is examined once at most. The walk stack can hold E + 1 vertices.

## Common Beginner Pitfalls

- Start at an odd vertex when there are two. An even start would leave the wrong endpoints.
- Remove each neighbor entry even when its edge was already taken.

## Quick Self-Check

<details><summary>Can a vertex occur twice?</summary>

Yes. Only edge reuse is forbidden.

</details>

<details><summary>What happens with one edge between distinct vertices?</summary>

The edge itself gives an open trail.

</details>
