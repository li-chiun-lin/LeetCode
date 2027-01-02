---
title: Depth-First Search
---

## Everyday Observation & Mental Model

Imagine exploring a hedge maze by always taking the first unvisited corridor straight ahead until you hit a dead end, stepping back only to the most recent fork with an untried passage, and repeating.

**Depth-First Search (DFS)** plunges deeply along one branch before backtracking to explore sibling branches. It can be written cleanly using **Recursion** (which borrows the call stack) or iteratively using an explicit **Stack**.

## Before You Start

Read **Recursion** and **Stack** first. DFS applies directly to **Tree**, **Graph Theory**, and **Matrix** grids.

## Worked Trace

Run DFS starting at `A` on this small tree (visiting left-to-right neighbors):

```mermaid
flowchart TD
    A["1: A"] --> B["2: B"]
    A --> E["5: E"]
    B --> C["3: C"]
    B --> D["4: D"]
```

Order of discovery: **`A → B → C → D → E`**.
Notice how DFS finishes the entire left subtree (`B, C, D`) completely before even touching `E`.

## Counterexample: When It Breaks

Two traps break a naive DFS:
1. **Cycles in a graph:** without tracking a `visited` set, DFS loops around a triangle `A -> B -> C -> A` forever until the stack overflows.
2. **Shortest path in unweighted graphs:** if `Goal` sits 1 hop from `Start` via the *second* branch while the *first* branch wanders 500 hops before reaching `Goal`, DFS reports the 500-hop route first. Use **Breadth-First Search** whenever minimum step count matters!

## Standalone Reference Implementation

### C++

```cpp
#include <unordered_map>
#include <unordered_set>
#include <vector>

std::vector<int> dfs_iterative(
    const std::unordered_map<int, std::vector<int>>& adj,
    int start
) {
    std::vector<int> order;
    std::unordered_set<int> visited;
    std::vector<int> stack{start};

    while (!stack.empty()) {
        int node = stack.back();
        stack.pop_back();
        if (!visited.insert(node).second) {
            continue;
        }
        order.push_back(node);
        auto it = adj.find(node);
        if (it != adj.end()) {
            // Push in reverse so first neighbor is popped first
            for (auto rit = it->second.rbegin(); rit != it->second.rend(); ++rit) {
                if (!visited.count(*rit)) {
                    stack.push_back(*rit);
                }
            }
        }
    }
    return order;
}
```

## Complexity Intuition

| Structure | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Graph ($V$ vertices, $E$ edges) | $O(V + E)$ | $O(V + E)$ worst case | Marks visited on pop, so dense graphs may push duplicate references onto the stack before popping them. |
| Tree ($n$ nodes, height $h$) | $O(n)$ | $O(h)$ recursive ($O(n)$ worst case) | No `visited` set needed when descending strictly parent-to-child. |

## Common Beginner Pitfalls

- Forgetting `visited` on general graphs (or forgetting to handle disconnected graphs with an outer loop over all vertices).
- Hitting recursion-depth limits on deep graphs or long chains (switch to the iterative explicit stack above).
- Using DFS when you actually need the shortest path by hop count (**Breadth-First Search**).

## Quick Self-Check

<details><summary>1. Why does `dfs_iterative` iterate neighbors in `reversed(...)` order?</summary>
Because a stack is LIFO: pushing the first neighbor last puts it on top so it gets popped and explored first, matching natural recursive left-to-right order.
</details>

<details><summary>2. Does checking `visited` on pop (instead of only on push) still prevent infinite loops?</summary>
Yes — each node is processed and expanded at most once, though duplicate unvisited entries can accumulate on the stack ($O(V + E)$ worst-case stack memory rather than $O(V)$).
</details>
