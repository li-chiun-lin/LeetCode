---
title: Greatest Common Divisor
---

## Everyday Observation & Mental Model

Imagine cutting two wooden planks of length `18 cm` and `12 cm` into equal-length pieces with **zero leftover scraps**. You could cut `1 cm`, `2 cm`, `3 cm`, or `6 cm` pieces — the largest piece length that divides **both** evenly is `6 cm`!

That largest shared divisor is the **Greatest Common Divisor (GCD)**, written $\gcd(a, b)$. It simplifies fractions (`12/18 = 2/3`), synchronizes repeating cycles, and anchors the **Euclidean Algorithm**.

## Before You Start

Read **Number Theory** first. Pair this guide directly with **Euclidean Algorithm** and **Least Common Multiple**.

## Worked Trace

Find $\gcd(18, 12)$:
- Divisors of `18`: `{1, 2, 3, 6, 9, 18}`
- Divisors of `12`: `{1, 2, 3, 4, 6, 12}`
- Common divisors: `{1, 2, 3, 6}` → largest is **`6`**.

```mermaid
flowchart LR
    A["gcd(18, 12)"] --> B["gcd(12, 18 % 12 = 6)"] --> C["gcd(6, 12 % 6 = 0)"] --> D["Result: 6"]
```

Notice the convention: `gcd(a, 0) = |a|` and `gcd(0, 0) = 0`. Two numbers with `gcd(a, b) == 1` are called **coprime**.

## Counterexample: When It Breaks

Passing **negative** integers directly to a naive loop without taking `abs` yields a negative result (`gcd(-12, 0) = -12`), violating the standard definition that GCD is always non-negative! Always normalize inputs with absolute values first.

## Standalone Reference Implementation

### C++

```cpp
#include <cstdlib>

// Returns non-negative gcd(|a|, |b|) with gcd(0, 0) == 0.
unsigned long long compute_gcd(long long a, long long b) {
    unsigned long long x = a < 0 ? 0ULL - static_cast<unsigned long long>(a) : static_cast<unsigned long long>(a);
    unsigned long long y = b < 0 ? 0ULL - static_cast<unsigned long long>(b) : static_cast<unsigned long long>(b);
    while (y != 0) {
        unsigned long long r = x % y;
        x = y;
        y = r;
    }
    return x;
}
```

## Complexity Intuition

| Operation | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Euclidean GCD loop | $O(\log(\min(|a|, |b|)))$ | $O(1)$ | Remainders shrink by at least half every two iterations. |

## Common Beginner Pitfalls

- Checking every divisor from `1` to `min(a, b)` ($O(\min(a, b))$) instead of using the logarithmic remainder loop.
- Neglecting negative inputs or `INT64_MIN` (converting via unsigned negation `0ULL - static_cast<unsigned long long>(a)` avoids signed UB!).
- Assuming `gcd(a, b) == 0` is impossible (it happens for `(0, 0)`).

## Quick Self-Check

<details><summary>1. What does it mean when two integers are coprime?</summary>
Their greatest common divisor equals `1`, meaning they share no prime factor.
</details>

<details><summary>2. How does `gcd` reduce a fraction `a / b` (with `b != 0`) to lowest terms?</summary>
Divide both numerator and denominator by `g = gcd(a, b)` (keeping any negative sign on the numerator).
</details>
