---
title: A* Search
---

## Everyday Observation & Mental Model

A cyclist choosing a route adds minutes already ridden (g) to an estimate of minutes left (h). A* tries the lowest g + h first. An admissible estimate never overshoots the true remaining cost and is zero at the goal.

## Before You Start

Dijkstra’s algorithm prioritizes cost already paid. Heuristic search adds guidance toward a goal. A shortest path minimizes total edge cost. A matrix of grid cells can also form a graph, with steps between neighbors. The examples use a fixed directed map with nonnegative times and estimates h = [2, 1, 2, 0].

## Worked Trace

Start at 0 with score 2. Stop 1 scores 8 + 1 = 9. Stop 2 scores 1 + 2 = 3, so expand 2. The goal scores 3 + 0 = 3. Pop it and return 3 minutes.

```mermaid
flowchart LR
    A[0] -->|8| B[1]
    A -->|1| C[2]
    B -->|1| D[3]
    C -->|2| D
```

## Counterexample: When It Breaks

Set h at stop 2 to 20. Its score becomes 21, so the route through 1 reaches the front with cost 9 before the better route gets explored. The estimate exceeds the actual remaining 2.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <vector>
#include <queue>
#include <tuple>
#include <functional>
#include <limits>
using namespace std;

long long ride(int s, int t) {
    const vector<vector<pair<int,int>>> roads{
        {{1,8}, {2,1}}, {{3,1}}, {{3,2}}, {}
    };
    if (s < 0 || s >= 4 || t != 3) return -1;
    const int h[] = {2, 1, 2, 0};
    using Entry = tuple<long long, int, long long>;
    priority_queue<Entry, vector<Entry>, greater<Entry>> q;
    vector<long long> best(4, numeric_limits<long long>::max());
    best[s] = 0;
    q.emplace(h[s], s, 0);
    while (!q.empty()) {
        auto [score, u, cost] = q.top();
        q.pop();
        if (cost != best[u]) continue;
        if (u == t) return cost;
        for (auto [v, minutes] : roads[u]) {
            long long next = cost + minutes;
            if (next >= best[v]) continue;
            best[v] = next;
            q.emplace(next + h[v], v, next);
        }
    }
    return -1;
}

int main() {
    cout << ride(0, 3) << '\n';
}
```

## Complexity Intuition

The fixed demo takes constant resources. For V stops and E rides, including map storage, a consistent estimate obeys h(u) ≤ cost(u,v) + h(v) on each ride, as here. Each stop then expands at most once. Up to E improvements give O(V + E log(E+2)) time and O(V + E) space. Inconsistent estimates can cause repeated expansions.

## Common Beginner Pitfalls

- Wait for the goal to leave the heap before returning.
- Skip obsolete entries when a cheaper route has replaced their cost.

## Quick Self-Check

<details><summary>What if all estimates are zero?</summary>

The priority becomes g alone, as in Dijkstra’s algorithm.

</details>

<details><summary>What happens when starting at 3?</summary>

The first removal returns zero minutes.

</details>
