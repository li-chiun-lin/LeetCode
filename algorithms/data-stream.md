---
title: Data Stream
---

## Everyday Observation & Mental Model

Think of watching rainfall pour through a gauge rather than inspecting a static jar sitting on a table. You do not get to see tomorrow's drops before reporting today's average, and storing every drop forever would overflow your bucket.

A **data stream** algorithm processes values **one at a time as they arrive**, updating compact running summaries (mean, variance, sliding window count, top-$k$, or random sample) without keeping the entire history in memory.

## Before You Start

Read **Queue** first (for fixed-horizon buffers). Advanced stream tasks often combine **Heap (Priority Queue)** (running median / top-$k$) or **Reservoir Sampling** (fair sampling of unknown length).

## Worked Trace

Track a **running average over the last `3` readings** (fixed memory `O(k)`) as sensor readings `[10, 20, 30, 40, 20]` arrive:

| Incoming | Buffer (max `3`) | Dropped | Running sum | Average |
| --- | --- | --- | --- | --- |
| `10` | `[10]` | — | `10` | `10.0` |
| `20` | `[10, 20]` | — | `30` | `15.0` |
| `30` | `[10, 20, 30]` | — | `60` | `20.0` |
| `40` | `[20, 30, 40]` | `10` | `90` | `30.0` |
| `20` | `[30, 40, 20]` | `20` | `90` | `30.0` |

```mermaid
flowchart LR
    S["Incoming item"] --> U["Update O(k) state"]
    U --> E["Evict expired item"]
    E --> Q["Answer current query immediately"]
```

## Counterexample: When It Breaks

Computing the **exact median** of an unbounded stream using only `sum` and `count` fails — averages throw away ordering! Even keeping a growing list and re-sorting after every arrival costs $O(n^2 \log n)$. You need two **Heaps** (max-heap lower half, min-heap upper half) for exact streaming medians in $O(\log n)$ per arrival.

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <optional>
#include <queue>

class MovingAverage {
    std::size_t capacity_;
    std::queue<double> window_;
    double sum_ = 0.0;

public:
    explicit MovingAverage(std::size_t window_size) : capacity_(window_size) {}

    std::optional<double> push(double value) {
        if (capacity_ == 0) {
            return std::nullopt;
        }
        window_.push(value);
        sum_ += value;
        if (window_.size() > capacity_) {
            sum_ -= window_.front();
            window_.pop();
        }
        return sum_ / static_cast<double>(window_.size());
    }
};
```

## Complexity Intuition

| Operation (`k` window size) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| `push` (moving average) | $O(1)$ | $O(k)$ | One enqueue, at most one dequeue, and one sum update. |

## Common Beginner Pitfalls

- Dividing by `capacity_` instead of `window_.size()` before the first `k` readings arrive (warm-up period!).
- Floating-point drift over millions of `+=` / `-=` updates on wildly varying scales (periodically recomputing `sum_` fixes accumulated rounding error).
- Buffering the whole stream into memory when only a fixed summary is required.

## Quick Self-Check

<details><summary>1. Why must `MovingAverage` divide by `len(self._window)` rather than `self._capacity` on early items?</summary>
Until `k` items have arrived, fewer than `k` values sit in the sum; dividing by `k` would understate the true average of the observed prefix.
</details>

<details><summary>2. What risk arises if a huge outlier enters and later leaves a floating-point running sum?</summary>
Subtracting a huge value after adding small values can leave noticeable rounding error (catastrophic cancellation) inside `sum_`.
</details>
