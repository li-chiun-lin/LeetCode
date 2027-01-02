---
title: Kruskal's Algorithm
---

## Everyday Observation & Mental Model

A park planner sorts proposed trails by cost. Accept a trail if it joins separate areas. Otherwise it closes a cycle and adds no connectivity.

## Before You Start

Review **Sorting**, **Union-Find**. The setting involves **Minimum Spanning Tree**. Each vertex begins in its own connected group, or component. Follow parent pointers to find its root. Joining distinct roots attaches the smaller group to the larger one. The next accepted trail is a cheapest way out of its component. Across any split of the vertices into two sides, a cheapest crossing edge is safe if no chosen edge crosses yet. Adding it to an optimal tree creates a cycle. Removing another crossing edge on that cycle restores a tree without increasing cost.

## Worked Trace

```mermaid
graph LR
    0[0] ---|4| 1[1]
    0[0] ---|2| 2[2]
    1[1] ---|1| 2[2]
    1[1] ---|5| 3[3]
    2[2] ---|3| 3[3]
```

1. Sorted costs are 1, 2, 3, 4, 5. Take 1–2 and 0–2. Now {0, 1, 2} is connected.
2. Take 2–3 for 3. The total is 1 + 2 + 3 = `6`.
3. Both remaining trails have endpoints in the same component. Skip both.

## Counterexample: When It Breaks

If a triangle costs 1, 2, 3 and the only trail to a fourth site costs 8, taking the three cheapest trails isolates that site. Skip 3 and pay 11 total.

## Standalone Reference Implementation

Number vertices from 0 through n − 1. Pass a list of undirected edges as (u, v, weight) tuples. An empty graph prints no values.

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

using Edge = tuple<int, int, int>;
void show(int n, const vector<Edge>& edges) {
    if (n < 0) throw invalid_argument("negative count");
    for (auto [u, v, w] : edges) {
        if (u < 0 || v < 0 || u >= n || v >= n)
            throw invalid_argument("invalid endpoint");
    }
    if (n == 0) return;
    vector<int> parent(n), size(n, 1);
    iota(parent.begin(), parent.end(), 0);
    auto root = [&](int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];
            x = parent[x];
        }
        return x;
    };
    auto join = [&](int a, int b) {
        a = root(a);
        b = root(b);
        if (a == b) return false;
        if (size[a] < size[b]) swap(a, b);
        parent[b] = a;
        size[a] += size[b];
        return true;
    };
    long long total = 0;
    int remaining = n - 1;
    auto sorted = edges;
    sort(sorted.begin(), sorted.end(), [](Edge a, Edge b) {
        return get<2>(a) < get<2>(b);
    });
    for (auto [u, v, w] : sorted) {
        if (join(u, v)) {
            total += w;
            --remaining;
        }
    }
    if (remaining) cout << "disconnected";
    else cout << total;
}

int main() {
    show(4, {{0, 1, 4}, {0, 2, 2}, {1, 2, 1}, {1, 3, 5}, {2, 3, 3}});
    cout << '\n';
}
```

## Complexity Intuition

V counts vertices and E counts input edges. Sorting a copy dominates the nearly constant amortized group operations. The copy stores E entries.

| Time | Extra space |
| --- | --- |
| O(V + E log(E + 2)) | O(V + E) |

## Common Beginner Pitfalls

- Sort by weight at index 2.
- Count successful joins only.

## Quick Self-Check

<details><summary>Can a self-loop help?</summary>

No. It joins a root to itself.

</details>

<details><summary>What happens with ties?</summary>

Any order works among equal weights. The selected trails can differ.

</details>
