---
title: Breadth-First Search
---

## Everyday Observation & Mental Model

Drop a pebble into a calm pond and watch the circular ripples expand outward. First the ripple touches spots `1` meter away, then `2` meters away, then `3` meters away — never skipping ahead to ring `3` before ring `2` is complete.

**Breadth-First Search (BFS)** explores a **Tree**, **Graph**, or **Matrix** grid ring by ring using a **Queue**. Because all distance-`d` nodes finish before any distance-`(d + 1)` node leaves the front, the **first** time BFS reaches a node is guaranteed to use the fewest steps (when every move costs `1`).

## Before You Start

Read **Queue** first (and remember to use `std::queue` in C++, never `vector::erase(begin())`).

## Worked Trace

Find shortest step distances from station `A` in an unweighted subway map:

```mermaid
flowchart LR
    A["A (d=0)"] --- B["B (d=1)"]
    A --- C["C (d=1)"]
    B --- D["D (d=2)"]
    C --- E["E (d=2)"]
    D --- E
```

| Dequeued | Distance | Newly enqueued neighbors | Queue afterward |
| --- | --- | --- | --- |
| `A` | `0` | `B (1)`, `C (1)` | `[B, C]` |
| `B` | `1` | `D (2)` | `[C, D]` |
| `C` | `1` | `E (2)` | `[D, E]` |
| `D` | `2` | — (`E` already marked!) | `[E]` |
| `E` | `2` | — | `[]` |

Every station receives its exact minimum number of hops from `A`.

## Counterexample: When It Breaks

Suppose edge `A -> E` costs `10` minutes while `A -> B -> E` costs `2 + 2 = 4` minutes. BFS reaches `E` in **1 hop** (`cost 10`) before exploring `B -> E` (**2 hops**, `cost 4`), so plain BFS **cannot** find cheapest weighted paths! Switch to **0-1 BFS** (weights in `{0, 1}`) or **Dijkstra's Algorithm** (non-negative weights).

## Standalone Reference Implementation

### C++

```cpp
#include <queue>
#include <unordered_map>
#include <vector>

std::unordered_map<int, int> bfs_distances(
    const std::unordered_map<int, std::vector<int>>& adj,
    int start
) {
    std::unordered_map<int, int> dist;
    std::queue<int> q;
    dist[start] = 0;
    q.push(start);

    while (!q.empty()) {
        int node = q.front();
        q.pop();
        auto it = adj.find(node);
        if (it == adj.end()) {
            continue;
        }
        for (int neighbor : it->second) {
            if (!dist.count(neighbor)) {
                dist[neighbor] = dist[node] + 1;
                q.push(neighbor);
            }
        }
    }
    return dist;
}
```

## Complexity Intuition

| Structure | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Graph ($V$ vertices, $E$ edges) | $O(V + E)$ | $O(V)$ | Each vertex enters and leaves the queue once; each edge is checked at most once (or twice if undirected). |

Mark nodes as visited **when enqueueing them** (not when dequeuing them) so the same neighbor never gets added to the queue dozens of times by different parents in the same ring.

## Common Beginner Pitfalls

- Marking `visited` only upon dequeue instead of enqueue, causing huge duplicate queue growth in dense graphs.
- Using BFS directly on graphs with unequal positive edge weights (use **Dijkstra's Algorithm** instead).
- Removing from the front of a `std::vector` with `erase(begin())` instead of using `std::queue` or `std::deque`.

## Quick Self-Check

<details><summary>1. Why should you record `dist[neighbor]` right when you push `neighbor` onto the queue?</summary>
It guarantees each reachable vertex is enqueued exactly once, keeping queue size bounded by $V$ and preventing duplicate work.
</details>

<details><summary>2. What property of a queue guarantees BFS finds shortest unweighted paths?</summary>
FIFO order keeps nodes sorted by non-decreasing distance from `start`, so every node at distance `d` is explored before any node at distance `d + 1`.
</details>
