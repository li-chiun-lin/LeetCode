---
title: Concurrency
---

## Everyday Observation & Mental Model

Imagine two chefs reaching into the same spice jar at the exact same moment — or two bank tellers updating the **same** account balance simultaneously (`read 100 -> add 10 -> write 110`, while the other reads `100 -> add 20 -> write 120`, losing the `$10` deposit!). That bug is called a **race condition**.

**Concurrency** coordinates multiple threads or tasks safely using synchronization primitives:
- **Mutex (lock):** only one thread enters a critical section at a time.
- **Condition variable:** lets a thread sleep until a state predicate becomes true (avoiding busy spinning!).
- **Strict lock ordering:** prevents **deadlocks** (Thread A holds Lock 1 waiting for Lock 2 while Thread B holds Lock 2 waiting for Lock 1).

## Before You Start

Read **Queue** and **Design** first (bounded producer-consumer queues are the classic introductory concurrency building block).

## Worked Trace

Trace a **Thread-Safe Counter** incremented by 2 threads running `1,000` times each:
- **Without lock:** both threads can interleave `read -> +1 -> write`, leaving final value anywhere from `1,000` to `2,000` (lost updates!).
- **With mutex:** each thread acquires `lock`, increments atomically, and releases `lock` → final value is **always `2,000`**.

```mermaid
flowchart LR
    T1["Thread 1"] --> L["Mutex Lock"]
    T2["Thread 2"] --> L
    L --> C["Critical Section: count += 1"]
```

## Counterexample: When It Breaks

Waiting on a condition variable with **`if`** instead of **`while`** fails under **spurious wakeups** (or another thread consuming the item first!): always loop `while (!predicate()) cv.wait(lock);`! Likewise, acquiring `lock(A); lock(B)` in Thread 1 and `lock(B); lock(A)` in Thread 2 risks a permanent **deadlock**.

## Standalone Reference Implementation

### C++

```cpp
#include <mutex>

class SafeCounter {
    mutable std::mutex mu_;
    long long value_ = 0;

public:
    void add(long long delta) {
        std::lock_guard<std::mutex> guard(mu_);
        value_ += delta;
    }

    long long get() const {
        std::lock_guard<std::mutex> guard(mu_);
        return value_;
    }
};
```

## Complexity Intuition

| Operation | Time | Extra Space | Why |
| --- | --- | --- | --- |
| `add` / `get` (uncontended) | $O(1)$ | $O(1)$ | Lock acquire/release plus one integer operation. |
| Under contention | Serialized per thread | $O(1)$ | Waiting threads block until the holder releases the mutex. |

## Common Beginner Pitfalls

- Checking a shared variable **outside** the lock and then acting on it inside (check-then-act race).
- Using `if` instead of `while` when waiting on a condition variable.
- Holding a mutex while running slow I/O or calling unknown user callbacks (deadlock / throughput collapse).

## Quick Self-Check

<details><summary>1. What causes a deadlock between two mutexes `A` and `B`?</summary>
Thread 1 acquires `A` then waits for `B` while Thread 2 acquires `B` then waits for `A`. Always acquiring locks in one consistent global order prevents it!
</details>

<details><summary>2. Why should condition-variable waits always use `while`, never `if`?</summary>
Because operating systems permit spurious wakeups and another thread may invalidate the condition before the woken thread re-acquires the lock.
</details>
