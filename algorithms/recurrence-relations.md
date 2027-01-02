---
title: Recurrence Relations & Master Theorem
---

## Everyday Observation & Mental Model

Imagine estimating how long it takes a team of managers to inspect a warehouse of `n` boxes. Each manager opens a few boxes themselves (`f(n)` work) and delegates smaller halves of the remaining boxes to `a` assistants, each handling size `n / b`. Total time equals:

$$T(n) = a \cdot T(n / b) + f(n).$$

That self-referencing cost equation is a **recurrence relation**. Because recursive functions call themselves on smaller inputs, writing down their recurrence is the cleanest way to calculate their exact Big-O growth.

## Before You Start

Read **Time and Space Complexity (Big-O)** and **Recursion** first. Remember the **Master Theorem** compares two forces:
- **Leaf work** (how fast subproblems multiply): $n^{\log_b a}$.
- **Root work** (non-recursive work done at the top call): $f(n)$.

Whichever force grows faster wins; when they tie, multiply by $\log n$ (one factor per recursion level)!

### The Three Cases (for $a \ge 1, b > 1$)

| Case | Condition | Result $T(n)$ | Intuition |
| --- | --- | --- | --- |
| Case 1 (Leaves win) | $f(n) = O(n^{\log_b a - \varepsilon})$ for some $\varepsilon > 0$ | $\Theta(n^{\log_b a})$ | Bottom level dominates total work |
| Case 2 (Tie) | $f(n) = \Theta(n^{\log_b a})$ | $\Theta(n^{\log_b a} \log n)$ | Every level does the same work |
| Case 3 (Root wins) | $f(n) = \Omega(n^{\log_b a + \varepsilon})$ (regularity holds) | $\Theta(f(n))$ | Top level dominates total work |

For **subtraction recurrences** (not division), unroll a recursion tree instead:
- $T(n) = T(n - 1) + O(1) \implies \Theta(n)$.
- $T(n) = T(n - 1) + O(n) \implies \Theta(n^2)$.
- $T(n) = 2T(n - 1) + O(1) \implies \Theta(2^n)$.

## Worked Trace

Analyze **Merge Sort** on `n = 8` parcels: `T(n) = 2T(n / 2) + n`, with base case `T(1) = 1`:
- Parameters: `a = 2`, `b = 2`, `f(n) = n`.
- Compute leaf exponent: $\log_2 2 = 1 \implies n^{\log_2 2} = n^1 = n$.
- Compare `f(n) = n` with `n^1 = n`: **exact tie (Case 2)**!
- Check by unrolling the tree for `n = 8`:
  - Level `0`: `1` call of size `8` → work `8`.
  - Level `1`: `2` calls of size `4` → work `2 × 4 = 8`.
  - Level `2`: `4` calls of size `2` → work `4 × 2 = 8`.
  - Level `3` (base): `8` calls of size `1` → work `8 × 1 = 8`.
- Total: `4` levels × `8` = `32 = 8 · (log₂ 8 + 1)` → **`Θ(n log n)`**!

```mermaid
flowchart TD
    R["n=8 (work 8)"] --> L1["n=4 (work 4)"]
    R --> R1["n=4 (work 4)"]
    L1 --> A["2"]
    L1 --> B["2"]
    R1 --> C["2"]
    R1 --> D["2"]
```

## Counterexample: When It Breaks

The Master Theorem cannot be applied blindly to **unequal splits** like `T(n) = T(n / 3) + T(2n / 3) + n` (different subproblem sizes — draw an asymmetric tree instead; here every level still sums to `n` and max depth is $\log_{3/2} n$, giving `O(n log n)`), nor to **subtraction recurrences** like `T(n) = T(n - 1) + n`, nor when `a < 1` or `b <= 1`. When in doubt, sketch the first 3 levels of the recursion tree and sum each level!

## Standalone Reference Implementation

### C++

```cpp
#include <cstdint>
#include <iostream>
#include <stdexcept>

// Evaluates T(n) = a * T(n / b) + n via exact integer recursion-tree summation.
std::uint64_t eval_divide_recurrence(std::uint64_t n, std::uint64_t a, std::uint64_t b) {
    if (b < 2 || a == 0) {
        throw std::invalid_argument("Require a >= 1 and b >= 2");
    }
    if (n <= 1) {
        return 1;
    }
    std::uint64_t total = 0;
    std::uint64_t subproblems = 1;
    std::uint64_t size = n;
    while (size > 1) {
        total += subproblems * size;
        subproblems *= a;
        size /= b;
    }
    return total + subproblems; // base-case leaf calls (each costs 1)
}

int main() {
    for (std::uint64_t n : {std::uint64_t{8}, std::uint64_t{16}, std::uint64_t{64}}) {
        std::cout << "n=" << n
                  << " | Linear root (a=1,b=2): "
                  << eval_divide_recurrence(n, 1, 2)
                  << " | Merge sort (a=2,b=2): "
                  << eval_divide_recurrence(n, 2, 2)
                  << " | Leaf-heavy (a=4,b=2): "
                  << eval_divide_recurrence(n, 4, 2) << '\n';
    }
    return 0;
}
```

## Complexity Intuition

| Function | Time | Extra Space | Why |
| --- | --- | --- | --- |
| `eval_divide_recurrence(n, a, b)` | `O(log_b n)` | `O(1)` | Divides `size` by `b` once per iteration (watch overflow on large `a` and `n`). |

Note the three textbook outputs printed by `main()`:
- `a = 1, b = 2, f(n) = n`: Case 3 (root wins) → `Θ(n)` (`8 + 4 + 2 + 1 = 15`).
- `a = 2, b = 2, f(n) = n`: Case 2 (tie) → `Θ(n log n)` (`8 + 8 + 8 + 8 = 32`).
- `a = 4, b = 2, f(n) = n`: Case 1 (leaves win) → `Θ(n²)` (`8 + 16 + 32 + 64 = 120`).

## Common Beginner Pitfalls

- Comparing `f(n)` against `log_b(a)` instead of `n^(log_b a)`.
- Calling `T(n) = 2T(n / 2) + 1` quadratic — `n^(log_2 2) = n^1`, so Case 1 gives `Θ(n)`!
- Treating subtraction `T(n) = T(n - 2) + 1` as logarithmic (`n - 2` shrinks linearly, taking `n / 2` steps → `Θ(n)`).

## Quick Self-Check

<details><summary>1. Apply the Master Theorem to `T(n) = 2T(n / 2) + 1`.</summary>

`a = 2, b = 2`, so `n^(log_2 2) = n`. Since `f(n) = 1` grows polynomially slower than `n`, Case 1 applies: `Θ(n)`.

</details>

<details><summary>2. What is the complexity of `T(n) = 2T(n - 1) + 1`?</summary>

`Θ(2ⁿ)`. The Master Theorem does not apply (it subtracts `1`, not divides). Each level doubles the number of calls over `n` levels.

</details>
