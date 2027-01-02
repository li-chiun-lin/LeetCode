---
title: Bézout's Lemma
---

## Everyday Observation & Mental Model

Imagine having only two measuring jugs: a `6 L` jug and a `10 L` jug, with unlimited water to fill and dump. Which exact volumes can you eventually measure? Since both jugs are multiples of `gcd(6, 10) = 2`, you can measure **`2, 4, 6, 8, ...` liters** — and **never** `3 L` or `5 L`!

**Bézout's Lemma** states this exactly: for integers `a` and `b` (not both zero), the set of integers of the form `a*x + b*y` (for integers `x, y`) equals **all integer multiples of `gcd(a, b)`**.

## Before You Start

Read **Greatest Common Divisor** first. Pair with **Euclidean Algorithm** and **Extended Euclidean Algorithm** to actually compute `(x, y)`.

## Worked Trace

Check whether target `t` can be expressed as `6x + 10y`:
- `g = gcd(6, 10) = 2`.
- `t = 4`: `4 % 2 == 0` → **Yes!** (`6*(-1) + 10*(1) = 4`).
- `t = 7`: `7 % 2 == 1` → **No!** No integer `(x, y)` can ever reach `7`.

```mermaid
flowchart LR
    T["Linear combo a*x + b*y = t"] --> G["Compute g = gcd(a, b)"]
    G -->|"t % g == 0"| Y["Solution exists!"]
    G -->|"t % g != 0"| N["Impossible for all integers x, y"]
```

## Counterexample: When It Breaks

Asking for **non-negative** solutions `x >= 0, y >= 0` adds an extra constraint! For `a = 6, b = 10, t = 2`, `gcd(6, 10) = 2` divides `2`, so *integer* solutions exist (`6*2 + 10*(-1) = 2`), yet **zero non-negative** solutions exist because `2` is smaller than both `6` and `10`!

## Standalone Reference Implementation

### C++

```cpp
unsigned long long gcd_u64(unsigned long long a, unsigned long long b) {
    while (b != 0) {
        unsigned long long r = a % b;
        a = b;
        b = r;
    }
    return a;
}

// Returns true iff integers x, y exist satisfying a*x + b*y == target.
bool has_integer_linear_combination(long long a, long long b, long long target) {
    if (a == 0 && b == 0) {
        return target == 0;
    }
    unsigned long long ua = a < 0 ? 0ULL - static_cast<unsigned long long>(a) : static_cast<unsigned long long>(a);
    unsigned long long ub = b < 0 ? 0ULL - static_cast<unsigned long long>(b) : static_cast<unsigned long long>(b);
    unsigned long long ut = target < 0 ? 0ULL - static_cast<unsigned long long>(target) : static_cast<unsigned long long>(target);
    return (ut % gcd_u64(ua, ub)) == 0;
}
```

## Complexity Intuition

| Operation | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Feasibility check | $O(\log(\min(|a|, |b|)))$ | $O(1)$ | Single GCD call plus one modulo check. |

## Common Beginner Pitfalls

- Checking `a == 0 && b == 0` too late (modulo by `gcd(0, 0) == 0` crashes!).
- Confusing integer solutions (`x, y` may be negative) with non-negative counts (`x, y >= 0`).
- Assuming `g` must equal `1` — any target divisible by `g` works.

## Quick Self-Check

<details><summary>1. Which integers can be written as `15x + 21y` for integers `x, y`?</summary>
Since `gcd(15, 21) = 3`, precisely all multiples of `3` (`..., -6, -3, 0, 3, 6, ...`).
</details>

<details><summary>2. What if `a = 0, b = 0`, and `target = 0`?</summary>
Every pair `(x, y)` works (`0 + 0 = 0`), so it returns `true`; for any nonzero target, it returns `false`.
</details>
