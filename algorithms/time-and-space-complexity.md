---
title: Time and Space Complexity (Big-O)
---

## Everyday Observation & Mental Model

Imagine counting how long it takes to find a friend's folder inside a stack of `n` folders. Flipping straight to folder `0` takes **one glance**, whether there are `10` folders or `1,000,000`. Checking folders one by one grows **with `n`**. Comparing every folder against every other folder grows with **`n × n`**.

Instead of measuring milliseconds (which change across laptops and compiler flags), **complexity analysis** counts how the number of basic steps (**time complexity**) and extra memory cells (**space complexity**) *scale* as input size `n` grows large.

Three asymptotic notations describe that growth curve:
- **Big-O (`O(g(n))`)**: an **upper bound** — cost grows *no faster than* a constant multiple of `g(n)` once `n` is large enough.
- **Big-Omega (`Ω(g(n))`)**: a **lower bound** — cost grows *at least as fast as* a constant multiple of `g(n)`.
- **Big-Theta (`Θ(g(n))`)**: a **tight bound** — cost is sandwiched between two constant multiples of `g(n)` (both `O` and `Ω`).

Separately, **best case**, **average case**, and **worst case** describe *which* input you test (for example, finding the target on the first check vs. the very last check). People most often quote **worst-case Big-O** as a safety guarantee.

## Before You Start

Read **Algorithms** first. You only need basic loops, multiplication, and the idea of a logarithm (`log₂(n)` asks "how many times can I halve `n` until I reach `1`?").

### Five Rules to Calculate Complexity by Hand

1. **Drop constant multipliers:** `3n` steps and `n` steps both grow linearly → `O(n)`.
2. **Drop smaller terms:** `n² + 5n + 12` is dominated by `n²` as `n` grows → `O(n²)`.
3. **Sequential steps add:** doing `O(n)` work and then `O(log n)` work gives `O(n + log n) = O(n)`. Different inputs keep separate letters: `O(a + b)`.
4. **Nested loops multiply (when independent):** an outer loop of `a` steps running an inner loop of `b` steps takes `O(a · b)`. If the inner loop depends on `i` (like `0..i`), sum the counts: `1 + 2 + ... + n = n(n + 1) / 2 = O(n²)`.
5. **Space counts *extra* memory:** count new arrays, hash tables, and active **recursion stack frames** created by your algorithm — not the input itself (call it **auxiliary space** to be crystal clear).

### Common Growth Rates Side by Side

| Notation | Name | Everyday analogy | Steps at `n = 10` | Steps at `n = 100` | Steps at `n = 1,000` |
| --- | --- | --- | --- | --- | --- |
| `O(1)` | Constant | Check locker `3` directly | `1` | `1` | `1` |
| `O(log n)` | Logarithmic | Open a dictionary in half repeatedly | `4` | `7` | `10` |
| `O(n)` | Linear | Read every ticket on a clipboard | `10` | `100` | `1,000` |
| `O(n log n)` | Linearithmic | Split-and-merge sorting | `33` | `664` | `9,966` |
| `O(n²)` | Quadratic | Compare every pair of guests | `100` | `10,000` | `1,000,000` |
| `O(2ⁿ)` | Exponential | Try every yes/no subset | `1,024` | `1.27 × 10³⁰` | astronomical |
| `O(n!)` | Factorial | Try every seating order | `3,628,800` | astronomical | astronomical |

## Worked Trace

Suppose you analyze a weather-report function operating on `n` hourly rainfall readings:
- **Step A:** Scan all `n` readings once to find the average → `n` steps (`O(n)`), storing `1` sum variable (`O(1)`).
- **Step B:** Run a nested pair check `for i in 0..n-1`, `for j in i+1..n-1` to count pairs within `1 mm` → `(n - 1) + (n - 2) + ... + 1 = n(n - 1) / 2 = (1/2)n² - (1/2)n` comparisons (`O(n²)`).
- **Step C:** Halve a counter `k = n; while (k > 1) k /= 2;` → `⌊log₂ n⌋` iterations (`O(log n)`).
- **Step D:** Allocate a copy vector `copy` of size `n` to keep sorted results → `n` extra integers (`O(n)` auxiliary space).

```mermaid
flowchart LR
    A["Step A: n steps"] --> B["Step B: n(n-1)/2 steps"]
    B --> C["Step C: log2(n) steps"]
    C --> T["Sum = n^2/2 + n/2 + log2(n) -> O(n^2)"]
```

