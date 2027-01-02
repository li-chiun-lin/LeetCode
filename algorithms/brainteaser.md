---
title: Brainteaser
---

## Everyday Observation & Mental Model

A classroom switch flips exactly two lamps at once. Can you turn every lamp off? Look for an **invariant**, a property that survives every move. Here it is parity, meaning whether the number of lit lamps is even or odd.

## Before You Start

No prior algorithm is needed. Assume you may choose any two distinct lamps. Write 1 for lit and 0 for dark.

## Worked Trace

Start with 1, 0, 1, 1. Three are lit. Flip the first and third lamps to get 0, 0, 0, 1.

A pair of dark lamps adds two lights, a mixed pair adds zero, and a lit pair removes two. An odd count stays odd, so zero is unreachable. Conversely, for an even count, repeatedly flip two lit lamps. This construction proves every even count works.

```mermaid
flowchart LR
A[Three lit] -->|Flip two lit| B[One lit]
B -->|Flip two dark| A
B -->|Flip mixed pair| B
```

## Counterexample: When It Breaks

Suppose only adjacent lamps may flip and a divider separates two rows. One lit lamp in each row gives an even total, yet each row keeps its own odd parity. The global test alone no longer suffices.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <stdexcept>
#include <vector>

bool can_clear(const std::vector<int>& lamps) {
    bool odd = false;
    for (int x : lamps) {
        if (x != 0 && x != 1) throw std::invalid_argument("expected a bit");
        if (x == 1) odd = !odd;
    }
    return !odd;
}

int main() {
    std::cout << std::boolalpha << can_clear({1,0,1,1});
}
```

## Complexity Intuition

| Language | Time | Extra space |
| --- | --- | --- |
| C++ | O(n) | O(1) |

One Boolean tracks parity across n lamps. An empty room is already dark.

## Common Beginner Pitfalls

- A flip can leave the count unchanged.
- Ruling out odd counts proves only half the claim. Explain how to clear every even count too.

## Quick Self-Check

<details><summary>Can a single lit lamp be cleared with spare dark lamps?</summary>

No. Extra dark lamps leave the count odd.

</details>

<details><summary>How many moves clear six lit lamps by pairing them?</summary>

Three moves, each removing two lights.

</details>
