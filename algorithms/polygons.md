---
title: Polygons
---

## Everyday Observation & Mental Model

Think of hammering pegs into a board in order and stretching a string from peg `0 -> 1 -> 2 -> ... -> n-1 -> 0` to enclose a flat shape. That closed chain of straight edges is a **polygon**.

Using the exact **shoelace formula** (summing signed cross products around the loop), you get the polygon's **exact area** (times `2`, keeping it pure integer!) with zero triangles or square roots:
$$2 \cdot \text{Area} = \left|\sum_{i=0}^{n-1} \bigl(x_i y_{i+1} - y_i x_{i+1}\bigr)\right|.$$

## Before You Start

Read **Geometry** first for exact cross products. **Convex Hull** and **Triangulation** build directly on ordered polygon vertices.

## Worked Trace

Compute the area of the square `[(0, 0), (4, 0), (4, 4), (0, 4)]`:

| Edge `i -> i+1` | `x_i * y_{i+1} - y_i * x_{i+1}` |
| --- | --- |
| `(0,0) -> (4,0)` | `0 - 0 = 0` |
| `(4,0) -> (4,4)` | `16 - 0 = +16` |
| `(4,4) -> (0,4)` | `16 - 0 = +16` |
| `(0,4) -> (0,0)` | `0 - 0 = 0` |

```mermaid
flowchart LR
    V0["(0,0)"] --> V1["(4,0)"] --> V2["(4,4)"] --> V3["(0,4)"] --> V0
```

Sum = `+32` (positive sign also tells you the vertices run **counter-clockwise**!). Area = `32 / 2 = 16`.

## Counterexample: When It Breaks

Passing **unordered** or **self-intersecting** (figure-eight / bowtie) vertices to the shoelace formula cancels positive and negative lobes against each other, giving `0` for a symmetric bowtie even though its enclosed regions have positive area! The formula requires a **simple** (non-self-intersecting) polygon listed in cyclic perimeter order.

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <cstdint>
#include <vector>

struct PolyPoint {
    long long x;
    long long y;
};

// Returns 2 * area (exact integer) for a simple polygon in cyclic order.
// Exact in 64-bit arithmetic when sum of |x_i * y_{i+1} - y_i * x_{i+1}| <= LLONG_MAX
// (for example, coordinates within [-10^6, 10^6] and n <= 10^6).
std::uint64_t double_polygon_area(const std::vector<PolyPoint>& pts) {
    std::size_t n = pts.size();
    if (n < 3) {
        return 0;
    }
    long long twice = 0;
    for (std::size_t i = 0; i < n; ++i) {
        const PolyPoint& a = pts[i];
        const PolyPoint& b = pts[(i + 1) % n];
        twice += a.x * b.y - a.y * b.x;
    }
    return static_cast<std::uint64_t>(twice < 0 ? -twice : twice);
}
```

## Complexity Intuition

| Operation (`n` vertices) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Shoelace `double_polygon_area` | $O(n)$ | $O(1)$ | Single pass around the `n` edges. |

## Common Beginner Pitfalls

- Forgetting to wrap the closing edge from vertex `n - 1` back to `0`.
- Forgetting to take `abs` when vertices happen to be ordered clockwise (negative signed area).
- Losing `.5` precision by integer-dividing `twice // 2` prematurely when exact comparison against `2 * target` suffices.

## Quick Self-Check

<details><summary>1. What extra information does the *sign* of the shoelace sum tell you before taking `abs`?</summary>
Positive means the simple polygon's vertices are ordered **counter-clockwise (CCW)**; negative means **clockwise (CW)**.
</details>

<details><summary>2. Why does keeping `2 * area` avoid floating point completely?</summary>
Every integer polygon's area is always a half-integer (integer or integer + `0.5`), so `2 * area` is always an exact integer!
</details>
