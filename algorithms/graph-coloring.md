---
title: Graph Coloring
---

## Everyday Observation & Mental Model

Assign rehearsal slots to bands. Join bands that share a musician. A proper vertex coloring gives neighboring vertices different labels, here slot numbers.

## Before You Start

Review **Graph Theory**, **Breadth-First Search**. The setting involves **Graph Theory**. Try vertices in numeric order. The greedy rule picks the smallest nonnegative label unused by previously colored neighbors. Every edge gets checked when its later endpoint chooses.

## Worked Trace

```mermaid
graph LR
    0[0] --- 1[1]
    0[0] --- 2[2]
    1[1] --- 2[2]
    2[2] --- 3[3]
```

1. Band 0 takes slot 0. Band 1 sees 0 and takes 1.
2. Band 2 sees slots 0 and 1 and takes 2.
3. Band 3 sees only slot 2 and reuses 0. Output `0 1 2 0` is optimal here because the triangle requires three slots.

## Counterexample: When It Breaks

On the path 0–2–3–1, numeric order gives labels 0, 0, 1, 2. Alternating along the path uses only two labels. Greedy coloring can waste slots.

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
    vector<int> color(n, -1), blocked(n, -1);
    for (int u = 0; u < n; ++u) {
        for (int v : g[u]) {
            if (v == u) throw invalid_argument("self-loop");
            if (color[v] >= 0) blocked[color[v]] = u;
        }
        int c = 0;
        while (blocked[c] == u) ++c;
        color[u] = c;
        cout << c << ' ';
    }
}

int main() {
    show(4, {{0, 1}, {0, 2}, {1, 2}, {2, 3}});
    cout << '\n';
}
```

## Complexity Intuition

V counts vertices and E counts input edges. Stamp blocked labels with the current vertex ID to avoid clearing the array. Each skipped label needs a distinct neighbor, so all searches together take O(V + E).

| Time | Extra space |
| --- | --- |
| O(V + E) | O(V + E) |

## Common Beginner Pitfalls

- A self-loop forbids every label.
- Reserve −1 for uncolored vertices so slot 0 stays usable.

## Quick Self-Check

<details><summary>Why are V labels enough?</summary>

At most V − 1 earlier vertices can block labels.

</details>

<details><summary>Can bands 1 and 3 share?</summary>

Yes. There is no edge between them.

</details>
