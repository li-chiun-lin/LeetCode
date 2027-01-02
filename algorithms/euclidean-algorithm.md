---
title: Euclidean Algorithm
---

## Everyday Observation & Mental Model

Imagine tiling a `21 × 15` rectangle using the **largest possible identical square tiles**. First you fit one `15 × 15` square, leaving a `15 × 6` strip. Next you fit two `6 × 6` squares, leaving a `6 × 3` strip. Finally, two `3 × 3` squares fill it perfectly — so `3` is the greatest common divisor!

The **Euclidean Algorithm** computes $\gcd(a, b)$ using one timeless identity:
$$\gcd(a, b) = \gcd(b, a \bmod b), \qquad \gcd(a, 0) = |a|.$$

## Before You Start

Read **Greatest Common Divisor** first. Its extension (**Extended Euclidean Algorithm**) traces these exact same remainders backward to solve linear equations and modular inverses!

## Worked Trace

Compute `gcd(252, 105)`:

| Step | `a` | `b` | `a % b` |
| --- | --- | --- | --- |
| 1 | `252` | `105` | `42` |
| 2 | `105` | `42` | `21` |
| 3 | `42` | `21` | `0` |
| Done | **`21`** | `0` | — |

```mermaid
flowchart LR
    S1["(252, 105)"] --> S2["(105, 42)"] --> S3["(42, 21)"] --> S4["(21, 0) -> 21"]
```

## Counterexample: When It Breaks

Using **repeated subtraction** (`a = a - b`) instead of modulo (`a % b`) produces the same answer, yet slows to **$O(\max(a, b))$** on skewed pairs like `(10^9, 1)` — taking a billion steps instead of **one** modulo step!

## Standalone Reference Implementation

### C++

```cpp
// Iterative Euclidean algorithm for non-negative gcd(|a|, |b|).
unsigned long long euclidean_gcd(long long a, long long b) {
    unsigned long long x = a < 0 ? 0ULL - static_cast<unsigned long long>(a) : static_cast<unsigned long long>(a);
    unsigned long long y = b < 0 ? 0ULL - static_cast<unsigned long long>(b) : static_cast<unsigned long long>(b);
    while (y != 0) {
        unsigned long long rem = x % y;
        x = y;
        y = rem;
    }
    return x;
}
```

## Complexity Intuition

| Measure | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Iterative modulo form | $O(\log(\min(|a|, |b|)))$ | $O(1)$ | Every two iterations reduce the smaller operand by more than half (worst case: consecutive Fibonacci numbers!). |

## Common Beginner Pitfalls

- Checking `a < b` unnecessarily (if `a < b`, the very first step computes `a % b == a`, swapping them automatically!).
- Using repeated subtraction on huge unbalanced inputs.
- Forgetting `abs` on negative integers.

## Quick Self-Check

<details><summary>1. What happens on the very first iteration of `euclidean_gcd(15, 21)` when `x < y`?</summary>
`15 % 21 == 15`, so `(x, y)` becomes `(21, 15)` automatically — no manual swap needed.
</details>

<details><summary>2. Which input pairs trigger the maximum number of iterations for a fixed magnitude?</summary>
Consecutive **Fibonacci numbers** (e.g., `(89, 55)`), because every remainder step makes the smallest possible shrinkage.
</details>
