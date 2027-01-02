---
title: K-D Tree
---

## Everyday Observation & Mental Model

A park map marks drinking fountains. To count fountains inside a rectangle, split the map west and east, then split each side south and north. A k-dimensional tree alternates coordinates so a search can skip entire regions.

## Before You Start

Review binary search trees and coordinate geometry. Each node of this binary tree holds a point (x, y). Choose the median, the middle point in sorted order, using x at depth zero and y at depth one. Repeat with alternating axes. Tied coordinates can occur on either side.

## Worked Trace

Sort (1, 4), (2, 1), (4, 3), (6, 5), (8, 2) by x. The root is (4, 3). Sorting each pair by y and choosing the upper middle gives the children below. Count points with x from 1 to 3 and y from 1 to 4 inclusive. The root lies too far east, so skip its entire right side. Both western points qualify. The count is 2.

```mermaid
flowchart TD
    A["4, 3 • split x"] --> B["1, 4 • split y"]
    A --> C["6, 5 • split y"]
    B --> D["2, 1"]
    C --> E["8, 2"]
```

## Counterexample: When It Breaks

Pruning on equality can miss a fountain. With x coordinates [2, 2, 2], a query for x = 2 may need both subtrees even though the root lies on the boundary.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <vector>
#include <array>
#include <memory>

using Point = std::array<int, 2>;
struct Node {
    Point p;
    int axis;
    std::unique_ptr<Node> left, right;
};

std::unique_ptr<Node> build(std::vector<Point> a, std::size_t depth = 0) {
    if (a.empty()) return nullptr;
    int axis = depth % 2;
    std::sort(a.begin(), a.end(), [axis](Point p, Point q) {
        return p[axis] < q[axis];
    });
    auto mid = a.begin() + a.size()/2;
    auto t = std::make_unique<Node>();
    t->p = *mid;
    t->axis = axis;
    t->left = build(std::vector<Point>(a.begin(), mid), depth+1);
    t->right = build(std::vector<Point>(mid+1, a.end()), depth+1);
    return t;
}

std::size_t countInside(const Node* t, Point lo, Point hi) {
    if (lo[0] > hi[0] || lo[1] > hi[1])
        throw std::invalid_argument("rectangle");
    if (!t) return 0;
    auto p = t->p;
    int d = t->axis;
    std::size_t n = lo[0] <= p[0] && p[0] <= hi[0] &&
                    lo[1] <= p[1] && p[1] <= hi[1];
    if (lo[d] <= p[d]) n += countInside(t->left.get(), lo, hi);
    if (hi[d] >= p[d]) n += countInside(t->right.get(), lo, hi);
    return n;
}

int main() {
    auto t = build({{1,4},{2,1},{4,3},{6,5},{8,2}});
    std::cout << countInside(t.get(), {1,1}, {3,4}) << '\n';
}
```

## Complexity Intuition

| Operation | Time | Extra space |
| --- | --- | --- |
| Build n points | O(n log² n) | O(n) peak |
| Count, worst case | O(n) | O(log n) stack |

Each of the logarithmically many levels sorts groups costing at most O(n log n) combined. Copies along an active path shrink geometrically. A rectangle covering the map visits every point, but the median splits keep recursion shallow.

## Common Beginner Pitfalls

- Check both coordinates for membership even when pruning uses one.
- Include the point stored at each internal node.

## Quick Self-Check

<details><summary>Which axis is used at depth two?</summary>

x, because the cycle repeats every two levels.

</details>

<details><summary>How many points does an empty map contribute?</summary>

Zero, for every well-formed rectangle.

</details>
