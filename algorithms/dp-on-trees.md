---
title: DP on Trees
---

## Everyday Observation & Mental Model

Imagine an organization estimating how many chairs each department needs, or picking a subset of non-conflicting team members for a committee where **no manager and direct report can both join**. Each manager only needs two numbers from every direct report below them:
- the best total if that report **joins**, and
- the best total if that report **skips**.

**DP on Trees** is a **Dynamic Programming** specialization applied to a **Tree**. Because a tree has no cycles, solving children completely first (postorder **Depth-First Search**) guarantees every sub-answer is ready by the time we compute its parent!

## Before You Start

Read **Dynamic Programming** (state + transition thinking), **Tree** (subtrees and roots), and **Depth-First Search** (postorder traversal where children return before parents).

## Worked Trace

**Original example — Maximum-weight independent set on a committee tree:** Each node has a score; pick nodes with maximum total score such that no parent-child pair is both chosen.

```mermaid
flowchart TD
    R["Root (10)"] --> A["A (6)"]
    R --> B["B (3)"]
    A --> C["C (4)"]
    A --> D["D (5)"]
```

For each node `u`, compute `(skip[u], take[u])`:
- `take[u] = weight[u] + sum(skip[child])` (if `u` joins, every child must skip).
- `skip[u] = sum(max(skip[child], take[child]))` (if `u` skips, each child chooses freely).

| Node (postorder) | `skip[u]` | `take[u]` |
| --- | --- | --- |
| `C (4)` | `0` | `4` |
| `D (5)` | `0` | `5` |
| `A (6)` | `max(0,4) + max(0,5) = 9` | `6 + 0 + 0 = 6` |
| `B (3)` | `0` | `3` |
| `Root (10)` | `max(9,6) + max(0,3) = 12` | `10 + 9 + 0 = 19` |

Best total at the root: `max(12, 19) = 19` (choose `Root`, `C`, and `D` → `10 + 4 + 5 = 19`).

## Counterexample: When It Breaks

Trying to solve the exact same committee choice **greedily** by always picking the highest-weight node first fails on the 3-node path `A(7) - B(8) - C(7)` (rooted at `A`): picking `B(8)` blocks both `A(7)` and `C(7)`, yielding total `8`, whereas skipping `B` and picking `A + C` achieves `14`. Tree DP considers both local options (`skip` and `take`) cleanly in linear time.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <utility>
#include <vector>

struct WeightedNode {
    int weight;
    std::vector<WeightedNode*> children;
};

// Returns {best_skip, best_take} for the subtree rooted at node
std::pair<long long, long long> solve_subtree(const WeightedNode* node) {
    if (node == nullptr) {
        return {0, 0};
    }
    long long skip = 0;
    long long take = node->weight;
    for (const WeightedNode* child : node->children) {
        auto [child_skip, child_take] = solve_subtree(child);
        skip += std::max(child_skip, child_take);
        take += child_skip;
    }
    return {skip, take};
}

long long max_independent_score(const WeightedNode* root) {
    auto [skip, take] = solve_subtree(root);
    return std::max(skip, take);
}
```

## Complexity Intuition

| Measure | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Postorder tree DP (`2` states per node) | $O(n)$ | $O(h)$ | Every node and parent-child edge is combined once; recursion stack depth is height $h$. |

Notice that unlike a general graph (where picking non-adjacent vertices is NP-hard!), **tree structure** makes it linear!

## Common Beginner Pitfalls

- Returning only one scalar from the recursive helper when the parent needs to know whether the child was taken or skipped.
- Forgetting to pass `parent` (to avoid bouncing back up) when the tree is given as an **undirected adjacency list** rather than downward `children` pointers.
- Computing `take` using `max(child_skip, child_take)` instead of strictly `child_skip`.

## Quick Self-Check

<details><summary>1. Why does postorder traversal guarantee every dependency is ready in Tree DP?</summary>
In postorder DFS, every child subtree finishes returning its DP state before the parent combines those states.
</details>

<details><summary>2. What extra parameter is needed if the tree is stored as an undirected adjacency list?</summary>
Pass the `parent` vertex ID and skip `neighbor == parent` so DFS travels strictly downward and never loops back up to the parent.
</details>
