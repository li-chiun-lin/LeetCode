---
title: Sweep Line
---

## Everyday Observation & Mental Model

Imagine dragging a vertical ruler slowly from left to right across a wall timeline filled with colored sticky notes (meetings, shifts, reservations). Every time the ruler hits the **left edge** of a note, one more note becomes active (`+1`); every time it passes the **right edge**, that note ends (`-1`).

Instead of checking every pair of intervals or marking every single minute on a clock, **sweep line** records only the `2n` endpoint **events**, sorts them, and jumps directly from event to event!

## Before You Start

Read **Sorting** first (events are processed in coordinate order). Sweep line applies naturally to interval timelines, **Array** schedules, and 2D **Geometry** problems.

## Worked Trace

Find the **peak simultaneous bookings** for half-open reservations `[start, end)`: `[1, 4)`, `[2, 6)`, `[4, 7)`, `[5, 8)`.

Create events `(time, delta)` where ends (`-1`) sort **before** starts (`+1`) at the same timestamp (because `[1, 4)` finishes before `[4, 7)` begins!):

| Time | Delta | Active count | Peak so far |
| --- | --- | --- | --- |
| `1` | `+1` | `1` | `1` |
| `2` | `+1` | `2` | `2` |
| `4` | `-1` | `1` | `2` |
| `4` | `+1` | `2` | `2` |
| `5` | `+1` | `3` | `3` |
| `6` | `-1` | `2` | `3` |
| `7` | `-1` | `1` | `3` |
| `8` | `-1` | `0` | `3` |

```mermaid
flowchart LR
    E1["t=1 (+1): 1"] --> E2["t=2 (+1): 2"] --> E3["t=4 (-1): 1"] --> E4["t=4 (+1): 2"] --> E5["t=5 (+1): 3 (peak)"] --> E6["t=6..8: 0"]
```

Peak simultaneous bookings: **`3`** (during `[5, 6)`).

## Counterexample: When It Breaks

Look at timestamp `4` if you accidentally sort `+1` (start) **before** `-1` (end) for half-open intervals `[1, 4)` and `[4, 7)`: active briefly spikes to `2` at instant `4` even though the two reservations never overlap! Conversely, for **closed** intervals `[1, 4]` and `[4, 7]` that count touching endpoints as overlapping, `+1` must sort **before** `-1`. Tie-break order is half the algorithm!

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <utility>
#include <vector>

// Half-open intervals [start, end): ends (-1) sort before starts (+1) at equal times.
int peak_overlap_half_open(const std::vector<std::pair<long long, long long>>& intervals) {
    std::vector<std::pair<long long, int>> events;
    events.reserve(intervals.size() * 2);
    for (const auto& [start, end] : intervals) {
        if (start < end) {
            events.push_back({start, +1});
            events.push_back({end, -1});
        }
    }
    std::sort(events.begin(), events.end());
    int active = 0;
    int peak = 0;
    for (const auto& [time, delta] : events) {
        (void)time;
        active += delta;
        peak = std::max(peak, active);
    }
    return peak;
}
```

## Complexity Intuition

| Measure (`n` intervals) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Endpoint sweep | $O(n \log n)$ | $O(n)$ | Sorting `2n` events dominates; the scan itself is $O(n)$. |

Unlike a minute-by-minute difference array, sweep line handles **huge coordinates** (like `[0, 10^15)`) cleanly with zero wasted slots!

## Common Beginner Pitfalls

- Ignoring tie-breaking order (`-1` vs. `+1`) for half-open vs. closed intervals.
- Forgetting empty/degenerate intervals (`start >= end`).
- Updating `peak` in the wrong place when batching identical timestamps manually.

## Quick Self-Check

<details><summary>1. Why does `events.sort()` handle half-open intervals `[1, 4)` and `[4, 7)` accurately with `(-1, +1)` deltas?</summary>
C++ `std::pair` values sort lexicographically, so `(4, -1)` is placed before `(4, +1)`, releasing the ending booking before activating the starting booking.
</details>

<details><summary>2. What is sweep line's main advantage over allocating an array over `[0..max_time]`?</summary>
Memory and runtime depend only on the number of intervals `n`, not on how large the coordinate values are.
</details>
