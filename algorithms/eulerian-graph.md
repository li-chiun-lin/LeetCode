---
title: Eulerian Graph
---

## Everyday Observation & Mental Model

Can a mail cart cover each corridor once and get back to its depot?

An undirected edge joins two vertices. Degree counts the ends of edges touching a vertex. Every arrival pairs with a departure except at the ends of an open trail (a walk without repeated edges). An Eulerian graph has a closed trail using every edge. Test whether all degrees are even and all vertices touching edges are connected.

## Before You Start

Review **Graph Theory**. Use undirected edges with endpoints numbered from zero. Parallel edges have separate identities and a loop contributes two ends. A stack explores neighbors from one active vertex. Ignore isolated vertices when testing reachability. With no edges we accept a stationary tour if a vertex exists.

## Worked Trace

```mermaid
flowchart LR
    A[0] --- B[1] --- C[2] --- A
```

Degrees in numerical order are 2, 2, 2. From 0, mark 1 and 2. Both lead only to marked vertices. All three active vertices are reached and none is odd. The test passes.

## Counterexample: When It Breaks

Two disconnected triangles have only even degrees. No continuous walk can jump between the pieces. This is why the degree test alone is insufficient.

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

bool check(int n, const vector<pair<int,int>>& edges) {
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
    if (odd.size() != 0) return {};
    if (!odd.empty()) start = odd.front();
    vector<int> st{start};
    vector<bool> seen(n);
    seen[start] = true;
    while (!st.empty()) {
        int u = st.back();
        st.pop_back();
        for (auto [v,id] : g[u]) {
            if (!seen[v]) {
                seen[v] = true;
                st.push_back(v);
            }
        }
    }
    for (int u = 0; u < n; ++u)
        if (!g[u].empty() && !seen[u]) return false;
    return true;
}

int main() {
    cout << check(3, {{0,1}, {1,2}, {2,0}});
}
```

## Complexity Intuition

| Worst case | Time | Extra space |
| --- | --- | --- |
| C++ | O(V + E) | O(V + E) |

For V vertices and E edges, building the neighbor lists stores two entries per edge. Each entry is examined once at most. Marking on insertion limits the stack to V entries.

## Common Beginner Pitfalls

- Even degree need not equal two. Four exits can support two visits.
- An isolated vertex contributes no edges to cover.

## Quick Self-Check

<details><summary>Can a vertex occur twice?</summary>

Yes. Only edge reuse is forbidden.

</details>

<details><summary>What happens with one edge between distinct vertices?</summary>

Both ends are odd, so no circuit exists.

</details>
