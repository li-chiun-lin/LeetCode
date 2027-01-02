---
title: Monotonic Queue
---

## Everyday Observation & Mental Model

Imagine tracking the **loudest decibel reading** inside the last `3` seconds of a live audio stream. If a reading of `80 dB` arrives right after a `50 dB` reading, that older `50 dB` reading can **never** win any current or future window containing both — because `80 dB` is both *louder* and *newer*!

A **monotonic queue** uses a double-ended **Queue** (`deque`) kept in sorted order from front to back:
- **Back:** pop weaker candidates before pushing the new element.
- **Front:** expire elements whose index fell outside the left edge of the **Sliding Window**.
The best element for the current window always sits right at the front in **$O(1)$**!

## Before You Start

Read **Queue** and **Sliding Window** first. Compare with **Monotonic Stack**: a monotonic queue also expires old items from the **front**.

## Worked Trace

Find the **maximum** of every width-`3` window in `[4, 2, 7, 5, 3]`:

| Index `i` (`val`) | Expired from front | Popped from back | Deque (`idx(val)`) | Window max |
| --- | --- | --- | --- | --- |
| `0 (4)` | — | — | `[0(4)]` | — |
| `1 (2)` | — | — | `[0(4), 1(2)]` | — |
| `2 (7)` | — | `1(2), 0(4)` | `[2(7)]` | **`7`** |
| `3 (5)` | — | — | `[2(7), 3(5)]` | **`7`** |
| `4 (3)` | — | — | `[2(7), 3(5), 4(3)]` | **`7`** |

```mermaid
flowchart LR
    F["Front: expire old idx < i - k + 1"] --- D["Deque (decreasing values)"] --- B["Back: pop <= incoming val"]
```

Result: `[7, 7, 7]`.

## Counterexample: When It Breaks

Using a plain **Stack** instead of a `deque` fails because you cannot drop expired entries from the *front* in $O(1)$. Likewise, forgetting to store **indices** inside the deque makes it impossible to tell when the front element has fallen behind `i - k + 1`!

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <deque>
#include <vector>

std::vector<int> window_maximums(const std::vector<int>& values, std::size_t k) {
    if (k == 0 || k > values.size()) {
        return {};
    }
    std::vector<int> out;
    out.reserve(values.size() - k + 1);
    std::deque<std::size_t> dq; // indices with strictly decreasing values

    for (std::size_t i = 0; i < values.size(); ++i) {
        while (!dq.empty() && dq.front() + k <= i) {
            dq.pop_front();
        }
        while (!dq.empty() && values[dq.back()] <= values[i]) {
            dq.pop_back();
        }
        dq.push_back(i);
        if (i + 1 >= k) {
            out.push_back(values[dq.front()]);
        }
    }
    return out;
}
```

## Complexity Intuition

| Measure (`n` items, window `k`) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Deque window max | $O(n)$ | $O(k)$ deque + $O(n - k + 1)$ output | Each index is pushed once and popped at most once; deque never exceeds `k` items. |

## Common Beginner Pitfalls

- Writing `dq.front() < i - k + 1` in C++ with unsigned `std::size_t` — when `i < k - 1`, `i - k + 1` underflows! Writing `dq.front() + k <= i` avoids underflow completely.
- Forgetting to emit output only once the first full window closes (`i + 1 >= k`).
- Using a heap when a monotonic queue gives $O(n)$ instead of $O(n \log k)$.

## Quick Self-Check

<details><summary>1. Why is `dq.front() + k <= i` safer than `dq.front() <= i - k` in C++?</summary>
When `i < k` with unsigned `std::size_t`, subtracting `k` wraps around to a huge number, whereas `dq.front() + k <= i` stays unsigned-safe for normal array sizes.
</details>

<details><summary>2. How would you flip `window_maximums` to compute window **minimums**?</summary>
Change `values[dq[-1]] <= val` to `values[dq[-1]] >= val` so the deque stays increasing from front to back.
</details>
