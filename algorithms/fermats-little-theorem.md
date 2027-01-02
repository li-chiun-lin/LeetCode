---
title: Fermat's Little Theorem
---

## Everyday Observation & Mental Model

Imagine multiplying a nonzero number by itself repeatedly around a **prime-sized clock** (say `p = 7` hours). Because `7` is prime, the powers of any integer `a` not divisible by `7` cycle smoothly and always land back on **`1` at step `p - 1`**:
$$a^{p - 1} \equiv 1 \pmod p \quad (p \text{ prime}, \; p \nmid a).$$

Dividing both sides by `a` gives a super handy shortcut for **modular inverses modulo a prime**:
$$a^{-1} \equiv a^{p - 2} \pmod p.$$

## Before You Start

Read **Number Theory** first (especially modular exponentiation `mod_pow`). For **composite** moduli, switch to **Euler's Theorem** or **Extended Euclidean Algorithm**.

## Worked Trace

Find the modular inverse of `a = 3` modulo prime `p = 7`:
- Formula: $3^{7 - 2} \bmod 7 = 3^5 \bmod 7$.
- `3^1 = 3`, `3^2 = 9 ≡ 2`, `3^4 ≡ 4`, `3^5 ≡ 4 * 3 = 12 ≡ 5 (mod 7)`.
- Check: `3 * 5 = 15 ≡ 1 (mod 7)`!

```mermaid
flowchart LR
    A["a=3, prime p=7"] --> P["Compute 3^(7-2) mod 7 = 5"] --> V["Verify: 3 * 5 mod 7 = 1"]
```

## Counterexample: When It Breaks

Applying `a^(m - 2) mod m` when **`m` is NOT prime** fails! For `a = 3, m = 10` (composite), `3^(10 - 2) = 3^8 = 6561 ≡ 1 (mod 10)`, yet `3 * 1 = 3 ≠ 1 (mod 10)` — so `1` is NOT the modular inverse of `3` modulo `10`! Also, if **`a % p == 0`**, `a` has zero inverse (returns `0^5 = 0` — never a valid inverse!).

## Standalone Reference Implementation

### C++

```cpp
#include <cstdint>
#include <limits>
#include <optional>

std::uint64_t mul_mod_u64(std::uint64_t a, std::uint64_t b, std::uint64_t mod) {
    a %= mod;
    b %= mod;
    if (b == 0 || a <= std::numeric_limits<std::uint64_t>::max() / b) {
        return (a * b) % mod;
    }
    std::uint64_t res = 0;
    while (b > 0) {
        if (b & 1ULL) {
            res = (res >= mod - a) ? res - (mod - a) : res + a;
        }
        a = (a >= mod - a) ? a - (mod - a) : a + a;
        b >>= 1;
    }
    return res;
}

std::uint64_t mod_pow_u64(std::uint64_t base, std::uint64_t exp, std::uint64_t mod) {
    std::uint64_t res = 1;
    base %= mod;
    while (exp > 0) {
        if (exp & 1ULL) {
            res = mul_mod_u64(res, base, mod);
        }
        base = mul_mod_u64(base, base, mod);
        exp >>= 1;
    }
    return res;
}

// Modular inverse assuming p is prime (p >= 2) and p does not divide a.
std::optional<std::uint64_t> prime_mod_inverse(long long a, std::uint64_t p) {
    if (p < 2) {
        return std::nullopt;
    }
    long long rem = a % static_cast<long long>(p);
    if (rem < 0) rem += static_cast<long long>(p);
    if (rem == 0) {
        return std::nullopt;
    }
    return mod_pow_u64(static_cast<std::uint64_t>(rem), p - 2, p);
}
```

## Complexity Intuition

| Operation | Time | Extra Space | Why |
| --- | --- | --- | --- |
| `prime_mod_inverse(a, p)` | $O(\log p)$ (extra $\log p$ factor in C++ when $p > 2^{32}$) | $O(1)$ | Single binary exponentiation of `a^(p - 2) mod p`. |

## Common Beginner Pitfalls

- Using `p - 2` when `p` is **composite** (must verify `p` is prime, or use **Extended Euclidean Algorithm**!).
- Forgetting to reject `a % p == 0` (zero has no multiplicative inverse).
- Computing `pow(a, p - 2)` first and taking `% p` afterward instead of modular exponentiation.

## Quick Self-Check

<details><summary>1. When is `a^(p - 2) mod p` guaranteed to equal the modular inverse of `a`?</summary>
When `p` is **prime** and `a` is **not** divisible by `p`.
</details>

<details><summary>2. What is the inverse of `2` modulo `1,000,000,007` (a prime)?</summary>
`500,000,004`, since `2 × 500,000,004 = 1,000,000,008 ≡ 1 (mod 1,000,000,007)`.
</details>
