---
title: Boyer–Moore Majority Vote Algorithm
---

## Everyday Observation & Mental Model

Imagine a room full of voters holding colored cards. Whenever two people hold **different** colors, they pair up and leave the room together. If one color genuinely holds **strictly more than half** of all cards (`> n / 2`), that color cannot be completely eliminated — at least one card of that color must remain standing!

The **Boyer–Moore Majority Vote Algorithm** simulates that exact cancellation using just two variables: a current `candidate` and its net `votes` count.

## Before You Start

Read **Array** and **Counting** first. A hash map counts every color in $O(n)$ space; Boyer–Moore finds a strict majority candidate in **$O(1)$ extra space**!

## Worked Trace

Scan ballot cards `["B", "A", "B", "C", "B", "B", "A"]` (`n = 7`, strict majority means `> 3`, so at least `4` votes):

| Card | Before (`cand`, `votes`) | Action | After (`cand`, `votes`) |
| --- | --- | --- | --- |
| `"B"` | `(-, 0)` | Adopt `"B"` | `("B", 1)` |
| `"A"` | `("B", 1)` | Cancel pair | `("B", 0)` |
| `"B"` | `("B", 0)` | Adopt `"B"` | `("B", 1)` |
| `"C"` | `("B", 1)` | Cancel pair | `("B", 0)` |
| `"B"` | `("B", 0)` | Adopt `"B"` | `("B", 1)` |
| `"B"` | `("B", 1)` | Reinforce | `("B", 2)` |
| `"A"` | `("B", 2)` | Cancel pair | `("B", 1)` |

```mermaid
flowchart LR
    P1["Pass 1: Pair cancellation -> candidate 'B'"] --> P2["Pass 2: Count 'B' = 4 > 7/2 -> Confirmed!"]
```

Second pass confirms `"B"` appears `4` times (`4 > 7 // 2 = 3`).

## Counterexample: When It Breaks

Skipping the **verification pass** fails whenever **no** strict majority exists! On `["A", "B", "C"]`, `"C"` survives Pass 1 with `votes = 1` even though it holds only `1/3` of the votes. Always run Pass 2 unless the input is mathematically guaranteed to contain a strict majority.

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <optional>
#include <vector>

// Returns the value appearing strictly more than n / 2 times, or std::nullopt if none exists.
std::optional<int> strict_majority_vote(const std::vector<int>& ballots) {
    if (ballots.empty()) {
        return std::nullopt;
    }
    int candidate = ballots[0];
    std::size_t votes = 1;
    for (std::size_t i = 1; i < ballots.size(); ++i) {
        if (votes == 0) {
            candidate = ballots[i];
            votes = 1;
        } else if (ballots[i] == candidate) {
            ++votes;
        } else {
            --votes;
        }
    }
    std::size_t actual = 0;
    for (int value : ballots) {
        if (value == candidate) {
            ++actual;
        }
    }
    return actual > ballots.size() / 2 ? std::optional<int>(candidate) : std::nullopt;
}
```

## Complexity Intuition

| Pass | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Pass 1 (cancellation) + Pass 2 (verify) | $O(n)$ | $O(1)$ | Two sequential linear scans using only 3 scalar variables. |

## Common Beginner Pitfalls

- Returning `candidate` directly without Pass 2 when a strict majority is not guaranteed.
- Checking `actual >= n / 2` instead of strictly `actual > n / 2` (for `n = 4`, a `2–2` tie is **not** a strict majority!).
- Assuming `votes` at the end of Pass 1 equals the candidate's true frequency (it is only the uncancelled surplus).

## Quick Self-Check

<details><summary>1. Why must Pass 2 count the survivor when a majority is not guaranteed?</summary>
Because Pass 1 only proves "if a strict majority exists, it must be `candidate`." When ballots split evenly or across three candidates, a non-majority item still survives Pass 1.
</details>

<details><summary>2. What does `strict_majority_vote([5, 5, 8, 8])` return?</summary>
`None` / `std::nullopt`, because `2` is not strictly greater than `4 // 2 = 2`.
</details>
