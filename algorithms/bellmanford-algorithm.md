---
title: Bellman–Ford Algorithm
---

## Everyday Observation & Mental Model

A recycling route charges fees and awards credits. Represent a credit as a negative edge cost. Repeated sweeps let a later credit improve earlier estimates.

## Before You Start

Review **Shortest Path**. The setting involves **Graph Theory**, **Shortest Path**. Relaxing an edge means replacing the best known distance to its destination when going through its source is cheaper. Infinity marks a destination with no known route. Each sweep uses a snapshot, so after k sweeps the distances cover routes of at most k edges. Without a reachable negative cycle a cheapest route can drop repeated vertices, leaving at most V − 1 edges.

## Worked Trace

```mermaid
graph LR
    2[2] -->|1| 3[3]
    1[1] -->|-3| 2[2]
    0[0] -->|5| 2[2]
    0[0] -->|4| 1[1]
```

1. Start at 0. After one sweep the distances are [0, 4, 5, ∞].
2. The second sweep gives [0, 4, 1, 6]. The credit improves 2 to 4 − 3 = 1. Stop 3 still uses the old 5.
3. The third sweep improves 3 to 1 + 1 = 2. No further edge helps. Print `0 4 1 2`.

## Counterexample: When It Breaks

Add 3 → 1 costing 1. The cycle 1 → 2 → 3 → 1 costs −3 + 1 + 1 = −1. Repeating it lowers cost without limit. An improvement after V − 1 sweeps flags this case.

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
    for (auto [u, v, w] : edges) {
        if (u < 0 || v < 0 || u >= n || v >= n)
            throw invalid_argument("invalid endpoint");
    }
    if (n == 0) return;
    const long long inf = numeric_limits<long long>::max();
    vector<long long> dist(n, inf);
    dist[0] = 0;
    for (int k = 1; k < n; ++k) {
        auto nextDist = dist;
        for (auto [u, v, w] : edges)
            if (dist[u] != inf)
                nextDist[v] = min(nextDist[v], dist[u] + w);
        dist.swap(nextDist);
    }
    for (auto [u, v, w] : edges) {
        if (dist[u] != inf && dist[u] + w < dist[v]) {
            cout << "negative cycle";
            return;
        }
    }
    for (auto x : dist) {
        if (x == inf) cout << "inf ";
        else cout << x << ' ';
    }
}

int main() {
    show(4, {{2, 3, 1}, {1, 2, -3}, {0, 2, 5}, {0, 1, 4}});
    cout << '\n';
}
```

## Complexity Intuition

V counts vertices and E counts input edges. Every sweep copies V values and checks E edges. Only two distance rows coexist.

| Time | Extra space |
| --- | --- |
| O(V(V + E)) | O(V) |

## Common Beginner Pitfalls

- Skip unreachable sources before adding to a finite integer sentinel.
- Use the old row for every departure within a sweep.

## Quick Self-Check

<details><summary>Does one negative edge prove a negative cycle?</summary>

No. The example has no directed cycle at all.

</details>

<details><summary>Will an unreachable negative cycle be reported?</summary>

No. Its vertices retain infinite distances.

</details>
