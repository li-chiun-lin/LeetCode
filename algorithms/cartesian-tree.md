---
title: Cartesian Tree
---

## Everyday Observation & Mental Model

A row of stalls lists prices. Choose the cheapest stall as root, then do the same on each side. A Cartesian tree keeps stalls in street order while giving cheaper stalls priority.

## Before You Start

Review binary trees, heaps and monotonic stacks. Inorder traversal visits left subtree, node, then right subtree. A min-heap requires each parent to cost at most as much as its children. A monotonic stack keeps indices in nondecreasing price order.

## Worked Trace

Prices [5, 2, 6, 3] start with index 0 on the stack. Index 1 pops 0 and takes it as a left child. Index 2 becomes the right child of 1. Index 3 pops 2, puts 2 on its left and replaces the right child of 1. The final stack [1, 3] traces the right edge of the tree. Parent indices are [1, −1, 3, 1].

```mermaid
flowchart TD
    A["1 • price 2"] -->|left| B["0 • price 5"]
    A -->|right| C["3 • price 3"]
    C -->|left| D["2 • price 6"]
```

## Counterexample: When It Breaks

Heap order alone permits swapping the root’s children. That would put index 3 before index 1 in an inorder walk, losing the street order.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <vector>
#include <climits>

std::vector<int> parents(const std::vector<int>& a) {
    if (a.size() > INT_MAX) throw std::length_error("index");
    std::vector<int> p(a.size(), -1), stack;
    for (int i = 0; i < int(a.size()); ++i) {
        int last = -1;
        while (!stack.empty() && a[stack.back()] > a[i]) {
            last = stack.back();
            stack.pop_back();
        }
        if (!stack.empty()) p[i] = stack.back();
        if (last != -1) p[last] = i;
        stack.push_back(i);
    }
    return p;
}

int main() {
    for (int p : parents({5,2,6,3})) std::cout << p << " ";
    std::cout << '\n';
}
```

## Complexity Intuition

| Operation | Time | Extra space |
| --- | --- | --- |
| Build n nodes | O(n) | O(n) |

Each index enters once and leaves at most once. The result and stack each need at most n entries. Empty input returns an empty array.

## Common Beginner Pitfalls

- Reparent only the last popped node. Earlier pops already belong inside its subtree.
- Strict comparison keeps the earlier equal minimum above the later one.

## Quick Self-Check

<details><summary>Which index is the root?</summary>

Index 1, the only entry with parent −1.

</details>

<details><summary>What shape do increasing prices give?</summary>

A chain of right children because nothing is popped.

</details>
