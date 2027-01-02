---
title: Flow Network
---

## Everyday Observation & Mental Model

A sorting room receives three parcels per minute and sends two onward. If storage is forbidden, the proposed schedule fails.

A flow network has directed pipes with maximum rates called capacities. A feasible shipment stays between zero and capacity on each pipe. Every vertex except the source and sink obeys conservation, meaning incoming and outgoing totals agree.

## Before You Start

Review **Directed Acyclic Graph**, **Breadth-First Search**. Cycles are allowed even if the drawing resembles a pipeline. A queue can check reachability, but the checker below only needs balances. Each tuple lists origin, destination, capacity and actual flow. Source is 0 and sink is last. We require nonnegative net delivery.

## Worked Trace

```mermaid
flowchart LR
    S[0] -->|3 of 4| A[1]
    A -->|3 of 3| T[2]
    S -->|1 of 2| T
```

Start balances at [0, 0, 0]. Subtract each shipment at departure and add it at arrival. The first pipe gives [−3, 3, 0], the second [−3, 0, 3], and the direct pipe [−4, 0, 4]. The middle room balances and the sink receives four.

## Counterexample: When It Breaks

Lower only the middle-to-sink flow to 2. All pipes remain within capacity, but the balances become [−4, 1, 3]. One parcel accumulates every minute.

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

#include <array>
bool feasible(int n, const vector<array<int,4>>& pipes) {
    if (n < 2 || pipes.size() > 1000000000ULL) return false;
    vector<long long> balance(n);
    for (auto [u,v,cap,f] : pipes) {
        if (min(u,v) < 0 || max(u,v) >= n || f < 0 || f > cap) return false;
        balance[u] -= f;
        balance[v] += f;
    }
    for (int u = 1; u < n-1; ++u)
        if (balance[u]) return false;
    return balance.back() >= 0 && balance.front() == -balance.back();
}

int main() {
    cout << feasible(3, {{0,1,4,3},{1,2,3,3},{0,2,2,1}});
}
```

## Complexity Intuition

| Worst case | Time | Extra space |
| --- | --- | --- |
| C++ | O(V + E) | O(V) |

Initialize V balances and update two per pipe for E pipes. C++ limits the pipe count to a billion so even summed 32-bit flows fit in signed 64-bit balances.

## Common Beginner Pitfalls

- Use actual shipments when updating balances.
- Feasibility alone does not establish maximum delivery.

## Quick Self-Check

<details><summary>Is zero flow valid with no pipes and two terminals?</summary>

Yes. All balances are zero.

</details>

<details><summary>Does a cycle necessarily break conservation?</summary>

No. Sending one unit around a cycle adds and subtracts one at each stop.

</details>
