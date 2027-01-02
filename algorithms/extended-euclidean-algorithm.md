---
title: Extended Euclidean Algorithm
---

## Everyday Observation & Mental Model

The plain **Euclidean Algorithm** tells you *what* `gcd(a, b)` equals. Its **Extended** version also hands you the **recipe** — two integers `x` and `y` satisfying **Bézout's identity**:
$$a x + b y = \gcd(a, b).$$

Whenever `gcd(a, m) == 1`, that equation becomes $a x + m y = 1$, which modulo `m` says $a x \equiv 1 \pmod m$ — meaning **`x mod m` is the modular inverse of `a`** (even when `m` is NOT prime!).

## Before You Start

Read **Euclidean Algorithm** and **Bézout's Lemma** first.

## Worked Trace

Find `(g, x, y)` for `a = 30, b = 12`:
- Base step: `ext_gcd(6, 0) = (6, 1, 0)` since `6*1 + 0*0 = 6`.
- Unwind `(12, 6)`: `q = 2` → `(6, y1, x1 - 2*y1) = (6, 0, 1)`. Check: `12*0 + 6*1 = 6`.
- Unwind `(30, 12)`: `q = 2` → `(6, y1, x1 - 2*y1) = (6, 1, -2)`. Check: `30*1 + 12*(-2) = 6`!

```mermaid
flowchart LR
    D["Forward: (30,12) -> (12,6) -> (6,0)"] --> U["Unwind: (6,1,0) -> (6,0,1) -> (6,1,-2)"]
```

## Counterexample: When It Breaks

Asking for a **modular inverse of `6` modulo `9`**: `gcd(6, 9) = 3 != 1`, so **no inverse exists**! Never assume `x` returned by `ext_gcd(a, m)` is a modular inverse without verifying `g == 1` (and normalizing `x` into `[0, m - 1]`).

## Standalone Reference Implementation

### C++

```cpp
#include <optional>
#include <tuple>

// Iterative extended Euclidean algorithm: returns {gcd(a, b), x, y} with a*x + b*y = g.
std::tuple<long long, long long, long long> extended_gcd(long long a, long long b) {
    long long old_r = a, r = b;
    long long old_s = 1, s = 0;
    long long old_t = 0, t = 1;
    while (r != 0) {
        long long q = old_r / r;
        long long next_r = old_r - q * r;
        old_r = r; r = next_r;
        long long next_s = old_s - q * s;
        old_s = s; s = next_s;
        long long next_t = old_t - q * t;
        old_t = t; t = next_t;
    }
    if (old_r < 0) {
        return {-old_r, -old_s, -old_t};
    }
    return {old_r, old_s, old_t};
}

// Returns x in [0, m-1] with (a * x) % m == 1, or std::nullopt if gcd(a, m) != 1.
std::optional<long long> mod_inverse(long long a, long long m) {
    if (m <= 1) {
        return std::nullopt;
    }
    auto [g, x, y] = extended_gcd(a, m);
    (void)y;
    if (g != 1) {
        return std::nullopt;
    }
    long long res = x % m;
    return res < 0 ? res + m : res;
}
```

## Complexity Intuition

| Operation | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Iterative `extended_gcd` / `mod_inverse` | $O(\log(\min(|a|, |b|)))$ | $O(1)$ | Tracks Bézout coefficients alongside the Euclidean remainder loop. |

## Common Beginner Pitfalls

- Returning a negative `x` from `mod_inverse` without normalizing into `[0, m - 1]`.
- Forgetting to verify `g == 1` before treating `x` as a modular inverse.
- Using **Fermat's Little Theorem** (`a^(m-2) mod m`) when `m` is composite — Extended GCD works for **any** modulus `m` coprime to `a`!

## Quick Self-Check

<details><summary>1. When does `a` have a modular inverse modulo `m` (`m > 1`)?</summary>
Precisely when `gcd(a, m) == 1` (i.e., `a` and `m` are coprime).
</details>

<details><summary>2. What is `mod_inverse(3, 10)`?</summary>
`7`, because `3 * 7 = 21 ≡ 1 (mod 10)`.
</details>
