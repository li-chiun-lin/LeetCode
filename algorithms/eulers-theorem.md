---
title: Euler's Theorem
---

## Everyday Observation & Mental Model

**Fermat's Little Theorem** works on prime clocks (`a^(p-1) ≡ 1 mod p`). What if the clock size `m` is **composite** (like `m = 10` or `m = 12`)? **Euler's Theorem** generalizes it beautifully using **Euler's Totient Function** $\varphi(m)$ (the count of integers in `1..m` coprime to `m`):
$$a^{\varphi(m)} \equiv 1 \pmod m \quad \text{whenever } \gcd(a, m) = 1.$$

This lets you shrink gigantic exponents (`a^exp mod m`) by replacing `exp` with `exp % phi(m)` whenever `gcd(a, m) == 1`!

## Before You Start

Read **Fermat's Little Theorem** and **Euler's Totient Function** first.

## Worked Trace

Compute $3^{100} \bmod 10$:
- `gcd(3, 10) = 1`, and numbers in `1..10` coprime to `10` are `{1, 3, 7, 9}` → $\varphi(10) = 4$.
- By Euler's theorem, `3^4 = 81 ≡ 1 (mod 10)`.
- So `3^100 = (3^4)^25 ≡ 1^25 = 1 (mod 10)`!

```mermaid
flowchart LR
    E["3^100 mod 10"] --> G["gcd(3,10)=1, phi(10)=4"] --> R["100 % 4 = 0 -> 3^0 = 1"]
```

## Counterexample: When It Breaks

Dropping exponents mod $\varphi(m)$ when **`gcd(a, m) != 1`** fails! For `a = 2, m = 10`: `phi(10) = 4`, yet `2^4 = 16 ≡ 6 (mod 10)`, NOT `1` — so `2^4` does **not** equal `2^0 = 1 (mod 10)`! Always verify coprimality first (or use the extended Euler exponent reduction for `exp >= phi(m)`).

## Standalone Reference Implementation

### C++

```cpp
#include <cstdint>
#include <limits>
#include <numeric>
#include <optional>

std::uint64_t totient(std::uint64_t n) {
    std::uint64_t res = n;
    for (std::uint64_t p = 2; p <= n / p; ++p) {
        if (n % p == 0) {
            while (n % p == 0) n /= p;
            res -= res / p;
        }
    }
    if (n > 1) res -= res / n;
    return res;
}

std::uint64_t mul_mod_eu(std::uint64_t a, std::uint64_t b, std::uint64_t mod) {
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

std::uint64_t mod_pow_eu(std::uint64_t base, std::uint64_t exp, std::uint64_t mod) {
    std::uint64_t res = 1;
    base %= mod;
    while (exp > 0) {
        if (exp & 1ULL) res = mul_mod_eu(res, base, mod);
        base = mul_mod_eu(base, base, mod);
        exp >>= 1;
    }
    return res;
}

// Reduces huge exponent using Euler's theorem when gcd(a, m) == 1.
std::optional<std::uint64_t> coprime_power_mod(std::uint64_t a, std::uint64_t exp, std::uint64_t m) {
    if (m <= 1) return std::nullopt;
    if (std::gcd(a, m) != 1) return std::nullopt;
    std::uint64_t phi = totient(m);
    return mod_pow_eu(a, exp % phi, m);
}
```

## Complexity Intuition

| Operation | Time | Extra Space | Why |
| --- | --- | --- | --- |
| `coprime_power_mod` | $O(\sqrt{m} + \log \varphi(m))$ (extra $\log m$ factor in C++ when $m > 2^{32}$) | $O(1)$ | Computing $\varphi(m)$ via trial factorization dominates. |

## Common Beginner Pitfalls

- Skipping the `gcd(a, m) == 1` check.
- Confusing $\varphi(m)$ with `m - 1` when `m` is composite.
- Forgetting `exp == 0` (`a^0 mod m = 1` for `m > 1`).

## Quick Self-Check

<details><summary>1. Why does Euler's theorem reduce to Fermat's Little Theorem when `m` is prime?</summary>
Every integer in `1..(p - 1)` is coprime to prime `p`, so $\varphi(p) = p - 1$, yielding $a^{p - 1} \equiv 1 \pmod p$.
</details>

<details><summary>2. What is the prerequisite condition for $a^{\varphi(m)} \equiv 1 \pmod m$?</summary>
`gcd(a, m)` must equal `1` (coprime).
</details>
