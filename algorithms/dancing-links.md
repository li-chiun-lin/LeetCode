---
title: Dancing Links
---

## Everyday Observation & Mental Model

Imagine a circular rail of shift cards. Temporarily bypass a card by connecting its neighbors. Leave the card’s own links intact so it remembers where to return. This reversible edit is the core of Dancing Links.

## Before You Start

A doubly linked list stores previous and next neighbors. Algorithm X tries rows that cover required columns exactly once. In a sparse matrix, where most entries are zero, Dancing Links connects just the ones along rows and columns. This demo isolates one vertical ring of available workers.

## Worked Trace

Index 0 is a permanent header. Follow next links to read workers 1, 2, 3. Hide 2 by joining 1 to 3. Hide 3 by joining 1 to 0. Restore 3, then 2. The header again leads through all three workers.

```mermaid
flowchart LR
    A[1 2 3] -->|hide 2| B[1 3] -->|hide 3| C[1]
    C -->|restore 3| D[1 3] -->|restore 2| E[1 2 3]
```

## Counterexample: When It Breaks

Restore 2 first and it points to the still-hidden 3. Restoring 3 then sets the next link of 1 directly to 3, skipping 2. Undo edits in reverse order.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <array>
using namespace std;

array<int, 4> beforeNode{3, 0, 1, 2};
array<int, 4> afterNode{1, 2, 3, 0};

void hide(int x) {
    afterNode[beforeNode[x]] = afterNode[x];
    beforeNode[afterNode[x]] = beforeNode[x];
}

void restore(int x) {
    afterNode[beforeNode[x]] = x;
    beforeNode[afterNode[x]] = x;
}

void show() {
    for (int x = afterNode[0]; x; x = afterNode[x])
        cout << x << ' ';
    cout << '\n';
}

int main() {
    show();
    hide(2);
    show();
    hide(3);
    show();
    restore(3);
    show();
    restore(2);
    show();
}
```

## Complexity Intuition

Each hide or restore writes two links, taking O(1) time and extra space. For n workers, storing the ring takes O(n) space and displaying it takes O(n) time at most. A full column operation costs time proportional to the links it edits.

## Common Beginner Pitfalls

- Only hide an active worker, never the header.
- Keep removed nodes alive. Their saved links supply the undo information.

## Quick Self-Check

<details><summary>What does an empty ring look like?</summary>

Both header links lead back to the header.

</details>

<details><summary>How does a full solver use this?</summary>

It hides a column header and removes conflicting row entries from other columns, then reverses those edits when backtracking.

</details>
