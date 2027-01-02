---
title: Triangulation
---

## Everyday Observation & Mental Model

A triangle is the simplest solid flat shape — always convex, rigid, and trivial to measure. **Triangulation** slices any simple **Polygon** of `n` vertices into non-overlapping triangles using **`n - 3` diagonals**, producing **`n - 2` triangles**!

For a **convex** polygon, the easiest triangulation is a **fan** radiating out from vertex `0`: `(0, 1, 2), (0, 2, 3), ..., (0, n - 2, n - 1)`. (Non-convex polygons use ear-clipping or sweep-line methods so diagonals stay inside!)

## Before You Start

Read **Polygons** and **Geometry** first.

## Worked Trace

Fan-triangulate a convex pentagon (`n = 5` vertices `0..4`):
- `n - 2 = 3` triangles: `(0, 1, 2)`, `(0, 2, 3)`, `(0, 3, 4)`.
- `n - 3 = 2` diagonals: `(0, 2)` and `(0, 3)`.

```mermaid
flowchart LR
    T1["(0, 1, 2)"] --- D1["diag (0,2)"] --- T2["(0, 2, 3)"] --- D2["diag (0,3)"] --- T3["(0, 3, 4)"]
```

## Counterexample: When It Breaks

Running a simple **fan triangulation** on a **concave** (U-shaped or star-shaped) polygon draws diagonals that cut **straight across empty air outside the polygon**! For general simple polygons, use **ear clipping** (checking convexity + verifying no other vertex lies inside the candidate triangle).

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <tuple>
#include <vector>

// Returns triangle vertex-index triples (0, i, i+1) for a convex polygon with n >= 3 vertices.
std::vector<std::tuple<std::size_t, std::size_t, std::size_t>> fan_triangulate_indices(std::size_t n) {
    if (n < 3) {
        return {};
    }
    std::vector<std::tuple<std::size_t, std::size_t, std::size_t>> tris;
    tris.reserve(n - 2);
    for (std::size_t i = 1; i + 1 < n; ++i) {
        tris.emplace_back(0, i, i + 1);
    }
    return tris;
}
```

## Complexity Intuition

| Operation (`n` vertices) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Convex fan triangulation | $O(n)$ | $O(n)$ output | Emits `n - 2` triangles in a single loop. |
| Ear clipping (general simple polygon) | $O(n^2)$ | $O(n)$ | Checks candidate ears against remaining vertices. |

## Common Beginner Pitfalls

- Applying fan triangulation to concave shapes without checking whether diagonals lie inside.
- Forgetting that `n < 3` yields `0` triangles.
- Mixing up total triangles (`n - 2`) with internal diagonals (`n - 3`).

## Quick Self-Check

<details><summary>1. How many triangles and internal diagonals does any triangulation of a simple octagon (`n = 8`) produce?</summary>
`8 - 2 = 6` triangles and `8 - 3 = 5` internal diagonals.
</details>

<details><summary>2. Why does the sum of interior angles of any simple `n`-gon equal `(n - 2) × 180°`?</summary>
Because any triangulation partitions it into `n - 2` non-overlapping triangles, each contributing `180°`.
</details>
