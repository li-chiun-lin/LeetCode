---
title: Tarjan's SCC Algorithm
---

## Everyday Observation & Mental Model

Trace one-way conveyor belts. Keep discovered stations on a stack until you know which ones can circulate parcels together. A strongly connected component (SCC) is a largest possible group around a given vertex in which every member can reach every other along arrows.

## Before You Start

Review **Depth-First Search**, **Stack**. The setting involves **Strongly Connected Component**. Depth-first search gives each station a discovery number. Its low-link value starts there and can drop through a child's low-link or an edge to a still stacked station's discovery number. Equality with its own number at exit identifies the first station of a completed group.

## Worked Trace

```mermaid
graph LR
    0[0] --> 1[1]
    1[1] --> 2[2]
    2[2] --> 0[0]
    1[1] --> 3[3]
    3[3] --> 4[4]
    4[4] --> 3[3]
```

1. Discover 0, 1, 2 at times 0, 1, 2. Edge 2 → 0 lowers low[2] to 0 and then low[1] to 0. Station 2 stays stacked.
2. Visit 3 then 4. Edge 4 → 3 lowers low[4] to 3. At 3 the low-link equals its discovery time, so pop and print `4 3`.
3. Station 1 still reaches 0. At 0 pop and print `2 1 0`.

## Counterexample: When It Breaks

Suppose 0 finishes alone before a later search finds 1 → 0. Using 0's time would lower low[1] to 0 and prevent 1 from closing. Ignore edges to completed groups.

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
    vector<int> disc(n, -1), low(n), pending;
    vector<bool> active(n);
    int timer = 0;
    function<void(int)> visit = [&](int u) {
        disc[u] = low[u] = timer++;
        pending.push_back(u);
        active[u] = true;
        for (int v : g[u]) {
            if (disc[v] == -1) {
                visit(v);
                low[u] = min(low[u], low[v]);
            } else if (active[v]) {
                low[u] = min(low[u], disc[v]);
            }
        }
        if (low[u] != disc[u]) return;
        while (!pending.empty()) {
            int v = pending.back();
            pending.pop_back();
            active[v] = false;
            cout << v << ' ';
            if (v == u) break;
        }
        cout << '\n';
    };
    for (int u = 0; u < n; ++u)
        if (disc[u] == -1) visit(u);
}

int main() {
    show(5, {{0, 1}, {1, 2}, {2, 0}, {1, 3}, {3, 4}, {4, 3}});
    cout << '\n';
}
```

## Complexity Intuition

V counts vertices and E counts input edges. Every station enters and leaves the pending stack once. The call stack, flags and timestamps use O(V) space beyond the lists.

| Time | Extra space |
| --- | --- |
| O(V + E) | O(V + E) |

## Common Beginner Pitfalls

- A recursive call can finish while its station remains pending.
- For a previously discovered active neighbor use its discovery time.

## Quick Self-Check

<details><summary>Why pop through the root itself?</summary>

The root is the earliest pending member of this group.

</details>

<details><summary>Is a reversed graph needed?</summary>

No. The low-link updates identify groups in one traversal.

</details>
