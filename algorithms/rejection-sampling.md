---
title: Rejection Sampling
---

## Everyday Observation & Mental Model

A café has a fair six-sided die and four prize baskets. Roll until the result is between 1 and 4. **Rejection sampling** draws a candidate from an easy distribution and sometimes discards it to obtain the desired distribution.

## Before You Start

Review **Probability and Statistics** and **Randomized**. Each roll must be fresh and independent. Here the target is uniform over a nonempty subset of the die faces.

## Worked Trace

Roll 6, then 5, then 3. Discard the first two rolls and award basket 3. Each attempt succeeds with probability 4/6. Among accepted rolls each particular basket has probability (1/6)/(4/6) = 1/4.

If E is the expected roll count, spending one roll and restarting on failure gives E = 1 + (2/6)E. Thus E = 3/2.

```mermaid
flowchart LR
A[Roll] --> B{At most four?}
B -->|Yes| C[Return face]
B -->|No| A
```

## Counterexample: When It Breaks

Mapping faces cyclically to baskets gives 1, 2, 3, 4, 1, 2. The first two baskets each get twice the chance of the others.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <random>
#include <stdexcept>

int basket(int sides, int count, std::mt19937& rng) {
    if (count <= 0 || count > sides)
        throw std::invalid_argument("invalid basket count or die");
    std::uniform_int_distribution<int> roll(1, sides);
    while (true) {
        int face = roll(rng);
        if (face <= count) return face;
    }
}

int main() {
    std::mt19937 rng(std::random_device{}());
    std::cout << basket(6, 4, rng);
}
```

## Complexity Intuition

| Language | Time | Extra space |
| --- | --- | --- |
| C++ | Expected O(s / k) | O(1) |

With s faces and k baskets, success probability k/s gives s/k expected constant-cost rolls. There is no finite worst-case roll limit. Only the current face is needed.

## Common Beginner Pitfalls

- A zero basket count would cause endless retries.
- A loaded die may give unequal probabilities even among accepted faces.

## Quick Self-Check

<details><summary>How many rolls on average for three baskets and six faces?</summary>

Two, because half the faces qualify.

</details>

<details><summary>Can we return basket 1 after ten failures?</summary>

That adds extra probability to basket 1. Keep retrying to preserve fairness.

</details>
