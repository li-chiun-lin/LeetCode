---
title: Combinatorics
---

## Everyday Observation & Mental Model

Imagine choosing `2` ice-cream scoops from `5` flavors (`vanilla, mango, mint, cocoa, berry`). If order matters (top scoop vs. bottom scoop), you have `5 × 4 = 20` **permutations**. If order does not matter (two scoops in a cup), each pair was counted `2! = 2` times, leaving `20 / 2 = 10` **combinations**, written $\binom{5}{2} = 10$.

**Combinatorics** counts structured arrangements and selections mathematically — saving you from enumerating billions of cases one by one!

## Before You Start

Read **Math** and **Counting** first. **Inclusion-Exclusion Principle** and **Pigeonhole Principle** extend combinatorics to overlapping sets and existence proofs.

## Worked Trace

Build **Pascal's Triangle** rows `0..4` using $\binom{n}{k} = \binom{n - 1}{k - 1} + \binom{n - 1}{k}$ (no division needed!):

| `n` | `k=0` | `k=1` | `k=2` | `k=3` | `k=4` |
| --- | --- | --- | --- | --- | --- |
| `0` | `1` | | | | |
| `1` | `1` | `1` | | | |
| `2` | `1` | `2` | `1` | | |
| `3` | `1` | `3` | `3` | `1` | |
| `4` | `1` | `4` | **`6`** | `4` | `1` |

```mermaid
flowchart TD
    A["C(3,1)=3"] --> C["C(4,2)=6"]
    B["C(3,2)=3"] --> C
```

Check: choosing `2` out of `4` items = `4! / (2! 2!) = 6`.

## Counterexample: When It Breaks

Computing $\binom{60}{30}$ by multiplying `60!` first in 64-bit C++ **immediately overflows** (`21! > 2^{64} - 1`), even though the final answer `118,264,581,564,861,424` fits comfortably inside `uint64_t`! Divide by `gcd` step by step, use Pascal's triangle (with mod), or compute factorials + modular inverses modulo a prime.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <cstdint>
#include <numeric>

// Exact binomial coefficient C(n, k) for inputs whose answer fits uint64_t
// (uses step-by-step gcd cancellation to avoid premature overflow).
std::uint64_t n_choose_k(unsigned int n, unsigned int k) {
    if (k > n) {
        return 0;
    }
    k = std::min(k, n - k);
    std::uint64_t result = 1;
    for (unsigned int i = 1; i <= k; ++i) {
        std::uint64_t num = static_cast<std::uint64_t>(n - k + i);
        std::uint64_t den = static_cast<std::uint64_t>(i);
        std::uint64_t g1 = std::gcd(num, den);
        num /= g1;
        den /= g1;
        std::uint64_t g2 = std::gcd(result, den);
        result /= g2;
        result *= num;
    }
    return result;
}
```

## Complexity Intuition

| Operation | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Single `n_choose_k(n, k)` | $O(\min(k, n - k))$ | $O(1)$ | Uses symmetry $\binom{n}{k} = \binom{n}{n - k}$. |
| Precomputed factorials mod prime `p` | $O(N)$ build, $O(1)$ query | $O(N)$ | Fast when answering many queries modulo a prime. |

## Common Beginner Pitfalls

- Confusing **permutations** (order matters) with **combinations** (order ignored).
- Computing `n!` directly before dividing in fixed-width integer languages.
- Forgetting `k > n` or `k < 0` returns `0` cleanly.

## Quick Self-Check

<details><summary>1. Why does replacing `k` with `min(k, n - k)` never change $\binom{n}{k}$?</summary>
Choosing `k` items to keep is identical to choosing the `n - k` items to leave behind, so both counts match while halving the worst-case loop count.
</details>

<details><summary>2. How many ways can `3` distinct books be placed in order vs. selected as an unordered bundle from `6` books?</summary>
Ordered (permutations): `6 × 5 × 4 = 120`. Unordered (combinations): `120 / 3! = 20`.
</details>
