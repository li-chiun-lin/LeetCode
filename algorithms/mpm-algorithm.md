---
title: MPM Algorithm
---

## Everyday Observation & Mental Model

At a festival, each checkpoint can admit only as many visitors as its entrances and exits allow. Find the tightest checkpoint first.

Build layers by minimum residual distance from the source. Use only edges going one layer forward. A vertex’s potential is the smaller of its total incoming and outgoing layer capacities. Use only outgoing capacity at the source and incoming at the sink. MPM sends the smallest potential through its vertex and removes that vertex.

## Before You Start

Review **Maximum Flow**, **Dinic's Algorithm**. Rows give outgoing integer capacities from vertex 0 through the last vertex, the sink. Zero means no pipe. The examples limit matrices to 2–500 vertices with no loops. Residual capacity is the amount we can still send. Sending x subtracts x forward and adds x backward so later work can undo that choice. Route the chosen amount backward to find its supply and forward to find its destination. Each other live intermediate vertex has at least that much capacity on both sides, so even merged requests fit.

## Worked Trace

```mermaid
flowchart LR
    S[Source 0] -->|3| A[1]
    S -->|2| B[2]
    A -->|1| B
    A -->|2| T[Sink 3]
    B -->|4| T
```

In the first layers, 1 and 2 are peers. Potentials in vertex order are 5, 2, 2, 6. Choose 1, draw 2 from 0 and send 2 to 3. Remaining potentials for 0, 2, 3 are 2, 2, 4. Choose 0 and route 2 through 2. Rebuild layers. The chain 0 → 1 → 2 → 3 admits one more unit, giving 5.

## Counterexample: When It Breaks

On a chain of capacities 7 then 1, choosing the source first for 7 strands 6 units. Choosing the smallest potential limits the request to 1.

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
    while (true) {
        vector<int> level(n, -1);
        level[0] = 0;
        queue<int> q;
        q.push(0);
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            for (int v = 0; v < n; ++v)
                if (r[u][v] && level[v] < 0) {
                    level[v] = level[u] + 1;
                    q.push(v);
                }
        }
        if (level[t] < 0) break;
        vector<bool> live(n);
        for (int u = 0; u < n; ++u)
            live[u] = level[u] >= 0 && level[u] <= level[t];
        while (live[0] && live[t]) {
            long long amount = 1LL << 60;
            int pivot = -1;
            for (int u = 0; u < n; ++u) if (live[u]) {
                long long in = 0, out = 0;
                for (int v = 0; v < n; ++v) if (live[v]) {
                    if (level[v]+1 == level[u]) in += r[v][u];
                    if (level[u]+1 == level[v]) out += r[u][v];
                }
                long long value = u == 0 ? out : u == t ? in : min(in,out);
                if (value < amount) {
                    amount = value;
                    pivot = u;
                }
            }
            for (int step : {-1,1}) {
                Row need(n);
                need[pivot] = amount;
                int end = step == 1 ? t : 0;
                for (int d = level[pivot]; d != level[end]; d += step)
                    for (int u = 0; u < n; ++u) if (level[u] == d && need[u]) {
                        for (int v = 0; v < n && need[u]; ++v) {
                            if (!live[v] || level[v] != d+step) continue;
                            int a = step == 1 ? u : v, b = step == 1 ? v : u;
                            long long x = min(need[u],r[a][b]);
                            need[u] -= x;
                            need[v] += x;
                            r[a][b] -= x;
                            r[b][a] += x;
                        }
                    }
            }
            total += amount;
            live[pivot] = false;
        }
    }
    return total;
}

int main() {
    cout << solve({{0,3,2,0},{0,0,1,2},{0,0,0,4},{0,0,0,0}});
}
```

## Complexity Intuition

| Worst case | Time | Extra space |
| --- | --- | --- |
| C++ | O(V⁴) | O(V²) |

This teaching version recomputes potentials in O(V²) for each of at most V removals per phase. Routing also costs O(V²) per removal since each vertex belongs to one layer. Each blocking phase raises the sink distance, giving fewer than V successful phases. Optimized MPM maintains totals and lists incrementally for O(V²) per phase.

## Common Beginner Pitfalls

- Remove zero-potential vertices too. They cannot relay any flow.
- Backward bookkeeping still consumes capacity in the original layer direction.

## Quick Self-Check

<details><summary>Why remove the pivot?</summary>

At least one entire side has been exhausted, so no remaining layered route can use it.

</details>

<details><summary>Can it reappear?</summary>

Yes. The next phase rebuilds all layers from residual capacities.

</details>
