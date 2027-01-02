---
title: Randomized
---

## Everyday Observation & Mental Model

A librarian wants a fresh order for three reading cards. A randomized algorithm uses random choices during execution. The Fisher–Yates shuffle makes each possible ordering equally likely by filling one final slot at a time.

## Before You Start

Review **Probability and Statistics**. Assume each draw is uniform over its current range and independent of earlier draws. Indices start at zero.

## Worked Trace

Start with A, B, C. Here is one possible run.

| Active length | Drawn index | After swapping with last active slot |
| --- | --- | --- |
| 3 | 0 | C, B, A |
| 2 | 1 | C, B, A |

A is fixed first. B then stays in place. C is forced. Each target order needs exactly one sequence of draws, with probability (1/3)(1/2) = 1/6.

```mermaid
flowchart LR
A[Three candidates] -->|Choose A| B[Two candidates]
B -->|Choose B| C[Only C remains]
```

## Counterexample: When It Breaks

Swapping each of three positions with a random position from the entire list gives 27 equally likely draw sequences. Six orders cannot share 27 sequences equally, so this tempting shuffle is biased.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <iostream>
#include <random>
#include <vector>

void mix(std::vector<char>& cards, std::mt19937& rng) {
    for (auto n = cards.size(); n > 1; --n) {
        std::uniform_int_distribution<std::size_t> draw(0, n - 1);
        std::swap(cards[n - 1], cards[draw(rng)]);
    }
}

int main() {
    std::mt19937 rng(std::random_device{}());
    std::vector<char> cards{'A','B','C'};
    mix(cards, rng);
    for (char c : cards) std::cout << c;
}
```

## Complexity Intuition

| Language | Time | Extra space |
| --- | --- | --- |
| C++ | Expected O(n) | O(1) |

For n cards there are at most n − 1 swaps when n is positive. Each bounded draw takes expected constant time. The shuffle edits the list in place and the generator has fixed state.

## Common Beginner Pitfalls

- Allow a card to swap with itself.
- Leave the fixed suffix alone. Empty and single-card lists need no draws.

## Quick Self-Check

<details><summary>Can a fair shuffle leave three cards unchanged?</summary>

Yes, with probability 1/6 for distinct cards.

</details>

<details><summary>Why stop at one candidate?</summary>

The last slot has only one possible occupant.

</details>
