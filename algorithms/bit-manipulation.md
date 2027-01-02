---
title: Bit Manipulation
---

## Everyday Observation & Mental Model

Think of a row of tiny light switches on a wall panel. Each switch holds either **OFF (`0`)** or **ON (`1`)**. Computers store every integer in binary as a row of such switches, and bitwise operators flip, test, or combine all switches in a **single CPU instruction**:
- **AND (`&`):** `1` only if both switches are `1` (mask/test a bit).
- **OR (`|`):** `1` if either switch is `1` (set a bit).
- **XOR (`^`):** `1` if switches differ (toggle; `a ^ a == 0` and `a ^ 0 == a`).
- **Shifts (`<<`, `>>`):** slide switches left (multiply by `2`) or right (divide by `2` for non-negative values).

## Before You Start

No prior data structures are required. Understanding bit manipulation unlocks **Bitmask** subsets, **Binary Indexed Tree** jumps, and XOR invariants.

## Worked Trace

Count how many `1`-bits sit in `n = 13` (binary `1101`) using Brian Kernighan's trick `n = n & (n - 1)`, which clears the **lowest set bit** each step:

| Step | `n` (decimal) | `n` (binary) | `n - 1` (binary) | `n & (n - 1)` |
| --- | --- | --- | --- | --- |
| 1 | `13` | `1101` | `1100` | `1100` (`12`) |
| 2 | `12` | `1100` | `1011` | `1000` (`8`) |
| 3 | `8` | `1000` | `0111` | `0000` (`0`) |

```mermaid
flowchart LR
    B1["1101 (13)"] --> B2["1100 (12)"] --> B3["1000 (8)"] --> B4["0000 (0) -> 3 set bits"]
```

Total loop iterations: **`3`** (equal to the number of `1`-bits, not the total bit width!).

## Counterexample: When It Breaks

Two classic traps:
1. **Operator precedence:** in C++, `==` binds tighter than `&`! Writing `x & 1 == 0` parses as `x & (1 == 0)` → always `0`! Always write **`(x & 1) == 0`**.
2. **Signed right-shift / overflow:** shifting `1 << 31` into the sign bit of a 32-bit signed `int` is undefined behavior in C++; use unsigned `1ULL << k`!

## Standalone Reference Implementation

### C++

```cpp
#include <cstdint>

int count_set_bits(std::uint64_t n) {
    int count = 0;
    while (n != 0) {
        n &= (n - 1); // clears lowest set bit
        ++count;
    }
    return count;
}

bool is_power_of_two(long long n) {
    if (n <= 0) {
        return false;
    }
    std::uint64_t un = static_cast<std::uint64_t>(n);
    return (un & (un - 1)) == 0;
}
```

## Complexity Intuition

| Operation (`w` = bit width, `k` = number of `1`-bits) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| `count_set_bits` | $O(k) \le O(w)$ | $O(1)$ | Each iteration removes one `1`-bit directly. |
| `is_power_of_two` | $O(1)$ | $O(1)$ | Single bitwise test after checking `n > 0`. |

## Common Beginner Pitfalls

- Missing parentheses around `(x & mask) == 0`.
- Forgetting `n > 0` in `is_power_of_two` (`0 & -1 == 0`, yet `0` is **not** a power of two!).
- Writing `1 << k` as signed 32-bit `int` in C++ when `k >= 31` (use `1ULL << k`).

## Quick Self-Check

<details><summary>1. Why does `n & (n - 1)` equal `0` precisely for powers of two when `n > 0`?</summary>
A positive power of two has **exactly one** `1`-bit in binary; subtracting `1` flips that bit to `0` and all lower bits to `1`, leaving zero overlapping `1`-bits with `n`.
</details>

<details><summary>2. Why is `(x & 1) == 0` written with parentheses?</summary>
Because `==` has higher precedence than `&` in C++, so `x & 1 == 0` evaluates `1 == 0` first.
</details>
