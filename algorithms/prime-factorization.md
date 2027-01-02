---
title: Prime Factorization
---

## Everyday Observation & Mental Model

Think of primes as the **atoms** of whole numbers. Every integer greater than `1` breaks down uniquely into a product of prime factors — like `84 = 2² × 3 × 7`. That guarantee is the **Fundamental Theorem of Arithmetic**.

To factor `n`, divide out factor `2` completely, then divide out odd candidates `d = 3, 5, 7, ...` up to `d <= n / d`. Once the loop ends, if anything **`> 1`** remains in `n`, that leftover **must** itself be prime!

## Before You Start

Read **Primality Test** and **Number Theory** first.

## Worked Trace

Factor `n = 84`:

| Step | Candidate `d` | Action | Remaining `n` | Collected factors |
| --- | --- | --- | --- | --- |
| 1 | `2` | Divides twice (`84 -> 42 -> 21`) | `21` | `[(2, 2)]` |
| 2 | `3` | Divides once (`21 -> 7`) | `7` | `[(2, 2), (3, 1)]` |
| 3 | `5` | `5 > 7 / 5` → stop loop | `7` | `[(2, 2), (3, 1)]` |
| Tail | — | Leftover `7 > 1` is prime! | `1` | `[(2, 2), (3, 1), (7, 1)]` |

```mermaid
flowchart TD
    N84["84"] --> F2["2"]
    N84 --> N42["42"]
    N42 --> F2b["2"]
    N42 --> N21["21"]
    N21 --> F3["3"]
    N21 --> F7["7 (prime tail)"]
```

## Counterexample: When It Breaks

Forgetting the final **`if n > 1:`** check drops the largest prime factor whenever it exceeds $\sqrt{n_{\text{original}}}$! Factoring `n = 14` divides out `2`, leaving `n = 7`. Then `d = 3` gives `3 > 7 / 3`, the loop exits, and forgetting `if n > 1` wrongly returns just `[(2, 1)]` instead of `[(2, 1), (7, 1)]`!

## Standalone Reference Implementation

### C++

```cpp
#include <cstdint>
#include <utility>
#include <vector>

// Returns (prime, exponent) pairs for n >= 2 in ascending prime order.
std::vector<std::pair<std::uint64_t, int>> prime_factorize(std::uint64_t n) {
    std::vector<std::pair<std::uint64_t, int>> factors;
    if (n < 2) {
        return factors;
    }
    int exp2 = 0;
    while ((n & 1ULL) == 0) {
        n >>= 1;
        ++exp2;
    }
    if (exp2 > 0) {
        factors.push_back({2, exp2});
    }
    for (std::uint64_t d = 3; d <= n / d; d += 2) {
        if (n % d == 0) {
            int exp = 0;
            while (n % d == 0) {
                n /= d;
                ++exp;
            }
            factors.push_back({d, exp});
        }
    }
    if (n > 1) {
        factors.push_back({n, 1});
    }
    return factors;
}
```

## Complexity Intuition

| Operation | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Trial-division factorization | $O(\sqrt{n})$ worst case | $O(\log n)$ output | Shrinking `n` speeds up composite inputs immediately; primes still scan to $\sqrt{n}$. |

If factoring many integers `<= N` (say `N = 10^6`), precompute a **smallest prime factor (SPF)** sieve once in $O(N \log \log N)$, then factor each query in $O(\log n)$!

## Common Beginner Pitfalls

- Forgetting `if n > 1: factors.append((n, 1))` after the loop.
- Checking divisibility with `if` instead of `while` (misses repeated prime powers like `2^3`).
- Passing `n <= 1` without returning an empty factor list.

## Quick Self-Check

<details><summary>1. Why can a leftover `n > 1` after the loop never be composite?</summary>
Any composite number has at least one prime factor `<= sqrt(n)`, which the loop would already have divided out before exiting.
</details>

<details><summary>2. How many prime factors (with multiplicity) can `n` have at most?</summary>
At most $\lfloor \log_2 n \rfloor$, because the smallest prime is `2`.
</details>
