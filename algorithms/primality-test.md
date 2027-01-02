---
title: Primality Test
---

## Everyday Observation & Mental Model

A **prime number** is an integer greater than `1` divisible evenly only by `1` and itself (`2, 3, 5, 7, 11, ...`). Notice that if `n` splits into two factors `a × b = n`, they cannot **both** exceed $\sqrt{n}$ — otherwise `a × b > n`!

So checking trial divisors only up to `floor(sqrt(n))` (and skipping even numbers after `2`) decides primality cleanly in $O(\sqrt{n})$!

## Before You Start

Read **Number Theory** first. Pair with **Prime Factorization** and **Prime Number Sieve** (when testing many numbers at once).

## Worked Trace

Test `n = 29`:
- `29 >= 2`, odd (`29 % 2 != 0`), not divisible by `3`.
- Next candidates `6k ± 1` up to `d * d <= 29`: check `d = 5` (`29 % 5 = 4`), next is `7` (`7 * 7 = 49 > 29`, stop!).
- No divisor found → **`29` is prime!**

```mermaid
flowchart LR
    N["Input n"] --> C1{"n < 2?"}
    C1 -->|Yes| F["Not prime"]
    C1 -->|No| C2{"Divisible by 2 or 3?"}
    C2 -->|Yes| S["True iff n is 2 or 3"]
    C2 -->|No| C3["Check 6k-1, 6k+1 while d <= n/d"]
```

## Counterexample: When It Breaks

Two classic mistakes:
1. Returning `true` for **`n = 1` or `n = 0` or negative integers** — by definition, primes are strictly **`>= 2`**.
2. Stopping strictly `< sqrt(n)` instead of **`<= sqrt(n)`** misclassifies every square of a prime (`4, 9, 25, 49`) as prime!

## Standalone Reference Implementation

### C++

```cpp
#include <cstdint>

bool is_prime(long long n) {
    if (n < 2) {
        return false;
    }
    if (n == 2 || n == 3) {
        return true;
    }
    if (n % 2 == 0 || n % 3 == 0) {
        return false;
    }
    std::uint64_t un = static_cast<std::uint64_t>(n);
    for (std::uint64_t d = 5; d <= un / d; d += 6) {
        if (un % d == 0 || un % (d + 2) == 0) {
            return false;
        }
    }
    return true;
}
```

## Complexity Intuition

| Method | Time | Extra Space | Why |
| --- | --- | --- | --- |
| `6k ± 1` trial division | $O(\sqrt{n})$ | $O(1)$ | Checks roughly one-third of candidates up to $\sqrt{n}$. |

For 64-bit numbers around $10^{18}$, probabilistic/deterministic **Miller–Rabin** runs in $O(k \log^3 n)$ — much faster than $\sqrt{10^{18}} = 10^9$ steps!

## Common Beginner Pitfalls

- Calling `1` a prime number.
- Writing `d < n / d` instead of `d <= n / d` (misses prime squares like `25`).
- Running trial division in a loop for `10^6` queries up to `10^6` instead of precomputing a **Prime Number Sieve**.

## Quick Self-Check

<details><summary>1. Why do all primes greater than `3` take the form `6k - 1` or `6k + 1`?</summary>
Every integer leaves remainder `0, 1, 2, 3, 4,` or `5` modulo `6`: remainders `0, 2, 4` are divisible by `2`, and remainder `3` is divisible by `3`, leaving only `1` and `5` (i.e., `6k ± 1`).
</details>

<details><summary>2. What does `is_prime(49)` return if the loop stops at `d < n / d` instead of `d <= n / d`?</summary>
It mistakenly returns `True`, because `d = 7` equals `49 / 7 = 7` and gets skipped!
</details>
