---
title: Binary Search Tree
---

## Everyday Observation & Mental Model

Think of an alphabetical card catalog where every divider card enforces one strict rule: everything filed to the **left** comes strictly before the divider, and everything filed to the **right** comes strictly after it. At each card, a single comparison rules out the entire opposite cabinet — much like **Binary Search** inside a **Binary Tree**.

Let us fix two explicit conventions for this entire guide:
- **Height `h`:** the number of nodes on the longest root-to-leaf path (`h = 0` for an empty tree, `h = 1` for a single node).
- **Duplicate keys:** **ignore duplicate keys on insert** (alternative valid conventions include storing a frequency counter per node or consistently placing equals on one side).

## Before You Start

Read **Binary Tree** (for `left`/`right` shape), **Binary Search** (for discarding one region per comparison), and **Recursion** (for descending and returning subtrees cleanly).

## Worked Trace

Insert keys `[14, 5, 29, 3, 18, 9]` one by one into an empty BST:

```mermaid
flowchart TD
    N14["14"] --> N5["5"]
    N14 --> N29["29"]
    N5 --> N3["3"]
    N5 --> N9["9"]
    N29 --> N18["18"]
```

- Tree height `h = 3` (e.g., `14 -> 5 -> 9`).
- **Search `18`:** `18 > 14` (go right to `29`) → `18 < 29` (go left to `18`) → **Found** in 3 comparisons.
- **Insert `9` again:** matches existing `9` → ignored per our duplicate-key policy.
- **Inorder traversal (Left, Node, Right):** yields `[3, 5, 9, 14, 18, 29]` — always sorted!

## Counterexample: When It Breaks

Insert already-sorted keys `[3, 5, 9, 14, 18, 29]` in order into an ordinary (unbalanced) BST:

```mermaid
flowchart TD
    S3["3"] --> S5["5"] --> S9["9"] --> S14["14"] --> S18["18"] --> S29["29"]
```

The tree collapses into a right-skewed chain with height `h = 6 = n`. Searching for the **root (`3`)** still finishes in **$O(1)$** (1 comparison), yet searching for the **deepest key (`29`)** or a **missing value (`99`)** visits all `6` nodes — so **worst-case** lookup degrades to linear time $O(n)$. Self-balancing trees (such as AVL trees, red-black trees, or randomized **Treap**s) prevent that collapse.

## Standalone Reference Implementation

### C++

```cpp
// Generic textbook BST node (duplicate-key policy: ignore duplicates on insert)
struct BstNode {
    int key;
    BstNode* left = nullptr;
    BstNode* right = nullptr;
};

BstNode* bst_insert(BstNode* root, int key) {
    if (root == nullptr) {
        return new BstNode{key};
    }
    if (key < root->key) {
        root->left = bst_insert(root->left, key);
    } else if (key > root->key) {
        root->right = bst_insert(root->right, key);
    }
    return root; // key == root->key: ignored
}

bool bst_contains(const BstNode* root, int target) {
    const BstNode* curr = root;
    while (curr != nullptr) {
        if (target == curr->key) {
            return true;
        }
        curr = (target < curr->key) ? curr->left : curr->right;
    }
    return false;
}

void bst_destroy(BstNode* root) {
    if (root == nullptr) {
        return;
    }
    bst_destroy(root->left);
    bst_destroy(root->right);
    delete root;
}
```

## Complexity Intuition

| Operation | General Bound | Balanced (`h = O(log n)`) | Skewed Worst Case (`h = n`) | Why |
| --- | --- | --- | --- | --- |
| Search / Insert | $O(h)$ | $O(\log n)$ | $O(n)$ | Each comparison descends exactly one level along a single root-to-leaf path. |
| Space | $O(n)$ nodes | $O(n)$ nodes | $O(n)$ nodes | Iterative search uses $O(1)$ extra space; recursive insert uses $O(h)$ stack space. |

Note that even in a skewed tree, looking up the root takes $O(1)$ — it is the **worst-case** path length $h$ that grows linearly to $n$.

## Common Beginner Pitfalls

- Claiming a plain BST guarantees $O(\log n)$ operations without rebalancing.
- Validating BST ordering by checking only immediate children (`left < node < right`) instead of passing full allowed `(low, high)` bounds down each subtree — a deep node in the left subtree must stay smaller than **every** ancestor it sits left of.
- Mixing duplicate-key policies inconsistently between `insert` and `search`.

## Quick Self-Check

<details><summary>1. Why does BST lookup take $O(h)$ rather than always $O(\log n)$?</summary>
Because height $h$ depends on insertion order. A balanced tree keeps $h = O(\log n)$, whereas sorted insertion into a plain BST produces a chain of height $h = n$, making worst-case lookups $O(n)$.
</details>

<details><summary>2. In the skewed chain `3 -> 5 -> 9 -> 14 -> 18 -> 29`, how many comparisons find `3` versus `29`?</summary>
Finding root `3` takes just `1` comparison ($O(1)$), whereas finding deepest key `29` takes `6` comparisons ($O(n)$).
</details>
