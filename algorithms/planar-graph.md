---
title: Planar Graph
---

## Everyday Observation & Mental Model

You want to draw paths between garden beds on paper. Paths may bend but can meet only at shared endpoints.

A planar graph admits at least one such drawing. A face is a region of the drawing, including the outside. For a connected drawing with V vertices, E edges and F faces, Euler’s formula gives V − E + F = 2.

## Before You Start

Review **Graph Theory**. A simple graph has no loops or duplicate edges. For a simple planar graph with at least three vertices, E ≤ 3V − 6. In a connected drawing every face needs at least three edge sides, and each edge contributes two sides, so 3F ≤ 2E. Substitute Euler’s formula. Disconnected drawings can be joined by extra edges before applying the bound.

## Worked Trace

```mermaid
flowchart LR
    A --- B --- C --- A
    A --- D
    B --- D
    C --- D
```

Draw A, B and C as a triangle and put D inside it. Link D to all three corners. Count three inside faces and the outside. Then 4 − 6 + 4 = 2. The six edges exactly meet 3 × 4 − 6. The diagram records connections, so its automatic layout can differ from this drawing.

## Counterexample: When It Breaks

Connect each of three taps to each of three tanks. Nine edges pass the bound of 12 for six vertices. Yet every face would need at least four sides because routes alternate groups and no edge is a bridge. Then 4F ≤ 18 conflicts with F = 2 − 6 + 9 = 5. The code only screens for excessive density.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <iostream>
#include <vector>
#include <queue>
#include <functional>
#include <stdexcept>
#include <utility>
using namespace std;
using Matrix = vector<vector<int>>;

const char* screen(int vertices, long long edges) {
    if (vertices < 0 || edges < 0 ||
        edges > 1LL * vertices * (vertices - 1) / 2)
        throw invalid_argument("invalid simple graph counts");
    if (vertices >= 3 && edges > 3LL * vertices - 6)
        return "nonplanar";
    return "inconclusive";
}

int main() {
    cout << screen(4,6) << '\n' << screen(5,10);
}
```

## Complexity Intuition

| Worst case | Time | Extra space |
| --- | --- | --- |
| C++ | O(1) | O(1) |

Given machine-sized counts, the screen uses a fixed number of arithmetic operations and stores no drawing.

## Common Beginner Pitfalls

- Include the unbounded outside face.
- A crossing in one sketch says nothing about all possible layouts.

## Quick Self-Check

<details><summary>Can five vertices have ten planar edges in a simple graph?</summary>

No. The bound is nine.

</details>

<details><summary>Why skip the bound at two vertices?</summary>

A single connecting edge is planar even though the expression gives zero.

</details>
