---
title: Prime Number Sieve
---

## Everyday Observation & Mental Model

Imagine writing the numbers `2` through `20` on a chalkboard. Circle `2` (prime!) and erase every multiple of `2` (`4, 6, 8, ...`). Move to the next surviving number (`3`), circle it, and erase its multiples starting at `3 × 3 = 9` (`9, 12, 15, 18`). When `p * p > 20`, **every remaining un-erased number is prime!**

That classic procedure is the **Sieve of Eratosthenes**, the simplest fast way to list all primes up to `n`.

## Before You Start

Read **Number Theory** and **Array** first. Compare with **Primality Test**: a single number uses trial division; a whole range uses a sieve!

## Worked Trace

Find all primes `<= 16`:
- Start: `is_prime[2..16] = true`, `is_prime[0] = is_prime[1] = false`.
- `p = 2`: mark `4, 6, 8, 10, 12, 14, 16` as `false`.
- `p = 3`: mark `9, 12, 15` as `false`.
- `p = 4`: already `false`, skip.
- Next `p = 5`: `5 * 5 = 25 > 16`, stop!

Surviving primes: **`[2, 3, 5, 7, 11, 13]`**.

```mermaid
flowchart LR
    S["[2..16] all True"] --> P2["p=2: cross 4,6,8,10,12,14,16"] --> P3["p=3: cross 9,12,15"] --> R["Primes: 2,3,5,7,11,13"]
```

## Counterexample: When It Breaks

Running the sieve with `n = 10^9` allocates a billion-entry boolean array (hundreds of MB to 1 GB+) and stalls memory/cache. For giant `n`, either sieve only up to $\sqrt{n}$ (**segmented sieve**) or test individual queries with **Primality Test**.

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <vector>

std::vector<int> sieve_primes(int limit) {
    if (limit < 2) {
        return {};
    }
    std::vector<bool> is_prime(static_cast<std::size_t>(limit) + 1, true);
    is_prime[0] = false;
    is_prime[1] = false;
    for (int p = 2; static_cast<long long>(p) * p <= limit; ++p) {
        if (is_prime[static_cast<std::size_t>(p)]) {
            for (long long m = static_cast<long long>(p) * p; m <= limit; m += p) {
                is_prime[static_cast<std::size_t>(m)] = false;
            }
        }
    }
    std::vector<int> primes;
    for (int i = 2; i <= limit; ++i) {
        if (is_prime[static_cast<std::size_t>(i)]) {
            primes.push_back(i);
        }
    }
    return primes;
}
```

## Complexity Intuition

| Measure (`limit = N`) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Sieve of Eratosthenes | $O(N \log \log N)$ | $O(N)$ | Nearly linear — processes `N/2 + N/3 + N/5 + ...` marks. |

## Common Beginner Pitfalls

- Leaving `is_prime[0]` or `is_prime[1]` set to `true`.
- Starting the marking loop at `2 * p` instead of `p * p` (redundant work).
- Forgetting `long long` for `p * p` in C++ when `limit` is large.

## Quick Self-Check

<details><summary>1. Why is `p * p <= limit` sufficient as the outer loop condition?</summary>
If a composite number `c <= limit` had no prime factor `<= sqrt(limit)`, the product of its factors would exceed `limit` — a contradiction.
</details>

<details><summary>2. What does `sieve_primes(1)` return?</summary>
An empty list `[]`, because there are zero prime numbers less than or equal to `1`.
</details>
