---
title: Bitmask
---

## Everyday Observation & Mental Model

Imagine a restaurant order slip with 5 checkboxes: `[ ] Extra cheese`, `[ ] Olives`, `[ ] Peppers`, `[ ] Mushrooms`, `[ ] Basil`. Instead of storing a list of strings for every subset of toppings, you assign each topping one bit (`0..4`) inside a **single integer** — `1` means checked, `0` means unchecked!

A **bitmask** packs a small set of yes/no flags into an integer, making union (`a | b`), intersection (`a & b`), membership (`(mask >> i) & 1`), and flipping (`mask ^ (1 << i)`) run in **$O(1)$**!

## Before You Start

Read **Bit Manipulation** first. Bitmasks shine in **Enumeration** and **Dynamic Programming** over subsets when the universe size `n` is small (typically `n <= 20`).

## Worked Trace

Represent subsets of `["tea", "toast", "jam"]` (`n = 3` → `2^3 = 8` masks `0..7`):

| Mask (dec) | Binary (`bit2 bit1 bit0`) | Selected subset |
| --- | --- | --- |
| `0` | `000` | `{}` |
| `1` | `001` | `{tea}` |
| `5` | `101` | `{tea, jam}` |
| `7` | `111` | `{tea, toast, jam}` |

```mermaid
flowchart LR
    M1["mask 5 (101) = {tea, jam}"] -->|"| (1<<1)"| M2["mask 7 (111) = {tea, toast, jam}"]
    M2 -->|"^ (1<<0)"| M3["mask 6 (110) = {toast, jam}"]
```

## Counterexample: When It Breaks

Trying to enumerate all `1 << n` bitmasks for **`n = 40`** requires $2^{40} \approx 1.1 \times 10^{12}$ masks — utterly infeasible in time or memory! Bitmask subset DP is only practical up to roughly `n <= 20` (around a million states).

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <string>
#include <vector>

// Enumerates all 2^n subsets of items (restricted to n <= 20 to avoid blowup).
std::vector<std::vector<std::string>> enumerate_subsets(const std::vector<std::string>& items) {
    std::size_t n = items.size();
    if (n > 20) {
        return {};
    }
    std::size_t total_masks = std::size_t{1} << n;
    std::vector<std::vector<std::string>> result;
    result.reserve(total_masks);
    for (std::size_t mask = 0; mask < total_masks; ++mask) {
        std::vector<std::string> subset;
        for (std::size_t i = 0; i < n; ++i) {
            if ((mask >> i) & std::size_t{1}) {
                subset.push_back(items[i]);
            }
        }
        result.push_back(std::move(subset));
    }
    return result;
}
```

## Complexity Intuition

| Operation (`n` items) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Set add / remove / check / union | $O(1)$ | $O(1)$ | Single bitwise instruction on an integer. |
| Enumerate all subsets | $O(n \cdot 2^n)$ | $O(n \cdot 2^n)$ output | Visits `2^n` masks and inspects `n` bits per mask. |

## Common Beginner Pitfalls

- Forgetting that iterating `mask` from `0` to `(1 << n) - 1` naturally visits every **submask before its supersets** — super convenient for bitmask DP!
- Shifting a signed 32-bit `1` by `>= 31` in C++.
- Using `n` larger than ~`20` for full $2^n$ state tables.

## Quick Self-Check

<details><summary>1. Which bitwise expression checks whether item `i` is included in `mask`?</summary>
`((mask >> i) & 1) == 1` (or `mask & (1 << i)` using unsigned shift in C++).
</details>

<details><summary>2. Why does a simple loop `for mask in range(1 << n)` work nicely as a DP order for adding elements?</summary>
Adding an unused bit always strictly increases the integer value of `mask`, so every smaller subset `mask ^ (1 << i)` is guaranteed to be computed before `mask`.
</details>
