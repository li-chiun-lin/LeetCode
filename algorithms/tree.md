---
title: Tree
---

## Everyday Observation & Mental Model

Think of your computer's folder system or a company org chart. There is one top entry (the **root**), branching downward into subfolders or reports (**children**). Every item except the root has exactly one parent above it, and there are never any circular loops leading back up to an ancestor.

That connected, cycle-free hierarchy is a **tree**. Key vocabulary:
- **Root:** the single starting node at the top (no parent).
- **Leaf:** a node with zero children.
- **Depth** of a node: steps from the root down to that node.
- **Height** of a tree (node-count convention used in these guides): the number of nodes on the longest root-to-leaf path (`0` for an empty tree, `1` for a single node).
- **Subtree:** a node together with all descendants beneath it.

## Before You Start

No prior data structures are required. Being comfortable with **Recursion** makes writing tree traversals feel remarkably natural, because every child of a node is itself the root of a smaller tree!

## Worked Trace

An example general (multi-child) tree representing a document outline:

```mermaid
flowchart TD
    Root["Guide (root)"] --> C1["Intro"]
    Root --> C2["Basics"]
    Root --> C3["Appendix"]
    C2 --> C2a["Notes"]
    C2 --> C2b["Tables"]
```

- Nodes: `6`, Edges: `5` (every non-empty tree with $n$ nodes has **exactly $n - 1$ edges**!).
- Leaves: `Intro`, `Notes`, `Tables`, `Appendix`.
- Height (node-count convention): `3` (`Guide → Basics → Notes`).

To count all nodes recursively: `count(node) = 1 + sum(count(child) for child in node.children)`.

## Counterexample: When It Breaks

Suppose you add a single extra shortcut link from `Tables` back up to `Guide`. Now there is a **cycle**, and a naive recursive `count(node)` walks `Guide → Basics → Tables → Guide → ...` forever until the stack overflows! The moment a cycle exists, you have a general graph (**Graph Theory**) and must track a `visited` set.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <vector>

struct GeneralNode {
    int id;
    std::vector<GeneralNode*> children;
};

int count_nodes(const GeneralNode* root) {
    if (root == nullptr) {
        return 0;
    }
    int total = 1;
    for (const GeneralNode* child : root->children) {
        total += count_nodes(child);
    }
    return total;
}

// Height measured in nodes: empty = 0, single node = 1
int tree_height(const GeneralNode* root) {
    if (root == nullptr) {
        return 0;
    }
    int max_child = 0;
    for (const GeneralNode* child : root->children) {
        max_child = std::max(max_child, tree_height(child));
    }
    return 1 + max_child;
}
```

## Complexity Intuition

| Operation | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Count nodes / compute height | $O(n)$ | $O(h)$ | Visits every node and edge once; call-stack depth equals height $h$ ($\le n$). |

Because a tree with $n$ nodes has exactly $n - 1$ edges, traversing all nodes and edges is always linear in $n$.

## Common Beginner Pitfalls

- Mixing up **height measured in nodes** (single node = `1`) vs. **height measured in edges** (single node = `0`). Always state which convention you use.
- Forgetting the `root == nullptr` / `None` base case for an empty tree.
- Assuming a tree is always balanced — a tall chain of $n$ nodes is still a valid tree with $h = n$.

## Quick Self-Check

<details><summary>1. How many edges does a connected tree with `12` nodes always have?</summary>
`11` edges (`n - 1`). Adding even one extra edge creates a cycle; removing even one disconnects the tree.
</details>

<details><summary>2. Why doesn't a rooted tree traversal need a `visited` set when moving strictly parent-to-child?</summary>
Because trees have zero cycles and each child has exactly one parent, so following downward child links can never revisit any node.
</details>
