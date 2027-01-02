---
title: Floyd–Warshall Algorithm
---

## Everyday Observation & Mental Model

A rail desk wants fares for every ordered pair of stations. Build a square table with departures in rows and arrivals in columns. Allow one more transfer station per round.

## Before You Start

Review **Dynamic Programming**, **Matrix**. The setting involves **Graph Theory**, **Matrix**, **Shortest Path**. Initially only direct rides and zero-cost stays are allowed. With station k newly available, a best route either avoids k or splits there into two routes using earlier transfers.

## Worked Trace

```mermaid
graph LR
    0[0] -->|5| 1[1]
    0[0] -->|10| 2[2]
    1[1] -->|2| 2[2]
    2[2] -->|4| 0[0]
```

1. Allow 0. The route 2 → 0 → 1 costs 4 + 5 = 9.
2. Allow 1. The fare 0 → 2 falls from 10 to 5 + 2 = 7.
3. Allow 2. The fare 1 → 0 becomes 2 + 4 = 6. The printed rows are `0 5 7`, `6 0 2`, `4 9 0`.

## Counterexample: When It Breaks

Change 2 → 0 to −8. The loop through 0, 1, 2 costs −1. A negative diagonal means some trip back to its start earns credit indefinitely. The program reports the cycle instead of printing a misleading table.

## Standalone Reference Implementation

Number vertices from 0 through n − 1. Pass a list of directed edges as (u, v, weight) tuples. An empty graph prints no values.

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
    const long long inf = numeric_limits<long long>::max();
    vector<vector<long long>> d(n, vector<long long>(n, inf));
    for (int i = 0; i < n; ++i) d[i][i] = 0;
    for (auto [u, v, w] : edges)
        d[u][v] = min(d[u][v], (long long)w);
    for (int k = 0; k < n; ++k) {
        if (d[k][k] < 0) {
            cout << "negative cycle";
            return;
        }
        for (int i = 0; i < n; ++i)
            for (int j = 0; j < n; ++j)
                if (d[i][k] != inf && d[k][j] != inf)
                    d[i][j] = min(d[i][j], d[i][k] + d[k][j]);
    }
    for (const auto& row : d) {
        for (auto x : row) {
            if (x == inf) cout << "inf ";
            else cout << x << ' ';
        }
        cout << '\n';
    }
}

int main() {
    show(3, {{0, 1, 5}, {0, 2, 10}, {1, 2, 2}, {2, 0, 4}});
    cout << '\n';
}
```

## Complexity Intuition

V counts vertices and E counts input edges. Read E fares, then check V² pairs for each transfer. The matrix holds V² cells.

| Time | Extra space |
| --- | --- |
| O(E + V³) | O(V²) |

## Common Beginner Pitfalls

- Keep k outermost to preserve the transfer rule.
- Keep the cheapest parallel fare.
- Check each diagonal before its round. The highest numbered station on a negative simple cycle can already return via lower stations.

## Quick Self-Check

<details><summary>Can fares differ by direction?</summary>

Yes. Here the fare from 0 to 1 is 5 and the reverse is 6.

</details>

<details><summary>How is a missing route displayed?</summary>

It stays at infinity, printed as inf.

</details>
