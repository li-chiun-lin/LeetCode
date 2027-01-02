---
title: Nim Game
---

## Everyday Observation & Mental Model

Three trays hold buttons. On each turn, remove any positive number from exactly one tray. Taking the last button wins. In **Nim**, the winning test combines all tray sizes with XOR, a bit operation that records whether each binary column has an odd number of ones.

## Before You Start

Review **Bit Manipulation** and **Impartial Game**. Both players have the same options. The **nim-sum** is the XOR of all sizes. Equal numbers cancel because each of their bits occurs twice.

## Worked Trace

For trays of 2, 4 and 7 buttons, line up the binary digits.

| Quantity | Binary | Decimal |
| --- | --- | --- |
| First | 010 | 2 |
| Second | 100 | 4 |
| Third | 111 | 7 |
| XOR | 001 | 1 |

Reduce 7 to 7 XOR 1 = 6. The new XOR is 2 XOR 4 XOR 6 = 0.

Any move from zero XOR changes at least one bit column to odd. Conversely, for a nonzero nim-sum S, pick a tray x with a one at the highest set bit of S. Such a tray exists because that column is odd. Replacing x by x XOR S makes it smaller and cancels S. Repeating this strategy leaves the opponent the empty board.

```mermaid
flowchart LR
A[2, 4, 7] -->|Take one| B[2, 4, 6]
B -->|Opponent clears first tray| C[0, 4, 6]
C -->|Take two| D[0, 4, 4]
```

## Counterexample: When It Breaks

If taking the last button loses, a single tray of one has nonzero XOR yet forces a loss. The normal-play test relies on the empty board being losing for the next player.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <stdexcept>
#include <vector>

bool wins(const std::vector<int>& trays) {
    int total = 0;
    for (int x : trays) {
        if (x < 0) throw std::invalid_argument("negative size");
        total ^= x;
    }
    return total != 0;
}

int main() {
    std::cout << std::boolalpha << wins({2,4,7});
}
```

## Complexity Intuition

| Language | Time | Extra space |
| --- | --- | --- |
| C++ | O(n) | O(1) |

One pass over n machine-sized counts keeps a single XOR value. Empty input leaves it zero.

## Common Beginner Pitfalls

- Use ^ for XOR. Ordinary addition carries between columns.
- Only reduce a tray if its proposed new size is smaller.

## Quick Self-Check

<details><summary>What happens with two equal trays?</summary>

Their XOR is zero. The second player can mirror every removal.

</details>

<details><summary>Can a zero-sized tray affect the result?</summary>

No. XOR with zero preserves every bit.

</details>
