---
title: Sieve Theory
---

## Everyday Observation & Mental Model

Imagine inspecting a list of integers `1..N` not by asking each number individually "are you special?", but by **crossing out unwanted patterns in waves** — first multiples of `2`, then multiples of `3`, then multiples of `5`, and so on. Whatever survives untouched carries the property you wanted!

**Sieve Theory** is that bulk-filtering strategy over integer ranges, powering both the **Prime Number Sieve** and **smallest-prime-factor (SPF)** tables for fast arithmetic queries.

## Before You Start

Read **Prime Number Sieve** and **Inclusion-Exclusion Principle** first.

## Worked Trace

Build a **Smallest Prime Factor (`spf`)** sieve for `0..12`:
- Initialize `spf[i] = i`.
- For each `p >= 2` while `p * p <= 12`: if `spf[p] == p` (still prime!), stamp `spf[m] = p` on every unmarked multiple `m = p*p, p*p + p, ...`!

| `i` | `2` | `3` | `4` | `5` | `6` | `7` | `8` | `9` | `10` | `11` | `12` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `spf[i]` | `2` | `3` | `2` | `5` | `2` | `7` | `2` | `3` | `2` | `11` | `2` |

```mermaid
flowchart LR
    Q["Factor 12"] --> S1["spf[12]=2 -> 6"] --> S2["spf[6]=2 -> 3"] --> S3["spf[3]=3 -> 1"]
```

Result: `12 = 2 × 2 × 3` in just `3` array lookups!

## Counterexample: When It Breaks

Overwriting `spf[m] = p` unconditionally (without checking `if spf[m] == m`) replaces `spf[6] = 2` with `spf[6] = 3`! Keeping the *first* prime factor guarantees `spf` stays the **smallest** prime factor.

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <vector>

// Builds smallest-prime-factor table spf[0..limit].
std::vector<int> build_spf_sieve(int limit) {
    if (limit < 0) {
        return {};
    }
    std::vector<int> spf(static_cast<std::size_t>(limit) + 1);
    for (int i = 0; i <= limit; ++i) {
        spf[static_cast<std::size_t>(i)] = i;
    }
    for (int p = 2; static_cast<long long>(p) * p <= limit; ++p) {
        if (spf[static_cast<std::size_t>(p)] == p) {
            for (long long m = static_cast<long long>(p) * p; m <= limit; m += p) {
                if (spf[static_cast<std::size_t>(m)] == m) {
                    spf[static_cast<std::size_t>(m)] = p;
                }
            }
        }
    }
    return spf;
}
```

## Complexity Intuition

| Operation (`limit = N`) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Build SPF sieve | $O(N \log \log N)$ | $O(N)$ | Harmonic sum over primes $\sum_{p \le N} N/p = O(N \log \log N)$. |
| Factor one query `x <= N` | $O(\log x)$ | $O(1)$ | Divides `x` by `spf[x]` until `x == 1`. |

## Common Beginner Pitfalls

- Overflowing `p * p` in 32-bit `int` when `limit` nears `10^8` (`static_cast<long long>(p) * p` fixes it).
- Overwriting `spf[m]` even when a smaller prime already claimed `m`.
- Using a sieve when `N = 10^9` (memory limit exceeded — use segmented sieve or trial division / Miller–Rabin instead).

## Quick Self-Check

<details><summary>1. Why can the inner marking loop start at `p * p` instead of `2 * p`?</summary>
Every multiple `k * p` with `k < p` has a prime factor strictly smaller than `p`, so an earlier pass already marked it!
</details>

<details><summary>2. How fast can you factor `100,000` numbers each `<= 1,000,000` once `spf` is built?</summary>
In $O(\log x)$ per number — roughly 20 array lookups each at most!
</details>
