---
title: Number Theory
---

## Everyday Observation & Mental Model

Imagine clocks wrapping around every `12` hours: `10 o'clock + 5 hours = 3 o'clock`. That everyday wrap-around rule is **modular arithmetic**, one of the pillars of **Number Theory** — the study of integers, divisibility, remainders, and primes.

Computing with exact integer remainders lets algorithms handle colossal numbers (like checking divisibility or computing powers modulo $10^9 + 7$) with **zero rounding error**.

## Before You Start

Read **Math** first. Key building blocks right next to this topic include **Greatest Common Divisor**, **Euclidean Algorithm**, **Prime Factorization**, and **Prime Number Sieve**.

## Worked Trace

Compute `(a * b) mod 7` and `(a - b) mod 7` safely for `a = 3, b = 5`:
- Addition: `(3 + 5) % 7 = 8 % 7 = 1`.
- Subtraction (non-negative remainder!): `((3 - 5) % 7 + 7) % 7 = 5`.
- Multiplication: `(3 * 5) % 7 = 15 % 7 = 1`.

```mermaid
flowchart LR
    D["Integers"] --> R["Divisibility & Primes"]
    D --> M["Modular Arithmetic (mod m)"]
    M --> I["Inverses & Fast Powers"]
```

Count all positive divisors of `36` by looping only up to $\lfloor\sqrt{36}\rfloor = 6$:
`(1, 36)`, `(2, 18)`, `(3, 12)`, `(4, 9)`, `(6, 6)` → **`9` distinct divisors** (count `6` only once!).

## Counterexample: When It Breaks

Two classic mistakes:
1. Writing `(a / b) % m == ((a % m) / (b % m)) % m` — **division does NOT distribute over mod**! You must multiply by a **modular inverse** instead (using **Fermat's Little Theorem** or **Extended Euclidean Algorithm**).
2. Writing `(-2) % 7` in C++ expecting `5` — C++ yields `-2`! Always normalize `((x % m) + m) % m`.

## Standalone Reference Implementation

### C++

```cpp
#include <cstdint>
#include <vector>

// Returns all positive divisors of n in sorted order in O(sqrt(n)) time.
std::vector<std::uint64_t> list_divisors(std::uint64_t n) {
    if (n == 0) {
        return {};
    }
    std::vector<std::uint64_t> small;
    std::vector<std::uint64_t> large;
    for (std::uint64_t d = 1; d <= n / d; ++d) {
        if (n % d == 0) {
            small.push_back(d);
            if (d != n / d) {
                large.push_back(n / d);
            }
        }
    }
    for (auto rit = large.rbegin(); rit != large.rend(); ++rit) {
        small.push_back(*rit);
    }
    return small;
}

long long mod_sub(long long a, long long b, long long mod) {
    if (mod <= 1) {
        return 0;
    }
    long long r = (a % mod) - (b % mod);
    return r < 0 ? r + mod : r;
}
```

## Complexity Intuition

| Operation | Time | Extra Space | Why |
| --- | --- | --- | --- |
| `list_divisors(n)` | $O(\sqrt{n})$ | $O(d(n))$ output | Divisors come in pairs `(d, n / d)` with the smaller `<= sqrt(n)`. |
| `mod_sub` | $O(1)$ | $O(1)$ | Fixed arithmetic operations. |

## Common Beginner Pitfalls

- Writing `d * d <= n` in C++ (overflows for large `uint64_t`) instead of `d <= n / d`!
- Double-counting `sqrt(n)` when `n` is a perfect square (`d == n / d`).
- Trying to divide directly under `% mod`.

## Quick Self-Check

<details><summary>1. Why does `d <= n / d` beat `d * d <= n` in C++?</summary>
Squaring `d` near `2^32` overflows 64-bit unsigned integers, whereas dividing `n / d` never overflows for `d >= 1`.
</details>

<details><summary>2. Why can't you compute `(a / b) % m` by dividing remainders?</summary>
Division cancels factors over real numbers, not modular rings; you must multiply by the modular inverse of `b` modulo `m` (which exists only when `gcd(b, m) == 1`).
</details>
