---
title: Probability and Statistics
---

## Everyday Observation & Mental Model

A delivery desk records parcel weights of 2, 3 and 7 kg. Statistics summarizes observations. Probability describes how likely outcomes are under a rule, such as picking one recorded parcel uniformly, meaning each has the same chance.

## Before You Start

Review **Math**, especially fractions. A distribution assigns probabilities to possible values. The expected value is the sum of each value times its probability. The sample mean is the arithmetic average of the observations.

## Worked Trace

Each parcel has probability 1/3. The expected weight is 2/3 + 3/3 + 7/3 = 4 kg. This equals the sample mean even though no parcel weighs 4 kg.

| Weight | Difference from 4 | Squared difference |
| --- | --- | --- |
| 2 | -2 | 4 |
| 3 | -1 | 1 |
| 7 | 3 | 9 |

The **variance** of this uniform distribution measures spread by averaging the squared differences. It is 14/3, about 4.67 square kilograms.

```mermaid
flowchart LR
A[Choose one parcel] -->|One third| B[2 kg]
A -->|One third| C[3 kg]
A -->|One third| D[7 kg]
```

## Counterexample: When It Breaks

If the heaviest parcel is twice as likely as each other parcel, the probabilities become 1/4, 1/4 and 1/2. The expectation becomes (2 + 3 + 14) / 4 = 4.75 kg. The simple average assumes equal weights.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <stdexcept>
#include <utility>
#include <vector>

std::pair<double, double> stats(const std::vector<int>& data) {
    if (data.empty()) throw std::invalid_argument("no observations");
    double total = 0;
    for (int x : data) total += x;
    double mean = total / data.size();
    double squares = 0;
    for (int x : data) {
        double d = x - mean;
        squares += d * d;
    }
    return {mean, squares / data.size()};
}

int main() {
    auto [mean, variance] = stats({2,3,7});
    std::cout << mean << ' ' << variance;
}
```

## Complexity Intuition

| Language | Time | Extra space |
| --- | --- | --- |
| C++ | O(n) | O(1) |

Two passes over n stored readings use running totals. Floating-point results may be rounded.

## Common Beginner Pitfalls

- Repeated values still represent separate parcels.
- Divide by n for this distribution. Dividing by n − 1 serves a different purpose when estimating population variance from independent samples.

## Quick Self-Check

<details><summary>What is the chance of picking a weight above 4 kg?</summary>

One in three, since only 7 qualifies.

</details>

<details><summary>What if every weight is 3 kg?</summary>

The mean is 3 and the variance is zero.

</details>
