---
title: Algorithms
---

## Everyday Observation & Mental Model

A cooking recipe tells you the exact sequence of actions that turns raw ingredients into a finished loaf of bread. An **algorithm** plays the same role for computing: a finite, unambiguous set of steps that transforms an input into the desired output.

Different recipes can bake the same bread with wildly different effort. One approach might stir flour a spoonful at a time; another uses a mixer and finishes in minutes. In computing, we care about three questions in order:
1. **Does it always produce the right answer?** (Correctness)
2. **How much time and memory does it spend as the input grows?** (Complexity)
3. **Can someone else read and trust every step?** (Clarity)

## Before You Start

No prior data structure is required here. This page acts as your map for reading the rest of the guide:
- **Beginner** guides introduce building blocks such as **Array**, **String**, **Hash Table**, **Stack**, **Queue**, **Linked List**, **Tree**, and **Recursion**.
- **Broader / Subtopic** links reflect strict "is a kind of" relationships (for example, a **Binary Tree** is a kind of **Tree**).
- **Applies to** links show which structures a technique operates on (for example, **Prefix Sum** applies to an **Array**).
- **Learn first** links suggest helpful background before reading a page.

## Worked Trace

Suppose you want to find the highest afternoon temperature from a weekly log: `[21, 24, 19, 27, 25, 22, 26]`.

A simple algorithm maintains one note called `best_so_far`, initialized to the very first reading (`21`), and scans left to right:

| Step | Current reading | Compare with `best_so_far` | Updated `best_so_far` |
| --- | --- | --- | --- |
| Start | `21` | First item | `21` |
| 2 | `24` | `24 > 21` (update) | `24` |
| 3 | `19` | `19 <= 24` (keep) | `24` |
| 4 | `27` | `27 > 24` (update) | `27` |
| 5 | `25` | `25 <= 27` (keep) | `27` |
| 6 | `22` | `22 <= 27` (keep) | `27` |
| 7 | `26` | `26 <= 27` (keep) | `27` |

When the scan ends, `best_so_far = 27` is guaranteed to be the largest value because every reading was compared against it at least once. That guarantee is called a **loop invariant**.

```mermaid
flowchart LR
    I["Input: [21, 24, 19, 27, 25, 22, 26]"] --> S["Initialize best = 21"]
    S --> L["Compare each remaining value"]
    L --> O["Output: 27"]
```

## Counterexample: When It Breaks

Initializing `best_so_far = 0` instead of the first element looks harmless on summer logs, yet fails completely on a winter log `[-8, -5, -12, -3]`: the algorithm wrongly outputs `0`, a temperature that never even occurred. Always test assumptions against empty, negative, duplicate, and single-element inputs.

## Standalone Reference Implementation

### C++

```cpp
#include <optional>
#include <vector>

std::optional<int> find_maximum(const std::vector<int>& readings) {
    if (readings.empty()) {
        return std::nullopt;
    }
    int best = readings[0];
    for (std::size_t i = 1; i < readings.size(); ++i) {
        if (readings[i] > best) {
            best = readings[i];
        }
    }
    return best;
}
```

## Complexity Intuition

Big-O notation measures how work grows as the input length $n$ grows, ignoring tiny constant factors:

| Measure | Cost | Why |
| --- | --- | --- |
| Time | $O(n)$ | Each of the $n$ readings is inspected once. |
| Extra Space | $O(1)$ | Only one variable (`best`) is stored regardless of how long the log is. |

Common growth rates from fastest to slowest: $O(1)$ (constant) < $O(\log n)$ (halving each step) < $O(n)$ (one pass) < $O(n \log n)$ (efficient sorting) < $O(n^2)$ (checking every pair).

## Common Beginner Pitfalls

- Picking an arbitrary sentinel like `0` or `9999` instead of deriving initial state from the input or using an explicit empty check.
- Jumping straight to code before stating the loop invariant or checking the smallest possible input (length `0` or `1`).
- Optimizing before measuring: a clear $O(n)$ algorithm beats a fragile trick every time.

## Quick Self-Check

<details><summary>1. Why does the loop invariant guarantee correctness for `find_maximum`?</summary>
After checking the first $k$ elements, `best` equals the maximum among those first $k$ elements. When $k = n$, `best` equals the maximum of the entire sequence.
</details>

<details><summary>2. What should happen when `readings` is empty?</summary>
There is no maximum element to return, so returning an explicit "missing" value (`std::nullopt` in C++) avoids crashing or fabricating a fake answer.
</details>
