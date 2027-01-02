---
title: Bidirectional Search
---

## Everyday Observation & Mental Model

Two walkers count train links from opposite stations. Each explores all stations one hop farther before switching sides. When their explored areas touch, add the distances to the meeting point.

## Before You Start

In graph theory, stations are vertices and links are edges. Breadth-first search visits layers of equal hop count. A hash table maps stations to distances. Here consecutive station numbers allow arrays instead. Assume undirected links with valid endpoints.

## Worked Trace

On the five-station line below, start at 0 and aim for 4. The forward layer discovers 1, then the backward layer discovers 3. Forward reaches 2 at distance 2. Backward reaches 2 at distance 2, giving 4 hops. Before that last expansion the explored radii totaled 3 without overlap, ruling out any shorter route.

```mermaid
flowchart LR
    A[0] --- B[1] --- C[2] --- D[3] --- E[4]
```

## Counterexample: When It Breaks

On a one-way link 0 → 1, walking out of 1 finds nothing. For directed routes the backward search must follow incoming edges.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <vector>
#include <queue>
#include <utility>
using namespace std;

int hops(const vector<vector<int>>& g, int s, int t) {
    if (s < 0 || t < 0 || size_t(s) >= g.size() || size_t(t) >= g.size())
        return -1;
    if (s == t) return 0;
    vector<int> a(g.size(), -1), b(g.size(), -1);
    queue<int> q, r;
    q.push(s);
    r.push(t);
    a[s] = b[t] = 0;
    while (!q.empty() && !r.empty()) {
        for (size_t left = q.size(); left > 0; --left) {
            int u = q.front();
            q.pop();
            for (int v : g[u]) {
                if (a[v] >= 0) continue;
                a[v] = a[u] + 1;
                if (b[v] >= 0) return a[v] + b[v];
                q.push(v);
            }
        }
        swap(q, r);
        swap(a, b);
    }
    return -1;
}

int main() {
    cout << hops({{1}, {0,2}, {1,3}, {2,4}, {3}}, 0, 4) << '\n';
}
```

## Complexity Intuition

Each side queues each vertex at most once. For V vertices and E links, worst-case time is O(V + E) and extra space is O(V). Meeting early can save many link inspections.

## Common Beginner Pitfalls

- Swap the distance arrays along with the queues.
- Freeze the layer size before adding neighbors. Switching after individual stations can spoil the stopping rule.

## Quick Self-Check

<details><summary>What if the endpoints coincide?</summary>

A valid station needs zero hops to reach itself.

</details>

<details><summary>Why stop when one queue empties?</summary>

That side exhausted its connected region without meeting the other.

</details>
