---
title: Sprague–Grundy Theorem
---

## Everyday Observation & Mental Model

A craft table has several ribbon rolls. Each turn you shorten exactly one roll by one or two units. No legal move means you lose. The **Sprague–Grundy theorem** lets you replace each roll with an equivalent Nim heap, even though the actual moves are restricted.

## Before You Start

Review **Impartial Game** and **Nim Game**. Use finite impartial games with normal play, no chance and full information. Components must be independent. Moving in one leaves the others unchanged.

A **Grundy number** is the smallest nonnegative integer missing from the numbers of all legal next states. This operation is called mex, short for minimum excluded value.

## Worked Trace

| Length | Reachable Grundy numbers | mex |
| --- | --- | --- |
| 0 | None | 0 |
| 1 | 0 | 1 |
| 2 | 1, 0 | 2 |
| 3 | 2, 1 | 0 |
| 4 | 0, 2 | 1 |
| 5 | 1, 0 | 2 |

For lengths 4 and 5, combine the table entries with bitwise XOR. The result is 1 XOR 2 = 3, a win. Shorten the second roll to 4, leaving 1 XOR 1 = 0.

Why does Nim reasoning transfer? A state numbered g can reach every smaller number and cannot reach g itself, by mex. Thus a move always disturbs zero XOR, and the smaller heap value needed to restore zero XOR is always reachable.

```mermaid
flowchart LR
A[Length 5: value 2] --> B[Length 4: value 1]
A --> C[Length 3: value 0]
B --> C
B --> D[Length 2: value 2]
```

## Counterexample: When It Breaks

If a move may shorten both rolls together, two rolls of length one can disappear in a single winning move. Combining them separately predicts 1 XOR 1 = 0 because it misses the joint move.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <vector>

int value(const std::vector<int>& rolls) {
    int longest = 0;
    for (int x : rolls) {
        if (x < 0) throw std::invalid_argument("negative length");
        longest = std::max(longest, x);
    }
    std::vector<int> g(static_cast<std::size_t>(longest) + 1, 0);
    for (std::size_t i = 1; i < g.size(); ++i) {
        bool seen[3] = {};
        seen[g[i - 1]] = true;
        if (i >= 2) seen[g[i - 2]] = true;
        // At most two marked values, so one of 0, 1, 2 is missing.
        while (seen[g[i]]) ++g[i];
    }
    int result = 0;
    for (int x : rolls) result ^= g[x];
    return result;
}

int main() {
    std::cout << value({4,5});
}
```

## Complexity Intuition

| Language | Time | Extra space |
| --- | --- | --- |
| C++ | O(n + m) | O(m + 1) |

For a list of n rolls with maximum length m, build one shared table. Each entry checks at most two destinations. Empty input returns zero.

## Common Beginner Pitfalls

- Use the Grundy numbers in the XOR. A length of three already has value zero.
- A win or loss flag alone discards the distinction between values one and two.

## Quick Self-Check

<details><summary>What is the mex of 0 and 2?</summary>

One, the first missing nonnegative integer.

</details>

<details><summary>Are rolls of lengths one and four winning together?</summary>

No. Both have value one, so their XOR is zero.

</details>
