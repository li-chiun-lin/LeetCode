---
title: Reservoir Sampling
---

## Everyday Observation & Mental Model

A radio host wants two callers for a quiz. Calls arrive one at a time and the final count is unknown. A **reservoir** is a small list of current picks. Update it so every equally sized subset of callers seen so far has the same chance.

## Before You Start

Review **Randomized**, **Probability and Statistics** and **Data Stream**. A stream supplies items in order, possibly only once. Sample positions without replacement, so even identical names represent distinct calls.

## Worked Trace

Keep the first k = 2 callers. For caller i, counting from one, draw a slot uniformly from 1 through i. Replace that slot if it belongs to the reservoir.

| Caller | Draw | Reservoir |
| --- | --- | --- |
| A | Fill | A |
| B | Fill | A, B |
| C | 2 | A, C |
| D | 3 | A, C |

D enters with probability 2/4. A survives both draws with probability (2/3)(3/4) = 1/2.

Why are whole subsets fair? Assume the previous subsets were equally likely. Each subset excluding the newcomer survives with the same probability. For any target containing the newcomer, the old subset could have held any of the i − k outsiders in its place. Each such predecessor has one winning draw out of i. Thus both types get the same multiplier (i − k)/i on the previous subset probability.

```mermaid
flowchart LR
A[Read next caller] --> B{Space left?}
B -->|Yes| C[Append]
B -->|No| D[Draw slot]
D --> E[Replace or skip]
```

## Counterexample: When It Breaks

Always replacing a random stored caller guarantees the final caller a place. With four callers and two slots the final caller should enter only half the time.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <limits>
#include <random>
#include <stdexcept>
#include <vector>

std::vector<char> sample(std::istream& input, int k, std::mt19937& rng) {
    if (k < 0) throw std::invalid_argument("negative capacity");
    std::vector<char> picks;
    if (k == 0) return picks;
    std::size_t seen = 0;
    char item;
    while (input >> item) {
        if (seen == std::numeric_limits<std::size_t>::max())
            throw std::overflow_error("stream too long");
        ++seen;
        if (picks.size() < static_cast<std::size_t>(k)) {
            picks.push_back(item);
        } else {
            std::uniform_int_distribution<std::size_t> draw(1, seen);
            auto slot = draw(rng);
            if (slot <= picks.size()) picks[slot - 1] = item;
        }
    }
    return picks;
}

int main() {
    std::mt19937 rng(std::random_device{}());
    for (char c : sample(std::cin, 2, rng)) std::cout << c;
}
```

## Complexity Intuition

| Language | Time | Extra space |
| --- | --- | --- |
| C++ | Expected O(n) | O(1 + min(n, k)) |

For positive k, each of n items takes expected constant work. Storage includes the returned picks. Zero capacity returns immediately. For the C++ example supply ABCD followed by end of input. Whitespace is skipped.

## Common Beginner Pitfalls

- Draw over all items seen, including the new one.
- A uniform subset need not be in random order.

## Quick Self-Check

<details><summary>What if only one caller arrives for two places?</summary>

Keep that caller. An empty stream returns an empty list.

</details>

<details><summary>With three places, how likely is caller ten to enter?</summary>

Three out of ten draws identify stored slots.

</details>
