---
title: Memory Layout, Call Stack & Integer Limits
---

## Everyday Observation & Mental Model

Think of your computer's memory like a workshop with two storage zones and fixed-size labeled bins:
- **Call stack:** a small, super-fast workbench holding active function calls and local variables. Stack too many trays (deep recursion or giant local arrays) and it tips over (**stack overflow**).
- **Heap:** a large warehouse (`std::vector`, `std::string`, dynamic nodes). Slower to allocate, plenty of room.
- **Fixed-width integer bins:** a 32-bit bin holds only ~4 billion values. Pour more into it and the counter breaks (**overflow** / **undefined behavior** for signed C++ ints!).

CPU **cache lines** also pull nearby bytes together in chunks (commonly 64 bytes), which is why scanning a side-by-side `std::vector` is often dramatically faster than chasing scattered heap pointers.

## Before You Start

Read **Array** and **Recursion** first. Keep these standard C++ sizes memorized:

| Type | Width | Safe range | Common trap |
| --- | --- | --- | --- |
| `int` (signed 32-bit) | `4 bytes` | `-2,147,483,648` to `2,147,483,647` (`~2.1 × 10⁹`) | Multiplying two `10⁵` values overflows `int` |
| `long long` (signed 64-bit) | `8 bytes` | `≈ -9.22 × 10¹⁸` to `9.22 × 10¹⁸` | Adding two `5 × 10¹⁸` values overflows |
| `std::size_t` (unsigned) | `8 bytes` (64-bit) | `0` to `≈ 1.84 × 10¹⁹` | Subtracting `1` from `0` wraps to `SIZE_MAX`! |
| `double` (IEEE-754) | `8 bytes` | Exact integers up to `2⁵³` (`≈ 9 × 10¹⁵`) | `0.1 + 0.2` does not equal `0.3` exactly! |

## Worked Trace

Trace three classic bugs on small values:
1. **Midpoint overflow:** `lo = 2,000,000,000`, `hi = 2,000,000,010` in signed 32-bit `int`. Writing `(lo + hi) / 2` computes `4,000,000,010` first — **overflows `int`**! Writing `lo + (hi - lo) / 2` computes `hi - lo = 10`, halves to `5`, adds to `lo` → exact `2,000,000,005`.
2. **Unsigned underflow:** `std::vector<int> v;` has `v.size() == 0`. Writing `for (std::size_t i = 0; i < v.size() - 1; ++i)` computes `0u - 1u = 18,446,744,073,709,551,615` and crashes out of bounds!
3. **Floating-point rounding:** binary floating point cannot represent `0.1` or `0.2` exactly, so `0.1 + 0.2 == 0.3` evaluates to `false` (`0.30000000000000004`).

```mermaid
flowchart LR
    S["Call Stack (small, fast, LIFO frames)"] --- C["Cache-friendly Vector (contiguous heap)"]
    C --- P["Pointer Nodes (scattered heap jumps)"]
```

## Counterexample: When It Breaks

Writing `long long total = a * b;` when `a = 100,000` and `b = 100,000` are both `int` still **overflows in 32-bit `int` *before* assigning to `long long`!** Always widen an operand *first*: `static_cast<long long>(a) * b`.

Similarly, comparing two computed `double` prices with `x == y` fails after repeated additions of `0.1`; store cents as exact integers (or compare `std::abs(x - y) <= eps` when floats are genuinely required).

## Standalone Reference Implementation

### C++

```cpp
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <iostream>
#include <limits>
#include <vector>

// Overflow-safe midpoint between lo and hi (requires lo <= hi and hi - lo <= INT_MAX;
// for arbitrary opposite-sign ints, widen: lo + (static_cast<long long>(hi) - lo) / 2).
int safe_midpoint(int lo, int hi) {
    return lo + (hi - lo) / 2;
}

// Guarded widening multiplication: detects signed 64-bit overflow before multiplying.
bool safe_mul_ll(long long a, long long b, long long& out) {
    if (a == 0 || b == 0) {
        out = 0;
        return true;
    }
    if (a > 0 && b > 0 && a > std::numeric_limits<long long>::max() / b) return false;
    if (a > 0 && b < 0 && b < std::numeric_limits<long long>::min() / a) return false;
    if (a < 0 && b > 0 && a < std::numeric_limits<long long>::min() / b) return false;
    if (a < 0 && b < 0 && a < std::numeric_limits<long long>::max() / b) return false;
    out = a * b;
    return true;
}

int main() {
    std::cout << "safe_mid=" << safe_midpoint(2'000'000'000, 2'000'000'010) << '\n';

    long long prod = 0;
    std::cout << "1e5*1e5=" << (safe_mul_ll(100'000, 100'000, prod) ? prod : -1) << '\n';

    std::vector<int> empty;
    if (empty.size() >= 2) {
        std::cout << "Has neighbor pairs\n";
    } else {
        std::cout << "empty guarded (no size_t underflow)\n";
    }

    double sum = 0.1 + 0.2;
    std::cout << "0.1+0.2 == 0.3? " << std::boolalpha << (sum == 0.3)
              << " | within 1e-9? " << (std::fabs(sum - 0.3) < 1e-9) << '\n';
    return 0;
}
```

## Complexity Intuition

| Function | Time | Extra Space | Why |
| --- | --- | --- | --- |
| `safe_midpoint` / `safe_mul_ll` | `O(1)` | `O(1)` | Constant number of arithmetic checks and comparisons. |

## Common Beginner Pitfalls

- Writing `v.size() - 1` or `i - 1` on `std::size_t` without checking `v.size() >= 1` / `i >= 1`.
- Casting the *result* `static_cast<long long>(a * b)` instead of casting an *operand* `static_cast<long long>(a) * b`.
- Putting huge arrays like `int buf[5'000'000]` on the stack instead of `std::vector<int> buf(5'000'000)` (heap).
- Using `==` directly on `double` values computed from sums/divisions.

## Quick Self-Check

<details><summary>1. What happens in `long long p = a * b;` if `a = 50000` and `b = 50000` are 32-bit `int`s?</summary>

`a * b` (`2,500,000,000`) is evaluated as 32-bit signed `int` first and **overflows** (undefined behavior) before being converted to `long long`. Cast at least one operand to `long long` before multiplying.

</details>

<details><summary>2. Why does `for (std::size_t i = n; i-- > 0; )` safely count down from `n - 1` to `0`?</summary>

It tests `i > 0` *before* decrementing, so when `i` is `0` the loop exits immediately without entering the body on a wrapped `SIZE_MAX`.

</details>
