---
title: Graph Theory
---

## Everyday Observation & Mental Model

Map four library rooms. A vertex is a room and an edge is a doorway. A graph is the collection of vertices and edges. Keep just the connections if room sizes and positions do not affect your question.

## Before You Start

An adjacency list gives each vertex a list of neighbors, the vertices one edge away. Its length is the degree in this undirected graph.

## Worked Trace

```mermaid
graph LR
    0[0] --- 1[1]
    0[0] --- 2[2]
    1[1] --- 2[2]
    2[2] --- 3[3]
```

1. Doorways 0–1 and 0–2 put 1 and 2 on room 0's list.
2. Add 1–2 and 2–3 in both directions. Room 2 now lists 0, 1, 3.
3. Print degrees in room order to get `2 2 3 1`. Their sum is 8 because each of four doors has two ends.

## Counterexample: When It Breaks

A one-way turnstile from 0 to 1 permits no return trip. Adding both entries invents a route. Use a directed edge and store only the outgoing entry.

## Standalone Reference Implementation

Number vertices from 0 through n − 1. Pass a list of undirected edges as (u, v) tuples. An empty graph prints no values.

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
        g[v].push_back(u);
    }
    if (n == 0) return;
    for (const auto& neighbors : g)
        cout << neighbors.size() << ' ';
}

int main() {
    show(4, {{0, 1}, {0, 2}, {1, 2}, {2, 3}});
    cout << '\n';
}
```

## Complexity Intuition

V counts vertices and E counts input edges. Building the lists stores two entries per door. Reading each stored length takes constant time.

| Time | Extra space |
| --- | --- |
| O(V + E) | O(V + E) |

## Common Beginner Pitfalls

- Include rooms with zero doors in n.
- Enter each doorway once since the code adds the reverse entry.

## Quick Self-Check

<details><summary>What is a path from 0 to 3?</summary>

0 → 2 → 3 follows two edges.

</details>

<details><summary>What if room 4 is isolated?</summary>

Its list is empty and its degree is zero.

</details>
