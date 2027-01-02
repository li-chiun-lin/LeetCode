---
title: 0-1 BFS
---

## Everyday Observation & Mental Model

A museum corridor may be free or cost one ticket. Find the fewest tickets needed by keeping free moves at the front of a waiting line and paid moves at the back.

## Before You Start

A graph connects rooms (vertices) by corridors (edges). A shortest path minimizes total cost. Breadth-first search uses a first-in, first-out queue. A deque is a queue that also permits front insertion. Supply valid room indices and costs of zero or one.

## Worked Trace

Start at room 0 with cost zero. Queue room 1 at cost 1, then push room 2 at cost 0 to the front. From 2, improve room 1 to 0. Process that new entry first and skip the old cost-1 entry. Final costs are [0, 0, 0].

```mermaid
flowchart LR
    A[0] -->|1| B[1]
    A -->|0| C[2]
    C -->|0| B
```

## Counterexample: When It Breaks

Marking a room permanently visited on first insertion locks in cost 1 for room 1. The later free detour must be allowed to improve it.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <deque>
#include <vector>
#include <utility>
#include <stdexcept>
using namespace std;

using Graph = vector<vector<pair<int,int>>>;

vector<long long> tickets(const Graph& g, int start) {
    if (start < 0 || size_t(start) >= g.size()) return {};
    vector<long long> d(g.size(), -1);
    deque<pair<int,long long>> q{{start, 0}};
    d[start] = 0;
    while (!q.empty()) {
        auto [u, cost] = q.front();
        q.pop_front();
        if (cost != d[u]) continue;
        for (auto [v, w] : g[u]) {
            if (w != 0 && w != 1) throw invalid_argument("bad cost");
            long long next = cost + w;
            if (d[v] >= 0 && d[v] <= next) continue;
            d[v] = next;
            if (w == 0) q.emplace_front(v, next);
            else q.emplace_back(v, next);
        }
    }
    return d;
}

int main() {
    Graph g{{{1,1}, {2,0}}, {}, {{1,0}}};
    for (auto cost : tickets(g, 0)) cout << cost << ' ';
    cout << '\n';
}
```

## Complexity Intuition

Queued costs stay sorted across at most two consecutive values. Each room can first enter at the higher cost and improve once before processing. With V rooms and E corridors, scanning each reachable room once costs O(V + E) time and O(V) extra space.

## Common Beginner Pitfalls

- Reject equal-cost updates to avoid endless free cycles.
- A cost of 2 breaks the two-level ordering. Use Dijkstra’s algorithm for general nonnegative costs.

## Quick Self-Check

<details><summary>What marks an unreachable room?</summary>

Its distance stays −1.

</details>

<details><summary>Why put a free move first?</summary>

It belongs to the current cost level, ahead of any higher cost.

</details>
