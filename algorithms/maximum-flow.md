---
title: Maximum Flow
---

## Everyday Observation & Mental Model

Two conveyor lines feed a packing station. The aim is to deliver as many boxes per minute as possible.

Flow is a rate. Every intermediate station must pass on as much as it receives. Increase delivery along a route with spare capacity by its bottleneck, the smallest spare capacity on that route.

## Before You Start

Review **Flow Network**, **Breadth-First Search**. Rows give outgoing integer capacities from vertex 0 through the last vertex, the sink. Zero means no pipe. The examples limit matrices to 2–500 vertices with no loops. Residual capacity is the amount we can still send. Sending x subtracts x forward and adds x backward so later work can undo that choice.

## Worked Trace

```mermaid
flowchart LR
    S[Source 0] -->|3| A[1]
    S -->|2| B[2]
    A -->|1| B
    A -->|2| T[Sink 3]
    B -->|4| T
```

A queue starting at 0 discovers 1 and 2, then reaches 3 through 1.

| Route | Spare capacities | Added | Delivered |
| --- | --- | --- | --- |
| 0 → 1 → 3 | 3, 2 | 2 | 2 |
| 0 → 2 → 3 | 2, 4 | 2 | 4 |
| 0 → 1 → 2 → 3 | 1, 1, 2 | 1 | 5 |

Both source pipes are full. Their combined capacity of 5 bounds every delivery, so the final rate is optimal.

## Counterexample: When It Breaks

Give every edge of s → a → b → t capacity one and add s → b and a → t with the same capacity. If the long path is used first, reaching two units requires s → b → a → t. Omitting the reverse step b → a would strand a unit.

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
        vector<int> parent(n, -1);
        parent[0] = 0;
        queue<int> q;
        q.push(0);
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            for (int v = 0; v < n; ++v)
                if (parent[v] < 0 && r[u][v] > 0) {
                    parent[v] = u;
                    q.push(v);
                }
        }
        if (parent[t] < 0) {
            break;
        }
        long long x = r[parent[t]][t];
        for (int v = t; v; v = parent[v])
            x = min(x, r[parent[v]][v]);
        for (int v = t; v; v = parent[v]) {
            int u = parent[v];
            r[u][v] -= x;
            r[v][u] += x;
        }
        total += x;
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
| C++ | O((VE + 1)V²) | O(V²) |

With V vertices and E original pipes, each queue search scans at most V² cells. The **Edmonds–Karp Algorithm** uses O(VE) augmentations because a saturated directed edge must move at least two layers farther from the source before becoming critical again. One final search confirms completion. The residual matrix dominates storage.

## Common Beginner Pitfalls

- Update both directions even if the original reverse capacity was zero.
- A short path may have a small bottleneck. Measure length in edges and flow in units.

## Quick Self-Check

<details><summary>What if the sink is unreachable at first?</summary>

The maximum delivery is zero.

</details>

<details><summary>Can another route improve five?</summary>

No. Only five units can leave 0.

</details>
