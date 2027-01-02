---
title: Strongly Connected Component
---

## Everyday Observation & Mental Model

Map one-way lanes around a market. Which stalls can you visit from stall 0 and still get home? A strongly connected component (SCC) is a largest possible group around a given vertex in which every member can reach every other along arrows.

## Before You Start

Review **Depth-First Search**, **Directed Acyclic Graph**. The setting involves **Graph Theory**. Reversing every arrow turns trips back to 0 into trips out of 0. Intersect the two reachable sets. Every pair in that intersection can travel via 0.

## Worked Trace

```mermaid
graph LR
    0[0] --> 1[1]
    1[1] --> 2[2]
    2[2] --> 0[0]
    2[2] --> 3[3]
    3[3] --> 4[4]
    4[4] --> 3[3]
```

1. Follow original lanes from 0 to reach {0, 1, 2, 3, 4}.
2. Follow reversed lanes from 0 through 2 and 1. The reversed link 3 → 2 cannot take you out of this group.
3. Print the intersection `0 1 2`. The other component {3, 4} is downstream. Collapsing each group leaves one arrow between them.

## Counterexample: When It Breaks

Grouping all reachable stalls together would include 3, yet 3 can only visit 4 and return. Ignoring direction merges separate components.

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
    vector<vector<int>> back(n);
    for (auto [u, v] : edges) back[v].push_back(u);
    auto reach = [&](const vector<vector<int>>& adj) {
        vector<bool> seen(n);
        vector<int> todo{0};
        seen[0] = true;
        while (!todo.empty()) {
            int u = todo.back();
            todo.pop_back();
            for (int v : adj[u]) {
                if (seen[v]) continue;
                seen[v] = true;
                todo.push_back(v);
            }
        }
        return seen;
    };
    auto out = reach(g), in = reach(back);
    for (int u = 0; u < n; ++u)
        if (out[u] && in[u]) cout << u << ' ';
}

int main() {
    show(5, {{0, 1}, {1, 2}, {2, 0}, {2, 3}, {3, 4}, {4, 3}});
    cout << '\n';
}
```

## Complexity Intuition

V counts vertices and E counts input edges. Two searches each mark on insertion. Each stack holds at most V vertices. Both adjacency lists fit in linear space.

| Time | Extra space |
| --- | --- |
| O(V + E) | O(V + E) |

## Common Beginner Pitfalls

- Intersect the sets instead of taking their union.
- This finds only the component containing 0.

## Quick Self-Check

<details><summary>Can a lone stall form a component?</summary>

Yes. Staying put is a path of length zero.

</details>

<details><summary>Why can't collapsed groups form a cycle?</summary>

A cycle would make the groups mutually reachable and therefore one component.

</details>
