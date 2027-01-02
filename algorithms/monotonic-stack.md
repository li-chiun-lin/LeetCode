---
title: Monotonic Stack
---

## Everyday Observation & Mental Model

Imagine standing in a line of people of varying heights looking strictly to the **right**. A very tall person standing in front blocks everyone shorter behind them from ever seeing past them — those shorter people are no longer useful candidates for future taller-person queries.

A **monotonic stack** is a specialized **Stack** whose entries stay strictly increasing or strictly decreasing from bottom to top. Whenever a new element arrives that breaks the ordering, you **pop** the outdated elements — and that exact pop event tells each popped element its nearest greater (or smaller) neighbor!

## Before You Start

Read **Stack** and **Array** first. Storing **indices** (not just values) inside the stack lets you compute distances and look up values simultaneously.

## Worked Trace

For each day's temperature in `[18, 15, 16, 22, 19]`, find the index of the **first strictly warmer day to the right** (or `-1` if none). Maintain a decreasing stack of *waiting* indices:

| Day `i` (`temp`) | Popped (resolved!) | Stack after pushing `i` | `next_warmer` |
| --- | --- | --- | --- |
| `0 (18)` | — | `[0(18)]` | `[-1,-1,-1,-1,-1]` |
| `1 (15)` | — | `[0(18), 1(15)]` | `[-1,-1,-1,-1,-1]` |
| `2 (16)` | `1(15)` → warmer is `2` | `[0(18), 2(16)]` | `[-1, 2,-1,-1,-1]` |
| `3 (22)` | `2(16)` → `3`; `0(18)` → `3` | `[3(22)]` | `[ 3, 2, 3,-1,-1]` |
| `4 (19)` | — | `[3(22), 4(19)]` | `[ 3, 2, 3,-1,-1]` |

```mermaid
flowchart LR
    D["Incoming 22"] --> P1["Pops 16 -> ans[2]=3"]
    D --> P2["Pops 18 -> ans[0]=3"]
    D --> Push["Push 3(22)"]
```

## Counterexample: When It Breaks

Using `>=` instead of `>` when you want a **strictly** warmer day falsely matches an equal temperature `[20, 20]` as "warmer"! Always double-check `<` vs. `<=` (and `>` vs. `>=`) for strict vs. non-strict neighbors.

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <vector>

// Returns index of first strictly greater element to the right, or -1 if none exists.
std::vector<int> next_strictly_greater_index(const std::vector<int>& values) {
    std::vector<int> result(values.size(), -1);
    std::vector<std::size_t> st; // indices of values in non-increasing order
    for (std::size_t i = 0; i < values.size(); ++i) {
        while (!st.empty() && values[i] > values[st.back()]) {
            result[st.back()] = static_cast<int>(i);
            st.pop_back();
        }
        st.push_back(i);
    }
    return result;
}
```

## Complexity Intuition

| Measure (`n` items) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Next-greater pass | $O(n)$ | $O(n)$ | Each index is pushed **once** and popped **at most once**, capping total work at `2n` stack operations. |

## Common Beginner Pitfalls

- Storing values instead of **indices**, losing the ability to write answers at the original position or compute span widths.
- Worrying the nested `while` loop makes runtime $O(n^2)$ (amortized push/pop count proves $O(n)$!).
- Forgetting that elements still sitting in the stack when the scan finishes have no qualifying neighbor (left at `-1`).

## Quick Self-Check

<details><summary>1. Why does the nested `while` loop inside `next_strictly_greater_index` take $O(n)$ total time?</summary>
Every index enters the stack exactly once and can be popped at most once, so the `while` body runs at most `n` times across the entire `for` loop.
</details>

<details><summary>2. What happens to elements remaining on the stack after the loop ends?</summary>
No later element was strictly greater than them, so their answer stays `-1`.
</details>
