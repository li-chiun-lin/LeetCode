---
title: Union-Find
---

## Everyday Observation & Mental Model

Track café tables pushed together for groups. Union merges groups. Find follows parent pointers to a representative called the root. Equal roots mean shared seating.

## Before You Start

Review **Array**, **Tree**. The setting involves **Graph Theory**. Start each table as its own parent. Attach the smaller tree to the larger one. During lookup, redirect each visited pointer to its grandparent to shorten future trips.

## Worked Trace

```mermaid
graph LR
    0[0] --- 1[1]
    2[2] --- 3[3]
    1[1] --- 2[2]
    0[0] --- 3[3]
```

1. Join 0–1 and 2–3. Roots 0 and 2 each represent two tables.
2. Join 1–2. Root 2 now points to 0, leaving 3 → 2 → 0.
3. Join 0–3. Looking up 3 shortens its path to 0. Both roots match, so skip the merge.
4. Table 4 stands alone. The printed group count is `2`.

## Counterexample: When It Breaks

Separate tables 1 and 2 again. The stored pointers cannot say whether another link still connects their groups. Rebuild from the remaining edges for a deletion.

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
    for (auto [u, v] : edges) {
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
    int groups = n;
    for (auto [u, v] : edges)
        if (join(u, v)) --groups;
    cout << groups;
}

int main() {
    show(5, {{0, 1}, {2, 3}, {1, 2}, {0, 3}});
    cout << '\n';
}
```

## Complexity Intuition

V counts vertices and E counts input edges. The two arrays cost O(V). With size balancing and path shortening, the average cost over many operations grows like the extremely slow inverse Ackermann function α.

| Time | Extra space |
| --- | --- |
| O(V + E α(V)) amortized | O(V) |

## Common Beginner Pitfalls

- Compare roots instead of immediate parents.
- Read sizes only at roots.

## Quick Self-Check

<details><summary>Does joining a table to itself change the count?</summary>

No. The roots already match.

</details>

<details><summary>Is the root always the smallest ID?</summary>

No. A larger tree can absorb a smaller ID.

</details>
