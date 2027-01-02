---
title: Euler's Totient Function
---

## Everyday Observation & Mental Model

Imagine arranging `12` seats around a circular table (`0` through `11`). Starting at seat `0`, if you jump by step size `k` repeatedly, which step sizes visit **every single seat** before returning to `0`? Precisely the integers `k` sharing **no common factor** with `12`: `{1, 5, 7, 11}` — count = **`4`**!

**Euler's Totient Function**, written $\varphi(n)$, counts how many integers in `1..n` are coprime to `n` (`gcd(k, n) == 1`). By multiplying `(1 - 1/p)` for each distinct prime factor `p` of `n`, we compute it cleanly in $O(\sqrt{n})$:
$$\varphi(n) = n \prod_{p \mid n} \left(1 - \frac{1}{p}\right).$$

## Before You Start

Read **Prime Factorization** and **Greatest Common Divisor** first. Pair with **Euler's Theorem** for modular exponent reduction.

## Worked Trace

Compute $\varphi(12)$ (prime factors of `12` are `2` and `3`):
- Start: `result = 12`.
- Distinct prime `p = 2`: `result = 12 - 12/2 = 6` (removes multiples of `2`).
- Distinct prime `p = 3`: `result = 6 - 6/3 = 4` (removes remaining multiples of `3`).
- Matches `{1, 5, 7, 11}` → **`4`**!

```mermaid
flowchart LR
    N["result = 12"] --> P2["p=2: 12 - 6 = 6"] --> P3["p=3: 6 - 2 = 4"]
```

## Counterexample: When It Breaks

Applying `result -= result / p` for **repeated** powers of `p` (e.g., twice for `2^2` in `12`) wrongly produces `12 -> 6 -> 3 -> 2` instead of **`4`**! Each **distinct** prime factor `p` must apply only **once**. Also note `phi(1) = 1` (since `gcd(1, 1) == 1`).

## Standalone Reference Implementation

### C++

```cpp
#include <cstdint>

// Returns phi(n) for n >= 1 (0 if n == 0).
std::uint64_t euler_totient(std::uint64_t n) {
    if (n == 0) {
        return 0;
    }
    std::uint64_t result = n;
    for (std::uint64_t p = 2; p <= n / p; ++p) {
        if (n % p == 0) {
            while (n % p == 0) {
                n /= p;
            }
            result -= result / p;
        }
    }
    if (n > 1) {
        result -= result / n;
    }
    return result;
}
```

## Complexity Intuition

| Method | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Single value `euler_totient(n)` | $O(\sqrt{n})$ | $O(1)$ | Trial factorization extracts distinct prime factors. |
| Sieve `phi[0..N]` | $O(N \log \log N)$ | $O(N)$ | Applies `phi[m] -= phi[m] / p` across multiples of every prime `p`. |

## Common Beginner Pitfalls

- Writing `result * (1 - 1 / p)` in floating point (inaccurate for large integers!) instead of exact integer `result -= result / p`.
- Forgetting the final `if (n > 1)` check for a large prime factor.
- Applying the update per prime *exponent* instead of once per *distinct* prime.

## Quick Self-Check

<details><summary>1. Why is `result -= result / p` guaranteed to be an exact integer division?</summary>
Because `result` starts as `n` (divisible by all its distinct primes) and dividing by `p` removes only the factor `p` once, leaving all other prime factors untouched.
</details>

<details><summary>2. What is `phi(1)` and `phi(p)` for a prime `p`?</summary>
`phi(1) = 1`, and `phi(p) = p - 1`.
</details>
