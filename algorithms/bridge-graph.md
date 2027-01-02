---
title: Bridge (Graph)
---

## Everyday Observation & Mental Model

Close one footpath in a garden while keeping both endpoints. A bridge is an edge whose removal increases the number of connected pieces.

## Before You Start

Review **Depth-First Search**. The setting involves **Graph Theory**. Depth-first search numbers vertices on entry. The low value of a subtree is the earliest number reachable by descending within it and optionally using one edge back to an ancestor. A search edge from u to child v is a bridge exactly when low[v] > entry[u]. Even a return to u itself supplies a bypass.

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
2. Vertex 4 has low 4. Since 4 > 3, print `3 4`.
3. Pass low 1 from 3 to 2. Neither 2–3 nor 1–2 qualifies. At 0, low[1] = 1 > 0, so print `0 1`.

## Counterexample: When It Breaks

Two parallel paths connect 0 and 1. Skipping every edge back to the parent hides the second path and falsely reports a bridge. Skip exactly one copy.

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
    int timer = 0;
    function<void(int, int)> visit = [&](int u, int parent) {
        entry[u] = low[u] = timer++;
        bool skipped = false;
        for (int v : g[u]) {
            if (v == parent && !skipped) {
                skipped = true;
                continue;
            }
            if (entry[v] != -1) {
                low[u] = min(low[u], entry[v]);
                continue;
            }
            visit(v, u);
            low[u] = min(low[u], low[v]);
            if (low[v] > entry[u]) cout << u << ' ' << v << '\n';
        }
    };
    for (int u = 0; u < n; ++u)
        if (entry[u] == -1) visit(u, -1);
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
- Use strict inequality because equality gives an alternate way back.
- Compare with the parent's entry time after the child returns.

## Quick Self-Check

<details><summary>Can an edge on a cycle be a bridge?</summary>

No. The remaining cycle edges supply a detour.

</details>

<details><summary>How many bridges does a tree on five vertices have?</summary>

Four. Every edge is the only route between its ends.

</details>
