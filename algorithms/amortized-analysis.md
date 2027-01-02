---
title: Amortized Analysis
---

## Everyday Observation & Mental Model

Imagine paying for coffee with a punch card: every 9 cups cost 1 minute, and every 10th cup triggers a quick 10-minute bean-refill. If someone asks "what's the *worst* single cup?" the answer is `11` minutes. If they ask "what's the **average cost per cup over 100 cups**?" it is only `2` minutes!

**Amortized analysis** proves a tight guarantee on the **average cost per operation over any worst-case sequence** of `m` operations — even when a few individual steps spike sharply. Unlike "average-case analysis," it makes **no assumption about random input**; the bound holds for *every* possible sequence!

## Before You Start

Read **Time and Space Complexity (Big-O)** and **Array** first. Three classic proof styles give the same answer:
1. **Aggregate method:** sum total cost of `m` operations, then divide by `m`.
2. **Accounting (coin) method:** prepay a tiny extra credit on every cheap step to cover the occasional expensive step.
3. **Potential method:** measure stored "energy" in the data structure (`Φ`); cheap steps raise `Φ`, expensive steps spend it.

## Worked Trace

Append `9` parcel IDs into a dynamic array that starts at capacity `1` and **doubles** whenever full:

| Push `#` | Capacity before → after | Elements copied | Write new item | Step cost |
| --- | --- | --- | --- | --- |
| 1 | `1 → 1` | `0` | `1` | `1` |
| 2 | `1 → 2` | `1` | `1` | `2` |
| 3 | `2 → 4` | `2` | `1` | `3` |
| 4 | `4 → 4` | `0` | `1` | `1` |
| 5 | `4 → 8` | `4` | `1` | `5` |
| 6–8 | `8 → 8` | `0` each | `1` each | `1` each (`3`) |
| 9 | `8 → 16` | `8` | `1` | `9` |

```mermaid
flowchart LR
    P1["Cap 1 (copy 0)"] --> P2["Cap 2 (copy 1)"] --> P4["Cap 4 (copy 2)"] --> P8["Cap 8 (copy 4)"] --> P16["Cap 16 (copy 8)"]
```

- **Total copies across all 9 pushes:** `1 + 2 + 4 + 8 = 15`.
- **Total work:** `9` writes + `15` copies = **`24`** operations.
- **Amortized cost per push:** `24 / 9 ≈ 2.67` → always **at most `3`**, i.e., **`O(1)` amortized** (because the geometric copy sum `1 + 2 + 4 + ... < 2n`)!

## Counterexample: When It Breaks

Grow the buffer by **`+1` slot** (or any fixed constant like `+10`) instead of multiplying by a constant factor:
- Pushing `n` items copies `1 + 2 + 3 + ... + (n - 1) = n(n - 1) / 2` items!
- Amortized cost per push jumps from `O(1)` to **`Θ(n)`**!

Also, **persistent / rollback** workloads break simple amortized bounds if you repeatedly replay the single expensive step right at the boundary without doing the cheap steps in between.

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <cstdint>
#include <iostream>
#include <vector>

struct PushStats {
    std::size_t size = 0;
    std::size_t capacity = 0;
    std::uint64_t total_writes = 0;
    std::uint64_t total_copies = 0;
    std::uint64_t max_single_cost = 0;
};

// Simulates n appends to a doubling dynamic array and records exact work.
PushStats simulate_doubling_pushes(std::size_t n) {
    PushStats stats;
    std::vector<int> buf;
    for (std::size_t i = 0; i < n; ++i) {
        std::uint64_t step_cost = 1; // writing the new element
        if (stats.size == stats.capacity) {
            std::size_t new_cap = (stats.capacity == 0) ? 1 : stats.capacity * 2;
            std::vector<int> next(new_cap);
            for (std::size_t j = 0; j < stats.size; ++j) {
                next[j] = buf[j];
            }
            stats.total_copies += stats.size;
            step_cost += stats.size;
            buf.swap(next);
            stats.capacity = new_cap;
        }
        buf[stats.size++] = static_cast<int>(i);
        ++stats.total_writes;
        if (step_cost > stats.max_single_cost) {
            stats.max_single_cost = step_cost;
        }
    }
    return stats;
}

int main() {
    PushStats s = simulate_doubling_pushes(9);
    std::cout << "n=" << s.size
              << ", final_cap=" << s.capacity
              << ", writes=" << s.total_writes
              << ", copies=" << s.total_copies
              << ", total=" << (s.total_writes + s.total_copies)
              << ", max_step=" << s.max_single_cost << '\n';
    return 0;
}
```

## Complexity Intuition

| Operation | Single-step worst case | Amortized cost | Extra space |
| --- | --- | --- | --- |
| `simulate_doubling_pushes(n)` | `O(n)` on a resize | `O(1)` per push (`O(n)` total) | `O(n)` (`capacity < 2n` for `n ≥ 1`) |

## Common Beginner Pitfalls

- Confusing **amortized** (worst-case over any sequence) with **average-case** (depends on random input probabilities).
- Thinking `O(1)` amortized guarantees *every* individual call is fast — real-time systems still feel the occasional `O(n)` resize spike!
- Forgetting that **both** doubling (`2×`) and shrinking at half-full can thrash if you shrink right at `size == capacity / 2` (shrink at `capacity / 4` instead!).

## Quick Self-Check

<details><summary>1. In the accounting method, why does charging 3 coins per push pay for every doubling resize?</summary>

Each new item spends 1 coin to write itself and banks 2 coins. When the array doubles from `k` to `2k`, the `k / 2` newest items carry `k` banked coins — enough to copy all `k` elements into the new buffer!

</details>

<details><summary>2. Why can shrinking at `size == capacity / 2` cause `O(n)` thrashing?</summary>

Alternating one push and one pop right at the half-full boundary would double and halve the entire array on every single operation. Waiting until `size <= capacity / 4` leaves a buffer gap that restores `O(1)` amortized cost.

</details>
