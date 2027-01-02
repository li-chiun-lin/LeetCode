---
title: Matching (Graph)
---

## Everyday Observation & Mental Model

Pair tutors 0 and 1 with pupils 2 and 3. Each arrow records an acceptable pairing. A matching selects edges with no shared endpoints. A maximum matching contains as many pairs as possible.

## Before You Start

Review **Graph Theory**, **Bipartite Graph**. The setting involves **Graph Theory**. Here the first half are tutors and the rest pupils. An augmenting path alternates unused and chosen edges between two free endpoints. Flipping choices on it adds one pair. If a larger matching existed, comparing the two would reveal such a path with more new edges than old ones.

## Worked Trace

```mermaid
graph LR
    0[0] --> 2[2]
    0[0] --> 3[3]
    1[1] --> 2[2]
```

1. Tutor 0 takes pupil 2.
2. Tutor 1 requests 2. Mark pupil 2 as tried and ask tutor 0 to move.
3. Tutor 0 takes 3, freeing 2 for tutor 1. Print pairs in pupil order as `1 2` and `0 3`. Both tutors now have partners.

## Counterexample: When It Breaks

Keeping 0 with 2 forever leaves tutor 1 unmatched. That single pair is maximal because no pair can be added directly, yet rearranging gives two pairs.

## Standalone Reference Implementation

Number vertices from 0 through n − 1. Pass a list of directed edges as (u, v) tuples. An empty graph prints no values. Use small examples with these recursive functions. Deep paths can exhaust the call stack.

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
    int split = n / 2;
    vector<vector<int>> choices(split);
    for (auto [u, v] : edges) {
        if (u >= split || v < split) throw invalid_argument("wrong side");
        choices[u].push_back(v);
    }
    vector<int> owner(n, -1), tried(n, -1);
    function<bool(int, int)> assign = [&](int u, int round) {
        for (int v : choices[u]) {
            if (tried[v] == round) continue;
            tried[v] = round;
            if (owner[v] == -1 || assign(owner[v], round)) {
                owner[v] = u;
                return true;
            }
        }
        return false;
    };
    for (int u = 0; u < split; ++u) assign(u, u);
    for (int v = split; v < n; ++v)
        if (owner[v] != -1) cout << owner[v] << ' ' << v << '\n';
}

int main() {
    show(4, {{0, 2}, {0, 3}, {1, 2}});
    cout << '\n';
}
```

## Complexity Intuition

V counts vertices and E counts input edges. Each tutor starts one search. Each pupil is tried once per search, so its current tutor's list is scanned at most once per search. Stamps avoid clearing a whole array each time.

| Time | Extra space |
| --- | --- |
| O(V + VE) | O(V + E) |

## Common Beginner Pitfalls

- The split rounds down for odd n. Supply edges from tutors to pupils.
- Change a pupil's owner only after finding a replacement or an empty spot.

## Quick Self-Check

<details><summary>Can two pupils have the same tutor in the result?</summary>

No. Reassignment moves the old tutor before completing the new pair.

</details>

<details><summary>Does this maximize preference scores?</summary>

No. All acceptable pairings count equally.

</details>
