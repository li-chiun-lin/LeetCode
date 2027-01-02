---
title: Dijkstra's Algorithm
---

## Everyday Observation & Mental Model

Deliver parcels from depot 0. A heap keeps the shortest estimated trip first. With nonnegative travel times, a detour through a farther unsettled stop can never improve the nearest one.

## Before You Start

Review **Breadth-First Search**, **Heap (Priority Queue)**. The setting involves **Graph Theory**, **Shortest Path**. Relaxing an edge means replacing the best known distance to its destination when going through its source is cheaper. Infinity marks a destination with no known route. Settling means accepting a distance as final.

## Worked Trace

```mermaid
graph LR
    0[0] -->|5| 1[1]
    0[0] -->|2| 2[2]
    2[2] -->|1| 1[1]
    1[1] -->|3| 3[3]
    2[2] -->|8| 3[3]
```

1. Settle 0 and offer (time, stop) entries (5, 1) and (2, 2).
2. Settle 2. Improve 1 to 2 + 1 = 3 and offer 10 for 3.
3. Settle 1 at 3. Improve 3 to 3 + 3 = 6.
4. Discard (5, 1), settle 3 at 6 and discard (10, 3). Print `0 3 2 6`.

## Counterexample: When It Breaks

With 0 → 1 costing 2, 0 → 2 costing 4 and 2 → 1 costing −3, stop 1 would be settled before its true cost of 1 appears. The code rejects negative edges.

## Standalone Reference Implementation

Number vertices from 0 through n − 1. Pass a list of directed edges as (u, v, weight) tuples. An empty graph prints no values.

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

using Edge = tuple<int, int, int>;
void show(int n, const vector<Edge>& edges) {
    if (n < 0) throw invalid_argument("negative count");
    vector<vector<pair<int, int>>> g(n);
    for (auto [u, v, w] : edges) {
        if (u < 0 || v < 0 || u >= n || v >= n)
            throw invalid_argument("invalid endpoint");
        if (w < 0) throw invalid_argument("negative weight");
        g[u].push_back({v, w});
    }
    if (n == 0) return;
    const long long inf = numeric_limits<long long>::max();
    vector<long long> dist(n, inf);
    dist[0] = 0;
    using Entry = pair<long long, int>;
    priority_queue<Entry, vector<Entry>, greater<Entry>> heap;
    heap.push({0, 0});
    while (!heap.empty()) {
        auto [time, u] = heap.top();
        heap.pop();
        if (time != dist[u]) continue;
        for (auto [v, w] : g[u]) {
            if (time + w < dist[v]) {
                dist[v] = time + w;
                heap.push({dist[v], v});
            }
        }
    }
    for (auto x : dist) {
        if (x == inf) cout << "inf ";
        else cout << x << ' ';
    }
}

int main() {
    show(4, {{0, 1, 5}, {0, 2, 2}, {2, 1, 1}, {1, 3, 3}, {2, 3, 8}});
    cout << '\n';
}
```

## Complexity Intuition

V counts vertices and E counts input edges. Each outgoing list is scanned once at most. Each successful improvement adds a heap entry, including entries that later become stale.

| Time | Extra space |
| --- | --- |
| O(V + E log(E + 2)) | O(V + E) |

## Common Beginner Pitfalls

- Prioritize total travel time from 0.
- Ignore stale entries before scanning neighbors.

## Quick Self-Check

<details><summary>Can an edge cost zero?</summary>

Yes. It cannot reduce a route's cost.

</details>

<details><summary>Why use strict improvement?</summary>

Equal offers can loop forever around zero-cost cycles.

</details>
