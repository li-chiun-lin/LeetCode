---
title: K Shortest Path
---

## Everyday Observation & Mental Model

A walker wants two short alternatives to the station without passing any landmark twice.

Here distinct paths have different vertex sequences and are simple, meaning no repeated vertex. Keep a priority queue of partial paths ordered by cost so far. Pop the cheapest, record it if complete, otherwise extend it by one unused neighbor.

## Before You Start

Review **Graph Theory**, **Shortest Path**, **Dijkstra's Algorithm**, **A* Search**. The square matrix uses −1 for a missing edge and nonnegative integers for travel times. Start at 0 and finish at the last vertex. The remaining-cost estimate is zero. Every extension costs at least zero, so the next completed path cannot be beaten by an unfinished one. Limit input to ten vertices because paths multiply quickly.

## Worked Trace

```mermaid
flowchart LR
    A[0] -->|1| B[1]
    A -->|3| C[2]
    B -->|1| C
    B -->|4| D[3]
    C -->|1| D
```

For k = 2, expand 0 to get 01 at cost 1 and 02 at 3. Expand 01 to get 012 at 2 and 013 at 5. Expand 012 to get 0123 at 3. Ties use lexicographic vertex order, so record 0123 before expanding 02. Then 023 costs 4 and is recorded next.

## Counterexample: When It Breaks

Keeping only the best arrival at 2 discards 02 because 012 is cheaper. That loses the second route 023. A single-distance table cannot represent these alternatives.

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

using Item = pair<long long,vector<int>>;
vector<Item> routes(const Matrix& g, int k) {
    if (k < 0 || g.size() > 10) throw invalid_argument("size");
    for (const auto& row : g)
        if (row.size() != g.size() || any_of(row.begin(),row.end(),[](int x){return x < -1;}))
            throw invalid_argument("matrix");
    if (g.empty() || !k) return {};
    int n = g.size();
    priority_queue<Item,vector<Item>,greater<Item>> q;
    q.push({0,{0}});
    vector<Item> result;
    while (!q.empty() && result.size() < static_cast<size_t>(k)) {
        auto [cost,path] = q.top();
        q.pop();
        int u = path.back();
        if (u == n-1) {
            result.push_back({cost,path});
            continue;
        }
        for (int v = 0; v < n; ++v) {
            if (g[u][v] < 0 || find(path.begin(),path.end(),v) != path.end()) continue;
            auto child = path;
            child.push_back(v);
            q.push({cost+g[u][v],child});
        }
    }
    return result;
}

int main() {
    Matrix g{{-1,1,3,-1},{-1,-1,1,4},{-1,-1,-1,1},{-1,-1,-1,-1}};
    for (auto [cost,path] : routes(g,2)) {
        cout << cost << " -> ";
        for (int u : path) cout << u << ' ';
        cout << '\n';
    }
}
```

## Complexity Intuition

| Worst case | Time | Extra space |
| --- | --- | --- |
| C++ | O(n² + P(n² + n log(P + 1))) | O(1 + Pn) |

Let P count all generated prefixes, including queued ones. It can grow factorially in n vertices. Each expansion checks n neighbors with linear membership tests. Heap comparisons can inspect n tied entries. Each stored path copies up to n vertices.

## Common Beginner Pitfalls

- Check membership within the current path only.
- If the queue empties early, return the available routes.

## Quick Self-Check

<details><summary>Does a zero-cost loop generate infinite alternatives?</summary>

No. Reusing its vertex is forbidden.

</details>

<details><summary>What happens for a single vertex and positive k?</summary>

The only path is [0] at cost zero.

</details>
