---
title: Inclusion-Exclusion Principle
---

## Everyday Observation & Mental Model

Imagine counting how many students play **soccer** (`18`) OR **chess** (`12`). If `5` students play **both**, simply adding `18 + 12 = 30` counts those `5` students **twice** — so you subtract `5` to get `25`!

With three clubs (`A, B, C`), subtracting pairwise overlaps over-subtracts students in **all three**, so you add `|A ∩ B ∩ C|` back! The **Inclusion-Exclusion Principle** generalizes this alternating sign sum to any number of sets:
$$\Bigl|\bigcup_{i=1}^{m} A_i\Bigr| = \sum |A_i| - \sum_{i<j} |A_i \cap A_j| + \sum_{i<j<k} |A_i \cap A_j \cap A_k| - \dots$$

## Before You Start

Read **Combinatorics** first. When looping over all non-empty subsets of `m` divisibility rules or constraints, **Bitmask** makes iterating cleanly effortless!

## Worked Trace

Count integers in `[1, 30]` divisible by **at least one** of `{2, 3, 5}`:
- Singles: `30//2 = 15`, `30//3 = 10`, `30//5 = 6` → `+31`
- Pairs (`lcm`): `30//6 = 5`, `30//10 = 3`, `30//15 = 2` → `-10`
- Triple (`lcm=30`): `30//30 = 1` → `+1`
- Total: `31 - 10 + 1 = 22`!

```mermaid
flowchart LR
    S1["+ Singles (15+10+6 = 31)"] --> S2["- Pairs (5+3+2 = 10)"] --> S3["+ Triple (1)"] --> R["Total = 22"]
```

## Counterexample: When It Breaks

Using `a * b` instead of **`lcm(a, b)`** for overlaps fails the moment two divisors share a factor! For `{4, 6}` inside `[1, 24]`: `lcm(4, 6) = 12` gives `2` multiples (`12, 24`), whereas `4 * 6 = 24` gives only `1`, wrongly returning `6 + 4 - 1 = 9` instead of **`8`**!

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <numeric>
#include <vector>

// Counts integers in [1, limit] divisible by at least one positive divisor in divisors.
// Intended for small divisor lists (<= 20 entries).
long long count_multiples_up_to(long long limit, const std::vector<long long>& divisors) {
    if (limit <= 0 || divisors.empty() || divisors.size() > 20) {
        return 0;
    }
    std::size_t m = divisors.size();
    long long total = 0;
    std::size_t total_masks = std::size_t{1} << m;

    for (std::size_t mask = 1; mask < total_masks; ++mask) {
        long long curr_lcm = 1;
        int bits = 0;
        bool exceeds = false;
        for (std::size_t i = 0; i < m; ++i) {
            if (!((mask >> i) & std::size_t{1})) continue;
            long long d = divisors[i];
            if (d <= 0) {
                exceeds = true;
                break;
            }
            ++bits;
            long long g = std::gcd(curr_lcm, d);
            long long step = d / g;
            if (step > limit / curr_lcm) {
                exceeds = true;
                break;
            }
            curr_lcm *= step;
        }
        if (exceeds) continue;
        long long cnt = limit / curr_lcm;
        total += (bits % 2 == 1) ? cnt : -cnt;
    }
    return total;
}
```

## Complexity Intuition

| Measure (`m` sets/divisors) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Full subset alternating sum | $O(m \cdot 2^m)$ | $O(1)$ | Inspects every non-empty subset mask. |

## Common Beginner Pitfalls

- Multiplying divisors instead of taking `lcm` (breaks whenever divisors share a factor).
- Forgetting `step > limit / curr_lcm` overflow guard in C++ before computing `curr_lcm *= step`.
- Wrong sign parity: odd subset sizes **add**, even subset sizes **subtract**.

## Quick Self-Check

<details><summary>1. Why do odd-sized subsets add and even-sized subsets subtract?</summary>
An element belonging to `r` sets is counted $\binom{r}{1} - \binom{r}{2} + \binom{r}{3} - \dots = 1 - (1 - 1)^r = 1$ time total!
</details>

<details><summary>2. Why do we bail out early once `curr_lcm > limit`?</summary>
Zero integers in `[1, limit]` are divisible by a number larger than `limit`, saving work and preventing integer overflow.
</details>
