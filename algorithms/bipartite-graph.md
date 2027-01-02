---
title: Bipartite Graph
---

## Everyday Observation & Mental Model

Four dancers need opposite roles whenever they pair up. A bipartite graph allows two groups with every edge crossing between groups.

## Before You Start

Review **Breadth-First Search**, **Graph Coloring**. Use labels 0 and 1 for the roles. Each edge forces a flip. A return to the start after an odd number of flips would force both roles on one dancer.

## Worked Trace

```mermaid
graph LR
    0[0] --- 1[1]
    0[0] --- 3[3]
    1[1] --- 2[2]
    2[2] --- 3[3]
```

1. Give dancer 0 role 0. Queue neighbors 1 and 3 with role 1.
2. Dancer 1 forces dancer 2 into role 0.
3. Dancer 3 sees the expected opposite role at 2. The printed labels are `0 1 0 1`. Each edge crosses groups.

## Counterexample: When It Breaks

Add 0–2. Now 0–1–2–0 forms a triangle. No starting choice can make three flips return to the original label.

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
    vector<int> role(n, -1);
    for (int s = 0; s < n; ++s) {
        if (role[s] != -1) continue;
        queue<int> q;
        role[s] = 0;
        q.push(s);
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            for (int v : g[u]) {
                if (role[v] == -1) {
                    role[v] = 1 - role[u];
                    q.push(v);
                } else if (role[v] == role[u]) {
                    cout << "conflict";
                    return;
                }
            }
        }
    }
    for (int x : role) cout << x << ' ';
}

int main() {
    show(4, {{0, 1}, {0, 3}, {1, 2}, {2, 3}});
    cout << '\n';
}
```

## Complexity Intuition

V counts vertices and E counts input edges. Each dancer gets a label once. The queue and labels take linear space alongside the lists.

| Time | Extra space |
| --- | --- |
| O(V + E) | O(V + E) |

## Common Beginner Pitfalls

- Restart for disconnected groups so a separate triangle cannot hide.
- Check already labeled neighbors for conflicts.

## Quick Self-Check

<details><summary>Can the groups differ in size?</summary>

Yes. One instructor paired with three students gives sizes one and three.

</details>

<details><summary>Does a self-loop work?</summary>

No. It requires a dancer to be opposite themselves.

</details>
