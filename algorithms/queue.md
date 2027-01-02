---
title: Queue
---

## Everyday Observation & Mental Model

Picture passengers lining up to board a city bus. New arrivals join at the **back** of the line, and the passenger who waited longest steps onto the bus from the **front**.

A **queue** models this **First-In, First-Out (FIFO)** rule with `enqueue` (join the back), `dequeue` (leave the front), and `front` (peek at who is next).

## Before You Start

No prior data structure is required. Knowing why removing from index `0` of a plain **Array** is slow explains why real queues use a **circular buffer** (ring buffer), `std::deque`, `collections.deque`, or a **Linked List** with head and tail pointers.

## Worked Trace

Process print jobs sent to a shared office printer:

| Event | Front ← Queue → Back | Printed output |
| --- | --- | --- |
| Enqueue `"invoice"` | `["invoice"]` | — |
| Enqueue `"poster"` | `["invoice", "poster"]` | — |
| Enqueue `"notes"` | `["invoice", "poster", "notes"]` | — |
| Dequeue (print) | `["poster", "notes"]` | `"invoice"` |
| Enqueue `"map"` | `["poster", "notes", "map"]` | — |
| Dequeue (print) | `["notes", "map"]` | `"poster"` |

```mermaid
flowchart LR
    OUT["Dequeue (Front)"] <-- Q["'poster' | 'notes' | 'map'"] <-- IN["Enqueue (Back)"]
```

## Counterexample: When It Breaks

Calling `std::vector::erase(begin())` to implement a queue looks innocent on 10 items, yet shifts every remaining item left on each dequeue. On a queue of 100,000 items, draining it turns $O(n)$ work into $O(n^2)$ work! Use `std::queue` / `std::deque` or a ring buffer (as below) instead.

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <optional>
#include <vector>

template <typename T>
class RingQueue {
    std::vector<T> buf_;
    std::size_t head_ = 0;
    std::size_t count_ = 0;

    void grow() {
        std::vector<T> next(buf_.size() * 2);
        for (std::size_t i = 0; i < count_; ++i) {
            next[i] = buf_[(head_ + i) % buf_.size()];
        }
        buf_.swap(next);
        head_ = 0;
    }

public:
    explicit RingQueue(std::size_t capacity = 8) : buf_(capacity < 1 ? 1 : capacity) {}

    void enqueue(const T& value) {
        if (count_ == buf_.size()) {
            grow();
        }
        buf_[(head_ + count_) % buf_.size()] = value;
        ++count_;
    }

    std::optional<T> dequeue() {
        if (count_ == 0) {
            return std::nullopt;
        }
        T item = buf_[head_];
        head_ = (head_ + 1) % buf_.size();
        --count_;
        return item;
    }

    bool empty() const {
        return count_ == 0;
    }
};
```

## Complexity Intuition

| Operation | Ring Buffer / `deque` | Plain Array `pop(0)` | Why |
| --- | --- | --- | --- |
| `enqueue` | $O(1)$ amortized | $O(1)$ amortized | Wraps tail index around the buffer (resizes occasionally). |
| `dequeue` | $O(1)$ | $O(n)$ | Advances `head_` mod capacity instead of shifting items left. |
| `front` / `empty` | $O(1)$ | $O(1)$ | Direct read at `head_`. |

Space complexity is $O(n)$ for $n$ queued items.

## Common Beginner Pitfalls

- Using `vector::erase(begin())` inside a queue loop.
- Confusing a FIFO **Queue** with a **Heap (Priority Queue)** (which pops by priority, not arrival time).
- Forgetting to handle empty-queue checks before dequeuing.

## Quick Self-Check

<details><summary>1. How does a circular buffer avoid shifting when an item leaves the front?</summary>
It keeps a moving `head_` index and wraps positions modulo the buffer's capacity, so dequeuing simply advances `head_` by 1 in $O(1)$ time.
</details>

<details><summary>2. Which structure explores shortest unweighted paths ring by ring — a stack or a queue?</summary>
A **queue**, because every distance-`d` state finishes before any distance-`(d + 1)` state leaves the front (**Breadth-First Search**).
</details>
