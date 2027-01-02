---
title: Biconnected Component
---

## Everyday Observation & Mental Model

Two triangular walking loops in a botanical garden meet at one gate. Closing that gate separates the loops even though each loop has a detour around any one closure.

A vertex-biconnected block is a maximal connected piece with no vertex whose removal splits that piece. Maximal means it cannot absorb more adjacent edges while retaining this property. We include bridges as two-vertex blocks and omit isolated vertices. Blocks can share a gate but never an edge.

## Before You Start

Review **Graph Theory**, **Depth-First Search**, **Articulation Point**. Use a simple undirected graph. Discovery time records when a search first enters a vertex. Its low value is the earliest discovery time reachable by descending through its search subtree and then taking at most one edge back to an ancestor. Stack edges until a child’s low value is at least its parent’s discovery time. The child cannot bypass that parent, so pop through their connecting edge.

## Worked Trace

```mermaid
flowchart LR
    A[0] --- B[1] --- C[2] --- A
    C --- D[3] --- E[4] --- C
```

Visit 0, 1, 2, 3, 4 in order with times 0 through 4. Edge 2–0 lowers low[2] to 0. Edge 4–2 lowers low[4] and then low[3] to 2. At 2 the equality 2 ≥ 2 closes the block in pop order 4–2, 3–4, 2–3. Returning through 1 propagates 0. At 0 pop 2–0, 1–2, 0–1. The two blocks share vertex 2.

## Counterexample: When It Breaks

Testing only for a strictly larger low value misses the equality at gate 2. Reaching the gate still leaves the second loop dependent on it. A strict test detects bridges instead.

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

using Edge = pair<int,int>;
vector<vector<Edge>> blocks(int n, const vector<Edge>& edges) {
    if (n < 0 || n > 500) throw invalid_argument("size");
    Matrix g(n);
    vector<vector<bool>> linked(n,vector<bool>(n));
    for (auto [u,v] : edges) {
        if (min(u,v) < 0 || max(u,v) >= n || u == v || linked[u][v])
            throw invalid_argument("edge");
        linked[u][v] = linked[v][u] = true;
        g[u].push_back(v);
        g[v].push_back(u);
    }
    vector<int> time(n,-1), low(n);
    vector<Edge> stack;
    vector<vector<Edge>> result;
    int tick = 0;
    function<void(int,int)> visit = [&](int u, int parent) {
        time[u] = low[u] = tick++;
        for (int v : g[u]) {
            if (v == parent) continue;
            if (time[v] < 0) {
                stack.emplace_back(u,v);
                visit(v,u);
                low[u] = min(low[u],low[v]);
                if (low[v] >= time[u]) {
                    result.emplace_back();
                    do {
                        result.back().push_back(stack.back());
                        stack.pop_back();
                    } while (result.back().back() != Edge{u,v});
                }
            } else if (time[v] < time[u]) {
                stack.emplace_back(u,v);
                low[u] = min(low[u],time[v]);
            }
        }
    };
    for (int u = 0; u < n; ++u)
        if (time[u] < 0) visit(u,-1);
    return result;
}

int main() {
    for (const auto& block : blocks(5,{{0,1},{1,2},{2,0},{2,3},{3,4},{4,2}})) {
        for (auto [u,v] : block) cout << u << '-' << v << ' ';
        cout << '\n';
    }
}
```

## Complexity Intuition

| Worst case | Time | Extra space |
| --- | --- | --- |
| C++ | O(V² + E) | O(V² + E) |

With V vertices and E edges, duplicate detection initializes a V by V matrix. The traversal itself takes O(V + E) time with O(V) call frames and O(E) stacked edges. The 500-vertex limit keeps recursion modest.

## Common Beginner Pitfalls

- Push a back edge only from descendant to ancestor.
- Start another traversal for each unseen component.

## Quick Self-Check

<details><summary>How many blocks does a three-edge chain give?</summary>

Three. Each bridge forms its own block here.

</details>

<details><summary>Does every block boundary identify a cut vertex?</summary>

No. A search root with just one child closes a block but is not a cut vertex.

</details>
