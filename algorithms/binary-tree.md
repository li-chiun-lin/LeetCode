---
title: Binary Tree
---

## Everyday Observation & Mental Model

Imagine a yes/no decision chart where every question splits into at most two branches: **left** and **right**. A **binary tree** is a rooted **Tree** where every node has **at most two children**, conventionally named `left` and `right` (either or both may be empty).

Several important structures specialize binary trees by adding extra rules — for example, **Binary Search Tree** (ordering left < node < right) and **Heap (Priority Queue)** (parent priority dominates children).

## Before You Start

Read **Tree** and **Recursion** first. Because every binary tree node simply holds `(value, left, right)`, recursive helpers read almost like plain English.

## Worked Trace

Consider this 5-node binary tree:

```mermaid
flowchart TD
    N1["M"] --> N2["G"]
    N1 --> N3["T"]
    N2 --> N4["C"]
    N2 --> N5["K"]
```

Three standard depth-first **traversal orders** visit the exact same nodes in different sequences, depending only on *when* you record the current node:

| Traversal | Visit order | Result on tree above |
| --- | --- | --- |
| **Preorder** | Node, Left, Right | `M, G, C, K, T` |
| **Inorder** | Left, Node, Right | `C, G, K, M, T` |
| **Postorder** | Left, Right, Node | `C, K, G, T, M` |

A fourth order (**Level-order**, via **Breadth-First Search**) visits row by row: `M, G, T, C, K`.

## Counterexample: When It Breaks

Suppose you try to reconstruct a **unique** binary tree from **only** its preorder output `A, B, C`. At least five distinct shapes share that exact preorder (e.g., `A -> left B -> left C`, `A -> right B -> right C`, `A` with left `B` and right `C`, etc.). A single traversal without null markers omits shape information!

## Standalone Reference Implementation

### C++

```cpp
#include <string>
#include <vector>

struct BinaryNode {
    std::string label;
    BinaryNode* left = nullptr;
    BinaryNode* right = nullptr;
};

void inorder(const BinaryNode* node, std::vector<std::string>& out) {
    if (node == nullptr) {
        return;
    }
    inorder(node->left, out);
    out.push_back(node->label);
    inorder(node->right, out);
}

void postorder(const BinaryNode* node, std::vector<std::string>& out) {
    if (node == nullptr) {
        return;
    }
    postorder(node->left, out);
    postorder(node->right, out);
    out.push_back(node->label);
}
```

## Complexity Intuition

| Operation | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Preorder / Inorder / Postorder | $O(n)$ | $O(h)$ | Each node is visited once; stack depth equals tree height $h$ ($\approx \log_2 n$ balanced, $n$ skewed). |
| Level-order (BFS) | $O(n)$ | $O(w)$ | Queue holds up to one full level of width $w$ ($\le n/2 + 1$), and temporarily remnants of two adjacent levels during transitions. |

## Common Beginner Pitfalls

- Confusing **full** (0 or 2 children per node), **complete** (levels filled top-to-bottom, left-to-right), and **perfect** (every internal node has exactly 2 children and all leaves share the exact same depth) binary trees.
- Assuming every binary tree is automatically sorted like a **Binary Search Tree**.
- Treating `left` and `right` as interchangeable — in a binary tree, a single left child is structurally distinct from a single right child.

## Quick Self-Check

<details><summary>1. Which traversal visits children completely before their parent (useful for freeing memory or computing subtree totals)?</summary>
**Postorder** (Left, Right, Node), because both subtrees finish before the current node runs.
</details>

<details><summary>2. What is the maximum number of nodes at depth `d` (root at depth `0`) in a binary tree?</summary>
$2^d$ nodes (`1` at depth `0`, `2` at depth `1`, `4` at depth `2`, and so on).
</details>
