---
title: Least Common Multiple
---

## Everyday Observation & Mental Model

Imagine two lighthouse beacons: one flashes every `4` seconds, the other flashes every `6` seconds. If both flash together right now (`t = 0`), when do they flash together again?
- Beacon A: `4, 8, 12, 16, ...`
- Beacon B: `6, 12, 18, ...`
First shared time: **`12` seconds**!

That smallest positive common multiple is the **Least Common Multiple (LCM)**, linked directly to **Greatest Common Divisor (GCD)** by:
$$\operatorname{lcm}(a, b) = \frac{|a|}{\gcd(a, b)} \cdot |b| \quad (a, b \ne 0).$$

## Before You Start

Read **Greatest Common Divisor** first. Always compute `gcd` first so you can **divide before multiplying** to prevent integer overflow.

## Worked Trace

Compute `lcm(12, 18)`:
1. `gcd(12, 18) = 6`.
2. Divide first: `12 / 6 = 2`.
3. Multiply: `2 * 18 = 36`.

```mermaid
flowchart LR
    A["(12, 18)"] --> G["gcd = 6"] --> D["(12 / 6) * 18"] --> R["lcm = 36"]
```

Check: `36 = 12 × 3 = 18 × 2`, and no smaller positive number divides by both! If either input is `0`, `lcm(a, b) = 0`.

## Counterexample: When It Breaks

Writing `(a * b) / gcd(a, b)` in C++ fails on large coprime or near-limit inputs where `a * b` overflows even though the final `lcm` fits inside `unsigned long long`! Dividing `a / gcd(a, b)` **before** multiplying by `b` eliminates that needless overflow whenever the final result itself fits.

## Standalone Reference Implementation

### C++

```cpp
#include <limits>
#include <optional>

unsigned long long gcd_u64(unsigned long long a, unsigned long long b) {
    while (b != 0) {
        unsigned long long r = a % b;
        a = b;
        b = r;
    }
    return a;
}

// Returns lcm(|a|, |b|), or std::nullopt if the exact result overflows uint64_t.
std::optional<unsigned long long> compute_lcm(long long a, long long b) {
    if (a == 0 || b == 0) {
        return 0ULL;
    }
    unsigned long long x = a < 0 ? 0ULL - static_cast<unsigned long long>(a) : static_cast<unsigned long long>(a);
    unsigned long long y = b < 0 ? 0ULL - static_cast<unsigned long long>(b) : static_cast<unsigned long long>(b);
    unsigned long long part = x / gcd_u64(x, y);
    if (part > std::numeric_limits<unsigned long long>::max() / y) {
        return std::nullopt;
    }
    return part * y;
}
```

## Complexity Intuition

| Operation | Time | Extra Space | Why |
| --- | --- | --- | --- |
| `compute_lcm` | $O(\log(\min(|a|, |b|)))$ | $O(1)$ | Dominated by one Euclidean GCD call. |

## Common Beginner Pitfalls

- Dividing by `gcd(0, 0) == 0` when forgetting the `a == 0 || b == 0` guard.
- Computing `a * b` before dividing by `gcd(a, b)` in C++/Java.
- Assuming `lcm(a, b, c)` equals `(a * b * c) / gcd(a, b, c)` — **FALSE**! Always fold pairwise: `lcm(lcm(a, b), c)`.

## Quick Self-Check

<details><summary>1. Does `lcm(4, 6, 8)` equal `(4 * 6 * 8) / gcd(4, 6, 8)`?</summary>
No! `(192) / 2 = 96`, whereas the true `lcm(4, 6, 8)` is **`24`** (`lcm(lcm(4, 6), 8) = lcm(12, 8) = 24`).
</details>

<details><summary>2. Why do we check `part > MAX / y` before computing `part * y` in C++?</summary>
Checking the quotient before multiplying detects overflow cleanly without triggering wrap-around.
</details>
