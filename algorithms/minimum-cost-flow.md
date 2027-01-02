---
title: Minimum-Cost Flow
---

## Everyday Observation & Mental Model

A bakery needs exactly three trays delivered. A bicycle carries only two, but costs less per tray than a van.

Each directed edge has a capacity and a fee per unit. Minimize the sum of units times fees while meeting the exact target and balancing each intermediate stop. We use the **Successive Shortest Path Algorithm** to buy the cheapest available units first.

## Before You Start

Review **Flow Network**, **Maximum Flow**, **Shortest Path**. Each input tuple gives start, end, capacity and unit fee. Original fees are nonnegative, so zero flow starts optimal. Reverse fees can be negative. The **Bellman–Ford Algorithm** repeatedly improves distance estimates by scanning all available edges. The examples bound vertices to 2–500 and amounts and fees to a million for safe arithmetic. The source is 0 and the sink is last.

## Worked Trace

```mermaid
flowchart LR
    S -->|bike| B
    S -->|van| V
    B --> T
    V --> T
```

Use vertex order S, B, V, T. The bike route has capacity 2 at fee 1 per tray. The van route has capacity 4 at fee 3. The last legs are free. Send 2 by bike for 2 credits and the remaining 1 by van for 3. Total cost is 5 credits.

## Counterexample: When It Breaks

If demand is 7, even using both routes fully delivers only 6. Returning the cost of those six trays would falsely claim success. The code returns −1 for insufficient capacity.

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

#include <array>
long long cost(int n, const vector<array<int,4>>& edges, int demand) {
    if (n < 2 || n > 500 || demand < 0 || demand > 1000000)
        throw invalid_argument("size or demand");
    struct Edge { int u, v, room, fee; };
    vector<Edge> g;
    for (auto [u,v,c,w] : edges) {
        if (min(u,v) < 0 || max(u,v) >= n || min(c,w) < 0 || max(c,w) > 1000000)
            throw invalid_argument("edge");
        g.push_back({u,v,c,w});
        g.push_back({v,u,0,-w});
    }
    long long bill = 0, inf = 1LL << 60;
    while (demand) {
        vector<long long> d(n,inf);
        vector<size_t> prev(n,g.size());
        d[0] = 0;
        for (int k = 1; k < n; ++k)
            for (size_t i = 0; i < g.size(); ++i) {
                auto [u,v,c,w] = g[i];
                if (c && d[u] != inf && d[u]+w < d[v]) {
                    d[v] = d[u]+w;
                    prev[v] = i;
                }
            }
        if (d.back() == inf) return -1;
        int x = demand;
        for (int v = n-1; v; v = g[prev[v]].u)
            x = min(x,g[prev[v]].room);
        for (int v = n-1; v; v = g[prev[v]].u) {
            g[prev[v]].room -= x;
            g[prev[v]^1].room += x;
        }
        demand -= x;
        bill += x*d.back();
    }
    return bill;
}

int main() {
    cout << cost(4, {{0,1,2,1},{0,2,4,3},{1,3,2,0},{2,3,4,0}}, 3);
}
```

## Complexity Intuition

| Worst case | Time | Extra space |
| --- | --- | --- |
| C++ | O(V + E + F V(E + 1)) | O(V + E) |

For V vertices, E edges and integer demand F, every successful round sends at least one unit. Each round initializes V entries and scans 2E records V − 1 times. Paired records and two vertex arrays hold the working state.

## Common Beginner Pitfalls

- Cap the shipment at remaining demand.
- Store the exact edge index for parallel routes. Flipping its low bit with XOR selects its paired reverse record.

## Quick Self-Check

<details><summary>What does demand zero cost?</summary>

Zero. The loop never starts.

</details>

<details><summary>Why exclude negative input fees?</summary>

A negative-cost cycle could lower the bill even without delivering anything. This version starts from zero flow and assumes no such cycle.

</details>
