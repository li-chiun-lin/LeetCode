---
title: Push-Relabel Algorithm
---

## Everyday Observation & Mental Model

Crates pile up at loading docks. Each dock forwards its surplus downhill or raises its platform until a move becomes possible.

A preflow allows intermediate vertices to hold excess, meaning inflow minus outflow. Start with the source at height V and fill its outgoing pipes. Push from an active vertex (one with positive excess, excluding the terminals) to a residual neighbor exactly one lower. Otherwise relabel it to one above its lowest available neighbor.

## Before You Start

Review **Maximum Flow**. Rows give outgoing integer capacities from vertex 0 through the last vertex, the sink. Zero means no pipe. The examples limit matrices to 2–500 vertices with no loops. Residual capacity is the amount we can still send. Sending x subtracts x forward and adds x backward so later work can undo that choice.

## Worked Trace

```mermaid
flowchart LR
    S[Source 0] -->|3| A[1]
    S -->|2| B[2]
    A -->|1| B
    A -->|2| T[Sink 3]
    B -->|4| T
```

After initialization heights are 4, 0, 0, 0 and docks 1 and 2 hold 3 and 2. Raise 1 to height 1. Send 1 to dock 2 and 2 to the sink. Dock 2 now holds 3. Raise it to 1 and send 3 to the sink. Delivery is 2 + 3 = 5.

## Counterexample: When It Breaks

For a source feeding a dead end with capacity 3 and an isolated sink, the initial 3 must return. Without the reverse edge the dock could never empty. With three vertices it rises to height 4 and pushes back to height 3.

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

using Row = vector<long long>;

long long solve(const Matrix& cap) {
    if (cap.size() < 2 || cap.size() > 500) throw invalid_argument("size");
    int n = cap.size(), t = n - 1;
    vector<Row> r(n, Row(n));
    for (int u = 0; u < n; ++u) {
        if (cap[u].size() != cap.size()) throw invalid_argument("shape");
        for (int v = 0; v < n; ++v) {
            if (cap[u][v] < 0 || (u == v && cap[u][v])) throw invalid_argument("capacity");
            r[u][v] = cap[u][v];
        }
    }
    long long total = 0;
    vector<int> h(n);
    Row excess(n);
    h[0] = n;
    auto push = [&](int u, int v, long long x) {
        excess[u] -= x;
        excess[v] += x;
        r[u][v] -= x;
        r[v][u] += x;
    };
    for (int v = 1; v < n; ++v) push(0,v,r[0][v]);
    while (true) {
        int u = 1;
        while (u < t && !excess[u]) ++u;
        if (u == t) break;
        int best = 2*n;
        for (int v = 0; v < n; ++v) {
            if (!r[u][v]) continue;
            best = min(best,h[v]);
            if (h[u] == h[v]+1) {
                push(u,v,min(excess[u],r[u][v]));
                break;
            }
        }
        if (excess[u] && best >= h[u]) h[u] = best+1;
    }
    total = excess[t];
    return total;
}

int main() {
    cout << solve({{0,3,2,0},{0,0,1,2},{0,0,0,4},{0,0,0,0}});
}
```

## Complexity Intuition

| Worst case | Time | Extra space |
| --- | --- | --- |
| C++ | O(V² + V³E) | O(V²) |

With V vertices and E pipes, generic push-relabel takes O(V²E) primitive operations when E is positive. Heights rise only O(V) times per vertex. Saturating pushes occur O(VE) times and can each increase the sum of active heights by O(V). Other pushes empty a vertex and decrease that sum. Here each operation scans O(V) entries, after a quadratic copy.

## Common Beginner Pitfalls

- Exclude source and sink from active work.
- Read the final sink excess. Some initial shipments may have returned.

## Quick Self-Check

<details><summary>Why can we stop with no active dock?</summary>

Conservation holds again. Heights drop by at most one per residual edge, so a route from height V to zero would need at least V edges, longer than any simple route.

</details>

<details><summary>Can a dock send less than its surplus?</summary>

Yes. Its outgoing edge may fill first.

</details>
