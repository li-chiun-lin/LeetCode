---
title: Hamiltonian Path
---

## Everyday Observation & Mental Model

A librarian wants to visit every display once, walking directly between neighboring displays.

A Hamiltonian path visits every vertex exactly once. Try a starting display, extend to any unused neighbor, and back up if stuck. Trying every possible first display handles routes with forced endpoints.

## Before You Start

Review **Graph Theory**, **Backtracking**, **Bitmask**. Use a square zero-one matrix with a 1 for an allowed step from row to column. A bitmask stores one yes-or-no flag per display. Setting bit v marks vertex v for this branch only. These tiny exhaustive searches limit input to 12 vertices.

## Worked Trace

```mermaid
flowchart LR
    A[0] --- B[1] --- C[2]
    A --- D[3]
```

Start at 0. The branch 0 → 1 → 2 gets stuck before 3, and 0 → 3 gets stuck immediately. From 1, neither 1 → 0 → 3 nor 1 → 2 works. From 2 follow 2 → 1 → 0 → 3. The masks are 0100, 0110, 0111, 1111, reading vertex 0 at the right.

## Counterexample: When It Breaks

A hub with three leaves is connected. Each leaf can only be an endpoint because it has one neighbor. Three leaves cannot fit into two endpoint positions.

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

vector<int> route(const Matrix& g) {
    if (g.size() > 12) throw invalid_argument("size");
    for (const auto& row : g)
        if (row.size() != g.size()) throw invalid_argument("shape");
    int n = g.size();
    vector<int> path;
    function<bool(int,unsigned)> visit = [&](int u, unsigned used) {
        path.push_back(u);
        used |= 1u << u;
        if (path.size() == g.size()) return true;
        for (int v = 0; v < n; ++v)
            if (g[u][v] && !(used & (1u << v)) && visit(v,used))
                return true;
        path.pop_back();
        return false;
    };
    for (int u = 0; u < n; ++u)
        if (visit(u,0)) break;
    return path;
}

int main() {
    for (int u : route({{0,1,0,1},{1,0,1,0},{0,1,0,0},{1,0,0,0}}))
        cout << u << ' ';
}
```

## Complexity Intuition

| Worst case | Time | Extra space |
| --- | --- | --- |
| C++ | O(n · n!) | O(n) |

There are O(n!) ordered prefixes without repetition across all lengths. Each call checks up to n columns. One shared path and at most n frames use linear space with fixed-width masks.

## Common Beginner Pitfalls

- Undo the path append on failure. The integer mask is already local.
- An empty result signals empty input or no route.

## Quick Self-Check

<details><summary>Must the last display connect to the first?</summary>

No. That extra requirement makes a cycle.

</details>

<details><summary>Can we permanently mark a failed vertex?</summary>

No. A different prefix leaves different neighbors available.

</details>