- **Exact time:** `n + n(n - 1)/2 + ⌊log₂ n⌋ = (1/2)n² + (1/2)n + ⌊log₂ n⌋`.
- **Drop lower terms & constants:** **`O(n²)`** time.
- **Extra space:** **`O(n)`** (due to `copy`; without `copy`, it would be `O(1)`).

At `n = 10`, Step B alone does `45` checks; at `n = 1,000`, it does `499,500` checks — nearly `11,100×` more work for only a `100×` larger input!

## Counterexample: When It Breaks

Two traps fool beginners constantly:
1. **"Two nested loops always mean `O(n²)`."** False! If an inner `while` loop only moves a shared index `j` forward (never resetting `j = 0`), `j` moves at most `n` times across the *entire* outer loop — total work is **`O(n)`**, not `O(n²)`! Always count how many times the innermost body actually executes *in total*.
2. **"No arrays allocated means `O(1)` space."** False! A recursive function that calls itself `n` layers deep puts `n` frames on the call stack, using **`O(n)`** auxiliary space even with zero `std::vector` allocations.

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <cstdint>
#include <iostream>

struct StepCounts {
    std::uint64_t constant_steps = 0;
    std::uint64_t log_steps = 0;
    std::uint64_t linear_steps = 0;
    std::uint64_t quadratic_steps = 0;
};

// Counts concrete loop iterations for four classic growth rates on input size n.
StepCounts measure_growth(std::size_t n) {
    StepCounts c;

    // O(1): fixed single operation regardless of n.
    c.constant_steps = 1;

    // O(log n): repeatedly halves the remaining range.
    for (std::size_t k = n; k > 1; k /= 2) {
        ++c.log_steps;
    }

    // O(n): visits each position once.
    for (std::size_t i = 0; i < n; ++i) {
        ++c.linear_steps;
    }

    // O(n^2): visits all ordered pairs (i, j) with i < j -> n*(n-1)/2 iterations.
    for (std::size_t i = 0; i < n; ++i) {
        for (std::size_t j = i + 1; j < n; ++j) {
            ++c.quadratic_steps;
        }
    }

    return c;
}

int main() {
    for (std::size_t n : {std::size_t{0}, std::size_t{1}, std::size_t{10}, std::size_t{100}}) {
        StepCounts c = measure_growth(n);
        std::cout << "n=" << n
                  << " | O(1)=" << c.constant_steps
                  << " | O(log n)=" << c.log_steps
                  << " | O(n)=" << c.linear_steps
                  << " | O(n^2)=" << c.quadratic_steps << '\n';
    }
    return 0;
}
```

## Complexity Intuition

| Operation in `measure_growth(n)` | Time | Extra Space | Why |
| --- | --- | --- | --- |
| `constant_steps` block | `O(1)` | `O(1)` | Runs exactly once. |
| `log_steps` loop | `O(log n)` | `O(1)` | Halves `k` each step (`⌊log₂ n⌋` steps for `n ≥ 1`). |
| `linear_steps` loop | `O(n)` | `O(1)` | Runs `n` times. |
| `quadratic_steps` loops | `O(n²)` | `O(1)` | Runs `n(n - 1) / 2` times; dominates the whole function. |

## Common Beginner Pitfalls

- Confusing **different inputs** `a` and `b` as `O(n)` or `O(n²)` instead of `O(a + b)` or `O(a · b)`.
- Forgetting hidden work inside library calls (for example, passing a `std::vector` by value instead of `const&` adds an `O(n)` copy on every call).
- Treating Big-O as an exact speed benchmark — `O(n)` with a huge constant factor can still be slower than `O(n log n)` on small inputs.
- Mixing up **worst case** with **Big-O** (Big-O is a mathematical upper bound; you can give a Big-O bound for best case, average case, *or* worst case).

## Quick Self-Check

<details><summary>1. What is the simplified Big-O of an algorithm taking `4n² + 30n + 200` steps?</summary>

`O(n²)`. As `n` grows large, `n²` dominates `30n` and `200`, and constant multiplier `4` is dropped.

</details>

<details><summary>2. A function loops `n` times and passes a `std::vector` of `n` integers **by value** into a helper call on each iteration. What is its real time complexity?</summary>

`O(n²)`, because each of the `n` iterations silently copies all `n` elements. Passing by `const std::vector<int>&` restores `O(n)`.

</details>
