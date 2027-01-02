---
title: Geometry
---

## Everyday Observation & Mental Model

Imagine standing at point `A`, walking to point `B`, and checking whether point `C` sits to your **left**, to your **right**, or **straight ahead** along the same line. Beginners often reach for `atan2` angles or line slopes `(y2 - y1) / (x2 - x1)` — and immediately hit division-by-zero on vertical lines and floating-point rounding bugs!

Computational **Geometry** replaces fragile slopes and angles with **exact integer cross products**:
$$\text{cross}(A, B, C) = (B_x - A_x)(C_y - A_y) - (B_y - A_y)(C_x - A_x).$$
- `> 0`: counter-clockwise (left turn).
- `< 0`: clockwise (right turn).
- `== 0`: collinear (straight line).

## Before You Start

Read **Math** first. **Polygons**, **Convex Hull**, and **Triangulation** all build straight on top of this single orientation test!

## Worked Trace

Check orientation of `A = (0, 0)`, `B = (4, 0)`, `C = (4, 3)`:
- `AB = (4, 0)`, `AC = (4, 3)`.
- `cross = 4 * 3 - 0 * 4 = +12 > 0` → **left turn (CCW)**!

Swap `C` to `(4, -3)`:
- `cross = 4 * (-3) - 0 * 4 = -12 < 0` → **right turn (CW)**!

```mermaid
flowchart LR
    A["A(0,0)"] --> B["B(4,0)"]
    B -->|"cross = +12 (left turn)"| C1["C(4,3)"]
    B -->|"cross = -12 (right turn)"| C2["C'(4,-3)"]
```

## Counterexample: When It Breaks

Computing line slopes `(y2 - y1) / (x2 - x1)` fails immediately on **vertical segments** (`x2 == x1` → division by zero!) and misclassifies nearly collinear large points like `(0, 0), (10^9, 10^9 + 1), (2*10^9, 2*10^9 + 2)` under 64-bit floating-point arithmetic. Exact integer cross products (safe in standard 64-bit `long long` for coordinates within `[-10^9, 10^9]`) have **zero rounding error**.

## Standalone Reference Implementation

### C++

```cpp
#include <cstdint>

struct Point2D {
    long long x;
    long long y;
};

// Returns >0 for CCW (left turn), <0 for CW (right turn), 0 for collinear.
// Exact for coordinates in [-10^9, 10^9] (max |cross| <= 8e18 < LLONG_MAX).
int orientation(const Point2D& a, const Point2D& b, const Point2D& c) {
    long long dx1 = b.x - a.x;
    long long dy1 = b.y - a.y;
    long long dx2 = c.x - a.x;
    long long dy2 = c.y - a.y;
    long long cross = dx1 * dy2 - dy1 * dx2;
    if (cross > 0) return 1;
    if (cross < 0) return -1;
    return 0;
}

// Exact for coordinates in [-10^9, 10^9] (max dx^2 + dy^2 <= 8e18 < ULLONG_MAX).
std::uint64_t squared_distance(const Point2D& a, const Point2D& b) {
    std::uint64_t dx = static_cast<std::uint64_t>(b.x >= a.x ? b.x - a.x : a.x - b.x);
    std::uint64_t dy = static_cast<std::uint64_t>(b.y >= a.y ? b.y - a.y : a.y - b.y);
    return dx * dx + dy * dy;
}
```

## Complexity Intuition

| Operation | Time | Extra Space | Why |
| --- | --- | --- | --- |
| `orientation` / `squared_distance` | $O(1)$ | $O(1)$ | Exact integer subtractions and multiplications — zero `sqrt` or trig! |

## Common Beginner Pitfalls

- Comparing Euclidean distances with `sqrt` when comparing **squared distances** gives the exact same order without floating-point inaccuracy.
- Dividing by `dx` (slopes) instead of cross-multiplying.
- Overflowing `long long` in C++ if coordinates exceed `±10^9` (`dx * dy` exceeds `4e18`; use wider arithmetic beyond that range).

## Quick Self-Check

<details><summary>1. Why should you compare squared distances instead of calling `sqrt`?</summary>
Because $f(x) = x^2$ is strictly increasing for $x \ge 0$, `d1 < d2` if and only if `d1² < d2²`, avoiding both slow `sqrt` calls and floating-point rounding errors.
</details>

<details><summary>2. What does `orientation(a, b, c) == 0` tell you geometrically?</summary>
The three points `a`, `b`, and `c` are **collinear** (they lie on a single straight line, including when two points coincide).
</details>
