---
title: Heuristic Search
---

## Everyday Observation & Mental Model

A cyclist follows signs showing estimated minutes left. A heuristic is a rule of thumb for ranking choices. Greedy best-first search always tries the waiting stop with the smallest estimate, ignoring minutes already spent.

## Before You Start

Breadth-first search uses arrival order. A heap is a priority queue that quickly removes the lowest score instead. In a graph, vertices represent stops and edges represent rides. The examples use a fixed directed map with nonnegative times and estimates h = [2, 1, 2, 0].

## Worked Trace

Start at 0. Stop 1 has estimate 1 and stop 2 has estimate 2. Expand 1 first, then pick goal 3 with estimate zero. The ride takes 8 + 1 = 9 minutes.

```mermaid
flowchart LR
    A[0] -->|8| B[1]
    A -->|1| C[2]
    B -->|1| D[3]
    C -->|2| D
```

## Counterexample: When It Breaks

The route through 2 takes just 1 + 2 = 3 minutes. Even accurate estimates at both intermediate stops fail to guarantee a cheapest trip when the first ride is ignored.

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
    vector<bool> seen(4);
    seen[s] = true;
    q.emplace(h[s], s, 0);
    while (!q.empty()) {
        auto [score, u, cost] = q.top();
        q.pop();
        if (u == t) return cost;
        for (auto [v, minutes] : roads[u]) {
            long long next = cost + minutes;
            if (seen[v]) continue;
            seen[v] = true;
            q.emplace(h[v], v, next);
        }
    }
    return -1;
}

int main() {
    cout << ride(0, 3) << '\n';
}
```

## Complexity Intuition

The fixed demo takes constant resources. For V stops and E rides, including map storage, each stop enters the heap at most once, so time is O(V log(V+1) + E) and space is O(V + E), assuming constant-time marking.

## Common Beginner Pitfalls

- Mark stops when inserting to avoid cycling.
- Treat −1 as failure. A zero-minute trip can be real.

## Quick Self-Check

<details><summary>Why restrict the destination to 3?</summary>

The estimates refer specifically to that goal.

</details>

<details><summary>What happens when starting at 3?</summary>

The first removal returns zero minutes.

</details>
