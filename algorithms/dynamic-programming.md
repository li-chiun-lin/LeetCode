---
title: Dynamic Programming
---

## Everyday Observation & Mental Model

Imagine writing down the subtotal of each page in a thick ledger so that whenever you need the total again, you glance at the written note instead of re-adding the entire page from scratch.

**Dynamic Programming (DP)** applies that exact habit whenever a task exhibits:
1. **Overlapping subproblems:** naive recursion asks for the **exact same** smaller input repeatedly.
2. **Composable sub-answers:**
   - For **optimization** tasks (best/min/max), this is called **optimal substructure** (the best answer for a large input builds from best answers for smaller inputs).
   - For **counting** or **feasibility** (yes/no) tasks, no optimum is needed — you simply sum counts or combine booleans from smaller inputs.

Instead of recomputing, DP saves each sub-answer once — either top-down (**Memoization**, caching recursive calls) or bottom-up (**tabulation**, filling a table from tiny cases upward).

## Before You Start

Read **Recursion** first so defining a task in terms of smaller versions of itself already feels natural.

## Worked Trace

**Original example — Ribbon cutting revenue (classic textbook model):** You have a decorative fabric ribbon of length `n` meters and a price chart for fixed piece lengths:

| Piece length `len` | `1` | `2` | `3` | `4` |
| --- | --- | --- | --- | --- |
| Selling price | `2` | `5` | `7` | `9` |

What is the maximum total price you can earn by cutting a ribbon of length `n = 5` into pieces from the chart (pieces may repeat)?

Let `dp[i]` = best revenue from a ribbon of length `i` (with base case `dp[0] = 0`). Try every possible *first piece* `len` fitting inside `i`:
$$dp[i] = \max_{\substack{1 \le len \le \min(i, L)}} \bigl(\text{price}[len] + dp[i - len]\bigr).$$

| Length `i` | Best candidate cut | `dp[i]` |
| --- | --- | --- |
| `0` | base case (empty ribbon) | `0` |
| `1` | `2 + dp[0] = 2` | `2` |
| `2` | `max(2 + dp[1]=4, 5 + dp[0]=5)` | `5` |
| `3` | `max(2 + dp[2]=7, 5 + dp[1]=7, 7 + dp[0]=7)` | `7` |
| `4` | `max(2 + dp[3]=9, 5 + dp[2]=10, 7 + dp[1]=9, 9 + dp[0]=9)` | `10` |
| `5` | `max(2 + dp[4]=12, 5 + dp[3]=12, 7 + dp[2]=12, 9 + dp[1]=11)` | `12` |

```mermaid
flowchart LR
    D0["dp[0]=0"] --> D1["dp[1]=2"] --> D2["dp[2]=5"] --> D3["dp[3]=7"] --> D4["dp[4]=10"] --> D5["dp[5]=12"]
    D2 -. "+price[3]=7" .-> D5
    D3 -. "+price[2]=5" .-> D5
```

Cutting length `5` into `2 + 3` earns `5 + 7 = 12` (beating keeping a length-`4` piece plus `1` = `11`). Notice how `dp[2]` and `dp[3]` are reused across multiple later lengths!

## Counterexample: When It Breaks

Suppose you try DP with a state that **forgets a crucial constraint** — for example, picking non-overlapping bookings when `dp[i]` tracks only the booking index without recording whether its end time conflicts with earlier picks. If hidden history changes future legal choices, the recurrence fails! Likewise, if subproblems **never overlap** (such as sorting two disjoint halves in **Merge Sort**), plain **Divide and Conquer** suffices without a DP table.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <cstddef>
#include <optional>
#include <vector>

// Returns maximum revenue for cutting a length-n ribbon using piece prices[1..L].
// Rejects negative n by returning std::nullopt.
std::optional<long long> max_ribbon_revenue(int n, const std::vector<int>& prices) {
    if (n < 0) {
        return std::nullopt;
    }
    std::vector<long long> dp(static_cast<std::size_t>(n) + 1, 0);
    for (int i = 1; i <= n; ++i) {
        long long best = dp[static_cast<std::size_t>(i)];
        std::size_t max_cut = std::min(static_cast<std::size_t>(i), prices.size());
        for (std::size_t cut = 1; cut <= max_cut; ++cut) {
            best = std::max(best, static_cast<long long>(prices[cut - 1]) + dp[static_cast<std::size_t>(i) - cut]);
        }
        dp[static_cast<std::size_t>(i)] = best;
    }
    return dp[static_cast<std::size_t>(n)];
}
```

## Complexity Intuition

| Approach (length `n`, `L` piece sizes) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Naive recursion | Exponential in $n$ | $O(n)$ stack | Recomputes identical smaller lengths repeatedly. |
| Bottom-up table | $O(n \cdot L)$ | $O(n)$ | Computes `n` states, checking up to `L` candidate cuts per state. |

In general, DP runtime is the **sum of work over all states**:
$$\text{Time} = \sum_{s} \bigl(\text{transitions checked from } s \times \text{cost per transition}\bigr).$$
That is often estimated as `(number of distinct states) × (average transitions examined per state × cost per transition)` — forgetting the branching factor (e.g., checking `n` candidates per state) underestimates $O(n^2)$ DP as $O(n)$!

## Common Beginner Pitfalls

- Starting to write loops before clearly stating **(a) what `dp[state]` means in words**, **(b) the base cases**, and **(c) the transition order**.
- Filling the table in the wrong order so a transition reads a cell that has not been computed yet.
- Ignoring negative or out-of-domain inputs (like `n < 0`) or assuming every DP has a single $O(1)$ transition per state.

## Quick Self-Check

<details><summary>1. What distinguishes DP from plain Divide and Conquer?</summary>
Both combine solutions to smaller subproblems, while DP pays off specifically when **subproblems overlap** (saving each sub-answer once eliminates repeated work).
</details>

<details><summary>2. Does a DP problem always require maximizing or minimizing a value?</summary>
No — **counting** DP (summing valid ways) and **feasibility** DP (combining true/false states) also rely on overlapping subproblems and clean state definitions.
</details>
