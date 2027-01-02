---
title: Memoization
---

## Everyday Observation & Mental Model

Imagine writing a small sticky note on your desk the first time you calculate a tricky tax rate, so the next time someone asks about the exact same income bracket, you read the sticky note in one second instead of redoing the arithmetic.

**Memoization** keeps a cache (usually a **Hash Table** or array) inside a recursive function: before computing `f(state)`, check whether `state` is already cached; if so, return immediately; otherwise compute, store, and return.

## Before You Start

Read **Recursion** and **Hash Table** first. Memoization is the top-down style of **Dynamic Programming** — ideal when only a subset of states are reachable or when recursive transitions feel more natural than table loop order.

## Worked Trace

Count paths across a `3 × 3` grid moving only **right** or **down** from `(0, 0)` to `(2, 2)`:
`paths(r, c) = paths(r + 1, c) + paths(r, c + 1)`, base `paths(2, 2) = 1`.

```mermaid
flowchart TD
    S["(0,0)"] --> A["(1,0)"]
    S --> B["(0,1)"]
    A --> C["(1,1) computed once!"]
    B -. "cache hit" .-> C
    A --> D["(2,0)"]
    C --> E["(2,1)"]
    C --> F["(1,2)"]
```

Without caching, `(1, 1)` is recomputed from both `(1, 0)` and `(0, 1)`. With memoization, `(1, 1)` is calculated once (`paths(1, 1) = 2`) and returned instantly on every subsequent visit. Total paths to `(2, 2)`: `6`.

## Counterexample: When It Breaks

Memoizing a function with **hidden mutable state or side effects** (such as reading a global counter or depending on a mutable list passed by reference that changes between calls) returns **stale wrong answers** from the cache! Memoization requires **pure functions** where the output depends strictly on the cache key.

## Standalone Reference Implementation

### C++

```cpp
#include <cstdint>
#include <unordered_map>

// Memoized count of right/down paths on a rows x cols grid (returns 0 if invalid).
class GridPathCounter {
    int rows_;
    int cols_;
    std::unordered_map<long long, std::uint64_t> cache_;

    long long pack(int r, int c) const {
        return (static_cast<long long>(r) << 32) | static_cast<unsigned int>(c);
    }

    std::uint64_t dfs(int r, int c) {
        if (r >= rows_ || c >= cols_) {
            return 0;
        }
        if (r == rows_ - 1 && c == cols_ - 1) {
            return 1;
        }
        long long key = pack(r, c);
        auto it = cache_.find(key);
        if (it != cache_.end()) {
            return it->second;
        }
        std::uint64_t ans = dfs(r + 1, c) + dfs(r, c + 1);
        cache_[key] = ans;
        return ans;
    }

public:
    std::uint64_t count(int rows, int cols) {
        if (rows <= 0 || cols <= 0) {
            return 0;
        }
        rows_ = rows;
        cols_ = cols;
        cache_.clear();
        return dfs(0, 0);
    }
};
```

## Complexity Intuition

| Measure (`m × n` grid) | Naive Recursion | Memoized Recursion | Why |
| --- | --- | --- | --- |
| Time | Exponential | $O(m \cdot n)$ | Each `(r, c)` state is computed once and cached. |
| Extra Space | $O(m + n)$ stack | $O(m \cdot n)$ cache + $O(m + n)$ stack | Stores one entry per visited state plus active call frames. |

## Common Beginner Pitfalls

- Caching **mutable objects** or omitting a parameter that affects the return value from the cache key.
- Reusing a stale cache across two different grid dimensions without clearing it first.
- Hitting recursion-depth limits on very long paths (switch to bottom-up tabulation when depth grows huge).

## Quick Self-Check

<details><summary>1. Why must a memoized function be pure with respect to its cache key?</summary>
If two calls pass the same key yet produce different results because of external mutable state, returning the stored answer from the first call silently corrupts the second call.
</details>

<details><summary>2. When can bottom-up tabulation outperform memoization?</summary>
When every state must be visited anyway and deep recursion risks call-stack overflow or hash-lookup overhead.
</details>
