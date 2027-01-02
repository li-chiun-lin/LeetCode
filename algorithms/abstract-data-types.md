---
title: Abstract Data Types vs. Data Structures
---

## Everyday Observation & Mental Model

Imagine ordering coffee from a **drive-thru window** (*"give me the next order in line"*). As a customer, you only care about the **promise** (first come, first served). Inside the café, the staff could store tickets on a **sliding tray rail**, a **rotating carousel**, or a **chain of paper clips**.

That split is the difference between:
- **Abstract Data Type (ADT):** the *contract* — what operations exist and what behavior they guarantee (for example, *Queue*, *Stack*, *Priority Queue*, *Dictionary / Map*).
- **Data Structure:** the *concrete storage recipe* in memory that implements that contract (for example, contiguous array, circular ring buffer, doubly-linked list, hash table, balanced binary search tree).

One ADT can have **many** data structures behind it — and choosing the right one determines whether your program runs in `O(1)` or `O(n)`!

## Before You Start

Read **Algorithms** first. See **Array**, **Linked List**, **Stack**, **Queue**, and **Hash Table** for concrete examples of the table below.

| ADT (the *what*) | Core operations | Common data structures (the *how*) |
| --- | --- | --- |
| Queue (FIFO) | `push_back`, `pop_front` | Ring buffer (`std::deque`), linked list |
| Stack (LIFO) | `push`, `pop`, `top` | Dynamic array (`std::vector`), linked list |
| Priority Queue | `push`, `pop_min` / `pop_max` | Binary heap, sorted list |
| Dictionary / Map | `get(k)`, `set(k, v)` | Hash table (avg `O(1)`), balanced BST (`O(log n)` ordered) |

## Worked Trace

Process `3` café tickets (`101`, `102`, `103`) through the exact same **Queue ADT** contract:
- Enqueue `101`, enqueue `102`, dequeue → returns `101`.
- Enqueue `103`, dequeue → returns `102`.
- Dequeue → returns `103`.

Both backing implementations produce the **identical observable sequence** (`101, 102, 103`), yet their internal work differs completely:
- **Naive `std::vector` + `erase(begin())`:** shifts remaining tickets left on every dequeue (`O(n)` per dequeue).
- **Circular ring buffer:** simply advances a `head` index (`(head + 1) % cap`) — **`O(1)`** per dequeue with zero shifting!

```mermaid
flowchart LR
    ADT["Queue ADT: push_back, pop_front"] --> V["Vector + erase(begin): O(n) dequeue"]
    ADT --> R["Ring Buffer: O(1) dequeue"]
```

## Counterexample: When It Breaks

Choosing a data structure *purely* by ADT name breaks when the hidden workload needs a property that backing structure lacks:
- Using a **hash table** for a "Dictionary" when you also need keys printed in **sorted order** or range queries (`[lo, hi]`) fails because hash buckets scramble order — switch to a balanced BST (`std::map` / **Ordered Set**).
- Using a **sorted array** for a "Priority Queue" with frequent inserts costs `O(n)` shifts per insert instead of `O(log n)` in a binary heap.

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <iostream>
#include <optional>
#include <vector>

// One Queue ADT contract backed by a fast circular ring buffer (O(1) push/pop).
class RingTicketQueue {
    std::vector<int> buf_;
    std::size_t head_ = 0;
    std::size_t count_ = 0;

    void grow() {
        std::size_t new_cap = buf_.empty() ? 4 : buf_.size() * 2;
        std::vector<int> next(new_cap);
        for (std::size_t i = 0; i < count_; ++i) {
            next[i] = buf_[(head_ + i) % buf_.size()];
        }
        buf_.swap(next);
        head_ = 0;
    }

public:
    void push(int ticket) {
        if (count_ == buf_.size()) {
            grow();
        }
        std::size_t tail = (head_ + count_) % buf_.size();
        buf_[tail] = ticket;
        ++count_;
    }

    std::optional<int> pop() {
        if (count_ == 0) {
            return std::nullopt;
        }
        int val = buf_[head_];
        head_ = (head_ + 1) % buf_.size();
        --count_;
        return val;
    }

    bool empty() const { return count_ == 0; }
};

int main() {
    RingTicketQueue q;
    q.push(101);
    q.push(102);
    if (auto t = q.pop()) std::cout << *t << ' ';
    q.push(103);
    while (auto t = q.pop()) std::cout << *t << ' ';
    std::cout << '\n';
    return 0;
}
```

## Complexity Intuition

| Operation (`RingTicketQueue`) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| `push(ticket)` | `O(1)` amortized | `O(n)` total capacity | Doubles buffer when full (see **Amortized Analysis**). |
| `pop()` | `O(1)` worst case | `O(1)` | Advances `head_` modulo buffer size without shifting elements. |

## Common Beginner Pitfalls

- Saying "a queue *is* a linked list" — no, a queue is the **FIFO behavior**; a ring buffer is usually faster and more cache-friendly!
- Picking an unordered map when you need sorted iteration, predecessor, or successor queries.
- Forgetting to linearize wrapped entries starting at `head_` when resizing a ring buffer (`buf_[(head_ + i) % buf_.size()]`).

## Quick Self-Check

<details><summary>1. What happens when `head_` wraps around in `RingTicketQueue` and `grow()` copies elements linearly from index `0`?</summary>

Resetting `head_ = 0` after copying `buf_[(head_ + i) % buf_.size()]` into `next[i]` restores contiguous FIFO order so future pushes and pops stay correct.

</details>

<details><summary>2. Is "Dictionary (key → value lookup)" an ADT or a specific data structure?</summary>

An **ADT**. Both a **Hash Table** (`std::unordered_map`) and a balanced binary search tree (`std::map`) implement the Dictionary ADT with different speed and ordering trade-offs.

</details>
