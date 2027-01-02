---
title: Heap (Priority Queue)
---

## Everyday Observation & Mental Model

A café calls the earliest pickup time first, even if that ticket arrived last. A priority queue lets you insert tickets and remove the next one by priority. A min-heap implements this by keeping each parent no larger than its children. Following that rule all the way up puts a minimum at the root.

## Before You Start

Picture a binary tree (at most two children per node) filled by rows from the left. Store those rows in an array starting at index zero. The children of index i are at 2i + 1 and 2i + 2 when those positions exist.

## Worked Trace

Insert minutes [8, 3, 6, 2]. The array grows from [8] to [3, 8] to [3, 8, 6]. The new 2 passes 8 and then 3, giving [2, 3, 6, 8]. Remove 2 and move the last 8 to the root. Swapping with the smaller child gives [3, 8, 6]. Draining the queue prints 2, 3, 6, 8.

```mermaid
flowchart LR
    A[2] --> B[3]
    A --> C[6]
    B --> D[8]
```

## Counterexample: When It Breaks

Reading the backing array as a sorted list fails on [3, 8, 6]. Both children satisfy the parent rule, yet 8 precedes 6. Only the root is guaranteed to be smallest.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <vector>
#include <functional>
#include <queue>

void serve(const std::vector<int>& times) {
    std::priority_queue<int, std::vector<int>, std::greater<int>> heap;
    for (int t : times) heap.push(t);
    while (!heap.empty()) {
        std::cout << heap.top() << ' ';
        heap.pop();
    }
}

int main() {
    serve({8, 3, 6, 2});
}
```

## Complexity Intuition

Each row roughly doubles capacity, so a repair crosses O(log n) levels for n tickets. Reading the root takes O(1). With dynamic array growth amortized across pushes, inserting and draining all tickets costs O(n log n) worst case and O(n) extra storage.

## Common Beginner Pitfalls

- C++ defaults to largest first. The greater comparator puts the minimum first.
- Check for an empty queue before reading or removing its root.

## Quick Self-Check

<details><summary>Can two tickets have the same time?</summary>

Yes. Each insertion creates an entry.

</details>

<details><summary>Why swap down with the smaller child?</summary>

Moving the larger child up could leave the smaller one below a larger parent.

</details>
