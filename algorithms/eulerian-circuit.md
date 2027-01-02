---
title: Eulerian Circuit
---

## Everyday Observation & Mental Model

A park ranger wants to inspect every trail once and return to the gate.

An undirected edge joins two vertices. Degree counts the ends of edges touching a vertex. Every arrival pairs with a departure except at the ends of an open trail (a walk without repeated edges). A circuit closes every pair. Build it by saving vertices as you run out of unused exits, then reverse that list.

## Before You Start

Review **Eulerian Path**, **Graph Theory**. Use undirected edges with endpoints numbered from zero. Parallel edges have separate identities and a loop contributes two ends. The stack holds the unfinished walk. Each edge has one shared used flag for both directions. With no edges we accept a stationary tour if a vertex exists.

## Worked Trace

```mermaid
flowchart LR
    A[0] --- B[1] --- C[2] --- A
```

Degrees in numerical order are 2, 2, 2. Start at 0. Taking the last available entry gives 0 → 2 → 1 → 0. Pop exhausted vertices in order 0, 1, 2, 0. Reversing gives the three-edge circuit.

## Counterexample: When It Breaks

Two disconnected triangles have only even degrees. No continuous walk can jump between the pieces. Check that the final list has one more vertex than the number of edges.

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
        if (g[start].empty()) start = u;
        if (g[u].size() % 2) odd.push_back(u);
    }
    if (odd.size() != 0) return {};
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
    for (int v : check(3, {{0,1}, {1,2}, {2,0}})) cout << v << ' ';
}
```

## Complexity Intuition

| Worst case | Time | Extra space |
| --- | --- | --- |
| C++ | O(V + E) | O(V + E) |

For V vertices and E edges, building the neighbor lists stores two entries per edge. Each entry is examined once at most. The walk stack can hold E + 1 vertices.

## Common Beginner Pitfalls

- Even degree need not equal two. Four exits can support two visits.
- Remove each neighbor entry even when its edge was already taken.

## Quick Self-Check

<details><summary>Can a vertex occur twice?</summary>

Yes. Only edge reuse is forbidden.

</details>

<details><summary>What happens with one edge between distinct vertices?</summary>

Both ends are odd, so no circuit exists.

</details>
