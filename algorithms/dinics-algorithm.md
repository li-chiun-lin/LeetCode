---
title: Dinic's Algorithm
---

## Everyday Observation & Mental Model

At a ferry terminal, fill all available routes with the fewest crossings before opening longer connections.

A level is the fewest residual edges from the source. Keep only edges advancing one level. A blocking flow leaves no source-to-sink route in these layers. Rebuild levels after each blocking flow.

## Before You Start

Review **Maximum Flow**, **Breadth-First Search**, **Depth-First Search**. Rows give outgoing integer capacities from vertex 0 through the last vertex, the sink. Zero means no pipe. The examples limit matrices to 2–500 vertices with no loops. Residual capacity is the amount we can still send. Sending x subtracts x forward and adds x backward so later work can undo that choice. A cursor remembers the next neighbor worth trying at each vertex.

## Worked Trace

```mermaid
flowchart LR
    S[Source 0] -->|3| A[1]
    S -->|2| B[2]
    A -->|1| B
    A -->|2| T[Sink 3]
    B -->|4| T
```

Levels are 0, 1, 1, 2. Edge 1 → 2 stays within one level, so skip it. Send 2 via 1 and 2 via 2. Now 1 → 3 and 0 → 2 are full. Rebuild levels as 0, 1, 2, 3. Send 1 along 0 → 1 → 2 → 3. Total delivery is 5.

## Counterexample: When It Breaks

Stopping after the first blocking flow here reports 4. Blocking rules out only routes in the current layers. The next search exposes a longer route.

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
        vector<int> next(n);
        function<long long(int,long long)> send = [&](int u, long long limit) -> long long {
            if (u == t) return limit;
            for (int& v = next[u]; v < n; ++v) {
                if (!r[u][v] || level[v] != level[u] + 1) continue;
                long long x = send(v, min(limit, r[u][v]));
                if (x) {
                    r[u][v] -= x;
                    r[v][u] += x;
                    return x;
                }
            }
            return 0;
        };
        while (long long x = send(0, 1LL << 60)) total += x;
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
| C++ | O(V³ + V²E) | O(V²) |

For V vertices and E pipes, each of fewer than V successful phases raises the sink distance. Cursors scan O(V²) cells per phase. Each successful push saturates a layer edge, giving O(E) routes of length O(V). Recursion adds O(V) frames beside the matrix.

## Common Beginner Pitfalls

- Keep the cursor on a successful edge until its remaining capacity is exhausted or downstream work fails.
- Reset every cursor after rebuilding levels.

## Quick Self-Check

<details><summary>Can an edge lead back a level during a push?</summary>

No. Only an advance of exactly one is allowed.

</details>

<details><summary>Why can a skipped edge matter later?</summary>

New distances can make it advance one level in another phase.

</details>
