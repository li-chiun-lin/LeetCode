---
title: Recursion
---

## Everyday Observation & Mental Model

Imagine opening a set of nested wooden Russian dolls. To count how many dolls sit inside the outermost shell, you open one doll: if nothing is inside, the count is `1`; otherwise, the count is `1` plus the count inside the smaller doll.

**Recursion** expresses a solution in terms of a strictly smaller copy of itself. Every sound recursive function needs two ingredients:
1. A **base case** that answers the tiniest input directly without recursing further.
2. A **recursive step** that shrinks the input toward the base case and combines the sub-answer.

## Before You Start

Read **Stack** first — every recursive call pauses the caller and pushes a small frame (local variables + return address) onto the program's **call stack**.

## Worked Trace

Compute `factorial(4) = 4 × 3 × 2 × 1` (with base case `0! = 1`):

```mermaid
flowchart TB
    F4["factorial(4)"] --> F3["factorial(3)"]
    F3 --> F2["factorial(2)"]
    F2 --> F1["factorial(1)"]
    F1 --> F0["factorial(0) = 1"]
    F0 -. "returns 1" .-> F1
    F1 -. "returns 1" .-> F2
    F2 -. "returns 2" .-> F3
    F3 -. "returns 6" .-> F4
```

- **Going down (pushing frames):** `4 -> 3 -> 2 -> 1 -> 0`.
- **Coming back up (popping frames):** `1 -> 1*1=1 -> 2*1=2 -> 3*2=6 -> 4*6=24`.

Each paused call waits patiently for its smaller call to return before finishing its own multiplication.

## Counterexample: When It Breaks

Two classic failures break recursion immediately:
1. **Missing or unreachable base case:** `factorial(n)` called with `n = -1` when the base case checks only `n == 0` counts down `-1, -2, -3, ...` until the call stack overflows!
2. **Repeated overlapping subproblems:** naive recursive Fibonacci calls `fib(k)` exponentially many times ($O(2^n)$), recomputing `fib(2)` millions of times for `n = 40`. Adding caching (**Memoization** / **Dynamic Programming**) fixes that immediately.

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <cstdint>
#include <optional>
#include <vector>

std::optional<std::uint64_t> factorial(int n) {
    if (n < 0 || n > 20) { // 21! overflows 64-bit unsigned int
        return std::nullopt;
    }
    if (n == 0) {
        return 1;
    }
    return static_cast<std::uint64_t>(n) * (*factorial(n - 1));
}

long long sum_slice(const std::vector<int>& values, std::size_t idx = 0) {
    if (idx >= values.size()) {
        return 0;
    }
    return static_cast<long long>(values[idx]) + sum_slice(values, idx + 1);
}
```

## Complexity Intuition

| Measure | Linear Recursion (`factorial(n)`) | Branching Recursion (naive `fib(n)`) | Why |
| --- | --- | --- | --- |
| Time | $O(n)$ | $O(\varphi^n) \approx O(1.618^n)$ | Total number of calls made in the recursion tree. |
| Call-stack Space | $O(n)$ | $O(n)$ | Maximum simultaneous depth of paused stack frames. |

Remember: **recursion depth equals extra stack memory**, even when you allocate zero arrays yourself! Python also enforces a default recursion limit (often ~1,000 frames), so very deep linear chains are safer written as loops.

## Common Beginner Pitfalls

- Checking `n == 0` without guarding negative inputs or empty containers.
- Failing to shrink the problem strictly on every branch (infinite recursion / stack overflow).
- Recomputing identical subcalls repeatedly instead of noticing overlapping subproblems (**Memoization**).

## Quick Self-Check

<details><summary>1. Why does naive recursive Fibonacci still use only $O(n)$ space even though it takes exponential time?</summary>
Because calls run one branch at a time depth-first; once a branch returns, its stack frames are popped and reused, so at most $n$ frames sit on the call stack simultaneously.
</details>

<details><summary>2. What is the difference between a base case and a recursive step?</summary>
A base case terminates recursion directly for the smallest input(s); a recursive step reduces the current input strictly toward a base case and combines the returned result.
</details>
