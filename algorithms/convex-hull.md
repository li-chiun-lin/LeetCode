---
title: Convex Hull
---

## Everyday Observation & Mental Model

Imagine hammering nails into a wooden plank at random points and snapping a **stretched rubber band** around the outside. The band hugs only the outermost nails, forming the smallest **convex** polygon that encloses every single point!

Andrew's **Monotone Chain** algorithm builds that hull cleanly in $O(n \log n)$:
1. Sort points lexicographically by `(x, y)` (removing duplicates).
2. Sweep left-to-right to build the **lower hull**, popping the last point whenever adding the new point makes a **non-left (right/collinear)** turn.
3. Sweep right-to-left to build the **upper hull** with the exact same rule.

## Before You Start

Read **Geometry**, **Polygons**, and **Sorting** first.

## Worked Trace

Points: `(0, 0), (1, 1), (2, 0), (2, 2), (0, 2)`:
- Lower sweep: `(0,0) -> (1,1) -> (2,0)` makes a **right turn** → pop `(1,1)`! Keep `[(0,0), (2,0), (2,2)]`.
- Upper sweep (reversed sorted order `(2,2), (2,0), (1,1), (0,2), (0,0)`): keeps `[(2,2), (0,2), (0,0)]` (pops `(2,0)` and `(1,1)` for right turns!).
- Combined (dropping each half's duplicated endpoint): **`[(0,0), (2,0), (2,2), (0,2)]`**!

```mermaid
flowchart LR
    P["Sorted points"] --> L["Lower hull (left -> right)"]
    P --> U["Upper hull (right -> left)"]
    L --> H["Concatenate minus duplicate endpoints"]
    U --> H
```

## Counterexample: When It Breaks

Passing **duplicate** or **all-collinear** points without deduplicating or checking `n <= 1` produces repeated identical vertices inside the hull! Also decide explicitly whether collinear boundary points should be **excluded** (`cross <= 0` pops them) or **kept** (`cross < 0` keeps them).

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <vector>

struct HPoint {
    long long x;
    long long y;
    bool operator<(const HPoint& o) const {
        return x < o.x || (x == o.x && y < o.y);
    }
    bool operator==(const HPoint& o) const {
        return x == o.x && y == o.y;
    }
};

// Exact for coordinates in [-10^9, 10^9] (max |cross| <= 8e18 < LLONG_MAX).
long long cross_turn(const HPoint& o, const HPoint& a, const HPoint& b) {
    return (a.x - o.x) * (b.y - o.y)
         - (a.y - o.y) * (b.x - o.x);
}

// Strict CCW convex hull (drops interior collinear boundary points).
std::vector<HPoint> convex_hull(std::vector<HPoint> pts) {
    std::sort(pts.begin(), pts.end());
    pts.erase(std::unique(pts.begin(), pts.end()), pts.end());
    if (pts.size() <= 1) {
        return pts;
    }
    std::vector<HPoint> lower;
    for (const auto& p : pts) {
        while (lower.size() >= 2 && cross_turn(lower[lower.size() - 2], lower.back(), p) <= 0) {
            lower.pop_back();
        }
        lower.push_back(p);
    }
    std::vector<HPoint> upper;
    for (auto rit = pts.rbegin(); rit != pts.rend(); ++rit) {
        while (upper.size() >= 2 && cross_turn(upper[upper.size() - 2], upper.back(), *rit) <= 0) {
            upper.pop_back();
        }
        upper.push_back(*rit);
    }
    lower.pop_back();
    upper.pop_back();
    lower.insert(lower.end(), upper.begin(), upper.end());
    return lower;
}
```

## Complexity Intuition

| Phase (`n` points) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Sort + deduplicate | $O(n \log n)$ | $O(n)$ | Dominates total cost. |
| Lower & upper hull sweeps | $O(n)$ | $O(n)$ | Each point is pushed once and popped at most once per half. |

## Common Beginner Pitfalls

- Forgetting `lower.pop_back()` / `upper.pop_back()`, duplicating both extreme points (`min` and `max`).
- Using `<= 0` when you actually wanted collinear boundary points kept (`< 0`).
- Overflowing 64-bit `cross` if coordinates exceed `±10^9` (switch to wider arithmetic such as GCC/Clang `__int128` or a big-integer library beyond that range).

## Quick Self-Check

<details><summary>1. Why does dropping `lower[-1]` and `upper[-1]` avoid duplicate vertices?</summary>
The rightmost point ends `lower` and starts `upper`; the leftmost point ends `upper` and starts `lower`. Removing each half's final element keeps both endpoints exactly once!
</details>

<details><summary>2. What does `convex_hull` return for 3 collinear points `[(0,0), (1,1), (2,2)]`?</summary>
`[(0, 0), (2, 2)]` — the two extreme endpoints, because `<= 0` pops the collinear middle point.
</details>
