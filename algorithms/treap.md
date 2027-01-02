---
title: Treap
---

## Everyday Observation & Mental Model

A coat check sorts tickets by number but draws a separate priority for each ticket. A treap uses the ticket number to decide left versus right and the priority to decide which ticket sits higher.

## Before You Start

Review binary search trees, heaps and randomized algorithms. Smaller keys go left and larger keys go right. Here higher priority wins, as in a max-heap. A rotation lifts a child above its parent while keeping keys in sorted order.

## Worked Trace

Use fixed sample draws for reproducibility. Insert key 8 with priority 20, then 3 with 70. The left child wins, so rotate right, making 3 the root. Insert 5 with 40. It goes left of 8 and rotates above 8, staying below 3. The root key is 3.

```mermaid
flowchart TD
    A["3 • 70"] -->|right| B["5 • 40"]
    B -->|right| C["8 • 20"]
```

## Counterexample: When It Breaks

If priorities always equal keys, inserting 1, 2, 3, 4 produces root 4 with a long left chain. Independent random draws keep this pattern unlikely.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <vector>
#include <memory>
#include <random>

struct Node;
using Link = std::unique_ptr<Node>;
struct Node {
    int key;
    unsigned long long priority;
    Link left, right;
    Node(int k, unsigned long long p) : key(k), priority(p) {}
};

void insert(Link& t, int key, unsigned long long priority) {
    if (!t) {
        t = std::make_unique<Node>(key, priority);
        return;
    }
    if (key == t->key) return;
    if (key < t->key) {
        insert(t->left, key, priority);
        if (t->left->priority > t->priority) {
            auto child = std::move(t->left);
            t->left = std::move(child->right);
            child->right = std::move(t);
            t = std::move(child);
        }
    } else {
        insert(t->right, key, priority);
        if (t->right->priority > t->priority) {
            auto child = std::move(t->right);
            t->right = std::move(child->left);
            child->left = std::move(t);
            t = std::move(child);
        }
    }
}

int main() {
    Link root;
    std::mt19937_64 draws(std::random_device{}());
    insert(root, 8, 20);
    insert(root, 3, 70);
    insert(root, 5, 40);
    std::cout << root->key << '\n';
    insert(root, 9, draws());
}
```

## Complexity Intuition

| Operation | Time | Extra space |
| --- | --- | --- |
| Insert, expected | O(log n) | O(log n) stack |
| Insert, worst case | O(n) | O(n) stack |

Insertion follows one path with constant work per level. Independent random priorities with negligible ties give logarithmic expected depth for n keys. The final insertion demonstrates drawing a fresh priority. Very deep chains can exceed recursion limits.

## Common Beginner Pitfalls

- Save the child’s inner subtree during a rotation.
- Duplicate keys are ignored. Equal priorities leave the parent in place.

## Quick Self-Check

<details><summary>Why does 5 stay below 3?</summary>

Its priority 40 is less than 70.

</details>

<details><summary>What order does an inorder walk give before adding 9?</summary>

3, 5, 8 because rotations preserve search order.

</details>
