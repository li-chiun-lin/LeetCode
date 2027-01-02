---
title: Impartial Game
---

## Everyday Observation & Mental Model

Two friends take turns removing one or two tickets from a roll. Either friend has exactly the same options at the same roll size. This makes the game **impartial**. Under normal play, whoever has no move loses.

## Before You Start

Review **Game Theory**. Assume alternating turns, full information, no chance and a finite game. A winning state lets the current player force victory against every reply.

## Worked Trace

Work from smaller rolls upward. A move hands the remaining roll to the opponent. One losing destination is enough to win. If all destinations win for the opponent, the current state loses.

| Tickets | Possible remaining counts | Current player |
| --- | --- | --- |
| 0 | None | Loses |
| 1 | 0 | Wins |
| 2 | 1, 0 | Wins |
| 3 | 2, 1 | Loses |
| 4 | 3, 2 | Wins |

From four, remove one. Whatever the opponent takes from three, you can finish the roll.

```mermaid
flowchart LR
A[4 wins] --> B[3 loses]
A --> C[2 wins]
B --> C
B --> D[1 wins]
C --> D
C --> E[0 loses]
D --> E
```

## Counterexample: When It Breaks

If one friend may remove only one ticket and the other only two, a single ticket is winning for the first friend and losing for the second. The count alone cannot label the position.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <stdexcept>
#include <vector>

bool wins(int tickets) {
    if (tickets < 0) throw std::invalid_argument("negative count");
    std::vector<char> win(static_cast<std::size_t>(tickets) + 1, false);
    for (std::size_t i = 1; i < win.size(); ++i)
        win[i] = !win[i - 1] || (i >= 2 && !win[i - 2]);
    return win.back();
}

int main() {
    std::cout << std::boolalpha << wins(4);
}
```

## Complexity Intuition

| Language | Time | Extra space |
| --- | --- | --- |
| C++ | O(n) | O(n) |

For n tickets the table has n + 1 entries, each checking at most two moves.

## Common Beginner Pitfalls

- A losing destination is good for the mover.
- Check that two tickets exist before looking back two entries.

## Quick Self-Check

<details><summary>Is five winning?</summary>

Yes. Remove two to leave three.

</details>

<details><summary>Does changing who wins on the last move change impartiality?</summary>

No, provided both players still have identical legal moves. The base outcome would change.

</details>
