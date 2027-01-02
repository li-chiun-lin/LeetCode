---
title: Math
---

## Everyday Observation & Mental Model

Imagine counting how many tiles cover a rectangular patio. You could lay down pebbles one by one and count `1, 2, 3, ..., 120`, or multiply `10 × 12 = 120` in a single instant!

In algorithm design, **Math** replaces slow repeated simulation with clean arithmetic formulas, modular arithmetic, algebraic identities, and symmetry — often turning $O(n)$ loops into $O(1)$ or $O(\log n)$ steps.

## Before You Start

No prior data structures are required. Math connects directly to **Number Theory**, **Combinatorics**, **Geometry**, **Linear Algebra**, and **Probability and Statistics**.

## Worked Trace

Sum the integers from `1` to `n` for `n = 10` using Gauss's pairing identity:
Pair ends inward: `(1 + 10) + (2 + 9) + ... + (5 + 6) = 5 × 11 = 55`.
In general:
$$\sum_{i=1}^{n} i = \frac{n(n + 1)}{2}.$$

```mermaid
flowchart LR
    P1["1 + 10 = 11"] --- P2["2 + 9 = 11"] --- P3["... 5 pairs ..."] --> S["5 x 11 = 55"]
```

To avoid intermediate overflow in fixed-width languages, divide the **even** factor by `2` *before* multiplying!

## Counterexample: When It Breaks

Computing `n * (n + 1) / 2` in 32-bit signed `int` for `n = 100,000` multiplies `100,000 × 100,001 = 10,000,100,000`, which **overflows 32-bit `int`** even though the final sum `5,000,050,000` fits 64-bit `long long`! Also, the formula only holds for `n >= 0` starting from `1` (check negative inputs explicitly).

## Standalone Reference Implementation

### C++

```cpp
#include <cstdint>
#include <limits>
#include <optional>

// Exact sum 1 + 2 + ... + n using overflow-safe divide-before-multiply (for valid n).
std::optional<std::uint64_t> triangular_sum(long long n) {
    if (n < 0 || n > 6000000000LL) { // safe bound for uint64_t
        return std::nullopt;
    }
    std::uint64_t un = static_cast<std::uint64_t>(n);
    if (un % 2 == 0) {
        return (un / 2) * (un + 1);
    }
    return un * ((un + 1) / 2);
}

static std::uint64_t mul_mod_safe(std::uint64_t a, std::uint64_t b, std::uint64_t mod) {
    a %= mod;
    b %= mod;
    if (b == 0 || a <= std::numeric_limits<std::uint64_t>::max() / b) {
        return (a * b) % mod;
    }
    std::uint64_t res = 0;
    while (b > 0) {
        if (b & 1ULL) res = (res >= mod - a) ? res - (mod - a) : res + a;
        a = (a >= mod - a) ? a - (mod - a) : a + a;
        b >>= 1;
    }
    return res;
}

// Binary exponentiation: (base^exp) % mod in O(log exp) steps (portable standard C++17).
std::uint64_t mod_pow(std::uint64_t base, std::uint64_t exp, std::uint64_t mod) {
    if (mod <= 1) {
        return 0;
    }
    std::uint64_t result = 1;
    base %= mod;
    while (exp > 0) {
        if (exp & 1ULL) {
            result = mul_mod_safe(result, base, mod);
        }
        base = mul_mod_safe(base, base, mod);
        exp >>= 1;
    }
    return result;
}
```

## Complexity Intuition

| Operation | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Triangular sum formula | $O(1)$ | $O(1)$ | Constant number of arithmetic steps. |
| Binary exponentiation (`mod_pow`) | $O(\log \text{exp})$ (extra $\log(\text{mod})$ in C++ when $\text{mod} > 2^{32}$) | $O(1)$ | Halves exponent each loop iteration. |

## Common Beginner Pitfalls

- Using floating-point `n * (n + 1) / 2.0` for huge integers (loses exact precision past $2^{53}$!).
- Forgetting `mod == 1` (`result` must be `0`, not `1`!).
- Writing C++ `(a * b) % mod` without overflow protection when `mod > 2^32` (use an overflow-safe `mul_mod` helper in portable C++).

## Quick Self-Check

<details><summary>1. Why does dividing the even factor of `n * (n + 1)` before multiplying help in C++?</summary>
Because one of two consecutive integers is always even, dividing it first shrinks the intermediate product by half and avoids unnecessary overflow.
</details>

<details><summary>2. What should `mod_pow(7, 0, 1)` return?</summary>
`0`, because every integer modulo `1` equals `0`.
</details>
