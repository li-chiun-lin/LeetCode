---
title: Greedy
---

## Everyday Observation & Mental Model

A café has one meeting room. To fit the most bookings, always take the available booking that ends earliest. A greedy algorithm commits to a local choice and never revisits it. The hard part is showing that choice preserves a best possible answer.

## Before You Start

Review **Sorting**. Each pair gives a start and an end. A booking ending at noon leaves the room free at noon. All bookings count equally.

## Worked Trace

Sort by end time. Read the list once, remembering when the room becomes free.

| Booking | Decision | Free at |
| --- | --- | --- |
| (1, 3) | Take | 3 |
| (2, 4) | Skip because 2 < 3 | 3 |
| (3, 5) | Take | 5 |
| (1, 6) | Skip because 1 < 5 | 5 |

Why is this safe? In any maximum schedule, replace its first booking with the earliest finisher. Every later booking still fits. This swap is an **exchange argument**. Repeat it for the remaining free time.

```mermaid
flowchart LR
A[Free room] --> B[Take 1 to 3] --> C[Take 3 to 5]
```

## Counterexample: When It Breaks

If the long booking pays 90 dollars and each shorter one pays 20 dollars, the chosen pair earns 40 dollars. Maximizing revenue changes the objective and the swap can lose money.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <utility>
#include <vector>

std::size_t most(std::vector<std::pair<int, int>> jobs) {
    for (auto [start, end] : jobs)
        if (start >= end) throw std::invalid_argument("invalid interval");
    std::sort(jobs.begin(), jobs.end(), [](auto a, auto b) {
        return a.second < b.second;
    });
    std::size_t count = 0;
    int free_at = 0;
    for (auto [start, end] : jobs) {
        if (count == 0 || start >= free_at) {
            ++count;
            free_at = end;
        }
    }
    return count;
}

int main() {
    std::cout << most({{1,6}, {2,4}, {1,3}, {3,5}});
}
```

## Complexity Intuition

| Language | Time | Extra space |
| --- | --- | --- |
| C++ | O(n log n) | O(n) |

Sorting n bookings dominates the scan. The function takes a working vector by value. Empty input gives zero.

## Common Beginner Pitfalls

- Sorting by start can select a long booking that blocks several others.
- Only update the free time after accepting a booking.

## Quick Self-Check

<details><summary>Can bookings touch?</summary>

Yes. The previous end may equal the next start.

</details>

<details><summary>What if two candidates finish together?</summary>

Either compatible candidate leaves exactly the same time for later bookings.

</details>
