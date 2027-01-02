---
title: Sliding Window
---

## Everyday Observation & Mental Model

Imagine riding a train past a row of billboards and looking through one rectangular window. As the train moves forward by one billboard, **one new billboard enters** on the right and **one old billboard leaves** on the left — every billboard still in the middle stays in view without being re-read from scratch.

A **sliding window** is a specialized **Two Pointers** pattern for contiguous slices `[left, right]`. Instead of recomputing the sum, count, or property of every slice from scratch, you update a tiny running state incrementally as the window edges slide forward.

## Before You Start

Read **Two Pointers** (and **Array** / **String**) first. Variable-size windows also frequently pair with a **Hash Table** to count items currently inside the window.

## Worked Trace

**Fixed-size window:** Find the largest total rainfall across any `3` consecutive days in `[4, 1, 7, 2, 5, 3]`.

| Window `[left..right]` | Values | Update rule | Running sum | Best so far |
| --- | --- | --- | --- | --- |
| `[0..2]` | `4, 1, 7` | Initial sum | `12` | `12` |
| `[1..3]` | `1, 7, 2` | `12 + 2 - 4` | `10` | `12` |
| `[2..4]` | `7, 2, 5` | `10 + 5 - 1` | `14` | `14` |
| `[3..5]` | `2, 5, 3` | `14 + 3 - 7` | `10` | `14` |

```mermaid
flowchart LR
    W0["[4, 1, 7] -> sum 12"] --> W1["-4, +2 => [1, 7, 2] -> 10"]
    W1 --> W2["-1, +5 => [7, 2, 5] -> 14"]
    W2 --> W3["-7, +3 => [2, 5, 3] -> 10"]
```

**Variable-size window:** Given non-negative errand durations `[15, 25, 10, 20, 5, 30]` and a time budget `55` minutes, find the **longest consecutive block** (returning `(length, start_index)`, breaking ties by earliest start) that fits within `budget`: expand `right` to include the next errand, and while `current > budget`, shrink `left` until the block fits again. Both `[15, 25, 10]` (sum `50`, start `0`) and `[25, 10, 20]` (sum `55`, start `1`) have length `3`, so the earliest-start tie-break returns `(3, 0)`.

## Counterexample: When It Breaks

Suppose you run the variable-size budget window on durations that contain **negative numbers** (say credits `[40, -25, 30, 5]` with `budget = 35`). With non-negative values, expanding `right` never decreases the sum and shrinking `left` never increases it. With negatives, shrinking past `-25` actually **increases** the sum, breaking the monotonic invariant that sliding window relies on!

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <cstddef>
#include <optional>
#include <utility>
#include <vector>

// Uses long long throughout so wide value differences (e.g., INT_MIN and INT_MAX) never overflow.
std::optional<long long> max_window_sum(const std::vector<int>& values, std::size_t k) {
    if (k == 0 || k > values.size()) {
        return std::nullopt;
    }
    long long window_sum = 0;
    for (std::size_t i = 0; i < k; ++i) {
        window_sum += static_cast<long long>(values[i]);
    }
    long long best = window_sum;
    for (std::size_t right = k; right < values.size(); ++right) {
        window_sum += static_cast<long long>(values[right]) - static_cast<long long>(values[right - k]);
        best = std::max(best, window_sum);
    }
    return best;
}

// Returns {best_length, best_start_index} for the longest contiguous block fitting within budget.
std::pair<std::size_t, std::size_t> longest_within_budget(
    const std::vector<int>& non_negative_durations,
    long long budget
) {
    if (budget < 0) {
        return {0, 0};
    }
    std::size_t left = 0;
    long long current = 0;
    std::size_t best_len = 0;
    std::size_t best_start = 0;
    for (std::size_t right = 0; right < non_negative_durations.size(); ++right) {
        current += static_cast<long long>(non_negative_durations[right]);
        while (left <= right && current > budget) {
            current -= static_cast<long long>(non_negative_durations[left++]);
        }
        std::size_t len = right - left + 1;
        if (current <= budget && len > best_len) {
            best_len = len;
            best_start = left;
        }
    }
    return {best_len, best_start};
}
```

## Complexity Intuition

| Operation | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Fixed-size sum window | $O(n)$ | $O(1)$ | Index loop avoids slice copies; adds one incoming element and subtracts one outgoing element per step. |
| Variable-size monotonic window | $O(n)$ | $O(1)$ (or $O(\lvert\Sigma\rvert)$ with counts) | Even with a nested `while`, `left` and `right` each advance at most $n$ times total. |

## Common Beginner Pitfalls

- Assuming a nested `while` inside a `for` loop automatically makes runtime $O(n^2)$ — count how many times `left` can ever move!
- Copying a `k`-element subarray on every step (allocates $O(k)$ extra memory) when an index loop uses $O(1)$ space.
- Applying a shrinking-sum window when **negative** numbers are allowed.

## Quick Self-Check

<details><summary>1. Why does the `while` loop inside `longest_within_budget` still run in $O(n)$ total time?</summary>
Because `left` starts at `0`, never moves backward, and never exceeds `n`, so the inner loop executes at most $n$ iterations across the entire outer loop combined.
</details>

<details><summary>2. What edge case occurs when `k > len(values)` or `k == 0` in a fixed-size window?</summary>
No valid window exists, so checking up front and returning `None` / `std::nullopt` prevents indexing out of bounds.
</details>
