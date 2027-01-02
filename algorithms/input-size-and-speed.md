---
title: Estimating Speed from Input Size
---

## Everyday Observation & Mental Model

Before baking for a party, you check whether you are feeding `10` guests or `10,000` guests — that single number tells you immediately whether a single oven works or you need a commercial kitchen.

In programming, the input size **`n`** gives the same instant sanity check. A modern CPU performs roughly **`10⁷` to `10⁸` simple C++ loop operations per second** (a rough rule of thumb — memory access, division, and I/O can be 5×–20× slower). Comparing your algorithm's growth rate at `n` against that budget spots hopeless designs before you write a single line of code!

## Before You Start

Read **Time and Space Complexity (Big-O)** first. Treat the table below as an *engineering estimate*, never a hard law — constant factors and hardware cache behavior still shift the exact cutoff.

### Rule-of-Thumb Input Size vs. Practical Growth Rates (C++, ~1 second budget)

| Input size `n` | Usually comfortable | Often too slow |
| --- | --- | --- |
| `n ≤ 11` | `O(n!)`, `O(2ⁿ)` | — |
| `n ≤ 20` | `O(2ⁿ · n)` | `O(n!)` |
| `n ≤ 500` | `O(n³)` | `O(2ⁿ)` |
| `n ≤ 5,000` | `O(n²)` | `O(n³)` |
| `n ≤ 200,000` | `O(n log n)`, `O(n)` | `O(n²)` |
| `n ≤ 10⁷` | `O(n)` (tight loop, low memory) | `O(n log n)` with heavy allocations |
| `n ≤ 10¹⁸` | `O(log n)`, `O(√n)` (if small), `O(1)` | `O(n)` |

## Worked Trace

Suppose a weather archive stores `n = 100,000` timestamps and you want to check for duplicate readings:
- **Nested pair scan (`O(n²)`):** `n(n - 1) / 2 ≈ 5 × 10⁹` comparisons → **~50–100× over** a `10⁸` budget!
- **Sort then neighbor scan (`O(n log n)`):** `100,000 × 17 ≈ 1.7 × 10⁶` comparisons → comfortably finishes in a fraction of a second!

```mermaid
flowchart LR
    N["n = 100,000"] --> Q["O(n^2): ~5,000,000,000 ops (too slow)"]
    N --> L["O(n log n): ~1,700,000 ops (comfortable)"]
```

## Counterexample: When It Breaks

Big-O budgets ignore **hidden constant factors** and **memory latency**. Two classic surprises:
1. An `O(n)` algorithm using a heavy hash map with millions of heap allocations can run *slower* than an `O(n log n)` in-place sort on a contiguous `std::vector` because sequential memory streams cleanly through CPU cache.
2. At tiny sizes (`n ≤ 32`), a simple `O(n²)` insertion sort often beats `O(n log n)` merge sort because it avoids recursion and heap copies.

## Standalone Reference Implementation

### C++

```cpp
#include <cstdint>
#include <iostream>

// Returns a rough step estimate for n and compares against a 10^8-op budget.
void check_budget(std::uint64_t n) {
    constexpr std::uint64_t BUDGET = 100'000'000ULL;

    std::uint64_t log_n = 0;
    for (std::uint64_t t = n; t > 1; t /= 2) {
        ++log_n;
    }
    if (log_n == 0) log_n = 1;

    std::uint64_t n_log_n = (n > BUDGET / log_n) ? (BUDGET + 1) : (n * log_n);
    bool quad_safe = (n <= 14'142ULL); // n^2 / 2 <= 10^8 approx.

    std::cout << "n=" << n
              << " | O(n log n) fits 1e8? " << (n_log_n <= BUDGET ? "yes" : "no")
              << " | O(n^2/2) fits 1e8? " << (quad_safe ? "yes" : "no") << '\n';
}

int main() {
    for (std::uint64_t n : {std::uint64_t{100}, std::uint64_t{5'000}, std::uint64_t{100'000}, std::uint64_t{10'000'000}}) {
        check_budget(n);
    }
    return 0;
}
```

## Complexity Intuition

| Function | Time | Extra Space | Why |
| --- | --- | --- | --- |
| `check_budget(n)` | `O(log n)` | `O(1)` | Computes `⌊log₂ n⌋` by halving `n`; avoids multiplication overflow with `n > BUDGET / log_n`. |

## Common Beginner Pitfalls

- Checking only **time** while forgetting **memory** (`10⁸` `long long` values already consume **`~800 MB`**!).
- Treating `n ≤ 10⁵` as "just try `O(n²)` first" — `10¹⁰` iterations stalls noticeably.
- Forgetting **multi-test totals**: `1,000` independent batches of `n = 1,000` still run `10⁶` total items; check the *sum* of `n`, not just one batch.

## Quick Self-Check

<details><summary>1. Why does the code check `n > BUDGET / log_n` before multiplying `n * log_n`?</summary>

To prevent 64-bit unsigned integer overflow when `n` is huge (for example, `n = 10¹⁸`).

</details>

<details><summary>2. Roughly how much RAM does an array of `1,000,000` 64-bit integers (`long long`) use?</summary>

`1,000,000 × 8 bytes = 8,000,000 bytes` ≈ **`8 MB`**.

</details>
