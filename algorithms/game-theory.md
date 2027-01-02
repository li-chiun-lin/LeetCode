---
title: Game Theory
---

## Everyday Observation & Mental Model

Two stallholders share a market table. Ana can settle immediately or let Bo choose a display. Game theory studies how each person's best action depends on the choices others can make. A **payoff** is the score a player wants to maximize.

## Before You Start

Review **Recursion**. Think of each decision as a smaller game. Both players see all earlier moves, know the scores and prefer larger personal scores. Each pair lists Ana first and Bo second.

## Worked Trace

1. Settling gives (3, 2).
2. If Ana delegates, Bo can choose flowers (6, 1) or fruit (2, 5). Bo prefers fruit because 5 exceeds 1.
3. Ana anticipates fruit. She compares her 3 from settling with her 2 from fruit and settles.

This is **backward induction**, solving later decisions first. The code keeps the earlier listed option on a tie.

```mermaid
flowchart LR
A[Ana] -->|Settle| S["3, 2"]
A -->|Delegate| B[Bo]
B -->|Flowers| F["6, 1"]
B -->|Fruit| T["2, 5"]
```

## Counterexample: When It Breaks

If fruit pays (2, 1), Bo is indifferent. Flowers would make Ana delegate, while fruit would make her settle. A unique prediction now requires a tie rule.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>

struct Payoff { int ana, bo; };

Payoff outcome(Payoff settle, Payoff flowers, Payoff fruit) {
    Payoff reply = flowers.bo >= fruit.bo ? flowers : fruit;
    return settle.ana >= reply.ana ? settle : reply;
}

int main() {
    auto p = outcome({3,2}, {6,1}, {2,5});
    std::cout << p.ana << ' ' << p.bo;
}
```

## Complexity Intuition

| Language | Time | Extra space |
| --- | --- | --- |
| C++ | O(1) | O(1) |

This fixed game needs two comparisons and one temporary pair. Larger decision trees require examining more choices.

## Common Beginner Pitfalls

- Keep both scores when passing a result back.
- Bo maximizes his own score. He may happily help Ana too.

## Quick Self-Check

<details><summary>What if fruit pays (4, 5)?</summary>

Bo still picks fruit and Ana delegates because 4 exceeds 3.

</details>

<details><summary>Why keep the flowers branch in the analysis?</summary>

Bo must compare both options even if Ana ultimately settles.

</details>
