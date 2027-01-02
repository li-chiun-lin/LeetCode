---
title: Simulation
---

## Everyday Observation & Mental Model

Imagine rehearsing a board game on a kitchen table before anyone plays for real. You read the rulebook carefully, keep track of the current state (whose turn it is, where each token sits, what score each player has), and apply each rule **literally step by step**.

**Simulation** translates a clearly stated process directly into code. Its goal is rarely a clever mathematical shortcut — it is **faithfulness, clarity, and bug-free state transitions**.

## Before You Start

Read **Array** first to represent simple state tables cleanly. Simulation also pairs well with **Queue** (event arrival order) and **Design** (clean state encapsulation).

## Worked Trace

Simulate a small sidewalk delivery robot starting at `(0, 0)` facing **North** on commands `"FFRFL"`:
- `'F'`: step 1 unit forward in current heading.
- `'L'`: turn 90° counterclockwise.
- `'R'`: turn 90° clockwise.

| Step | Command | Heading after | Position `(x, y)` |
| --- | --- | --- | --- |
| Start | — | North `(0, 1)` | `(0, 0)` |
| 1 | `'F'` | North `(0, 1)` | `(0, 1)` |
| 2 | `'F'` | North `(0, 1)` | `(0, 2)` |
| 3 | `'R'` | East `(1, 0)` | `(0, 2)` |
| 4 | `'F'` | East `(1, 0)` | `(1, 2)` |
| 5 | `'L'` | North `(0, 1)` | `(1, 2)` |

```mermaid
flowchart LR
    P0["(0,0) N"] -->|F| P1["(0,1) N"] -->|F| P2["(0,2) N"] -->|R| P3["(0,2) E"] -->|F| P4["(1,2) E"] -->|L| P5["(1,2) N"]
```

Using a clockwise direction table `DIRS = [(0, 1), (1, 0), (0, -1), (-1, 0)]` turns right-turns into `(dir + 1) % 4` and left-turns into `(dir + 3) % 4` — zero messy `if/else` chains!

## Counterexample: When It Breaks

Suppose the robot runs `"F"` repeated **$10^{12}$ times** (or cycles back and forth on a giant grid). Naive step-by-step simulation times out! Whenever the step count is astronomically huge, look for **cycle detection**, **mathematical formulas**, or **batching** identical steps instead of simulating tick by tick.

## Standalone Reference Implementation

### C++

```cpp
#include <array>
#include <string>
#include <utility>

std::pair<long long, long long> trace_robot(const std::string& commands) {
    // Clockwise order: North, East, South, West
    constexpr std::array<int, 4> DX{0, 1, 0, -1};
    constexpr std::array<int, 4> DY{1, 0, -1, 0};
    long long x = 0;
    long long y = 0;
    int dir = 0;

    for (char cmd : commands) {
        if (cmd == 'F') {
            x += DX[dir];
            y += DY[dir];
        } else if (cmd == 'R') {
            dir = (dir + 1) % 4;
        } else if (cmd == 'L') {
            dir = (dir + 3) % 4;
        }
    }
    return {x, y};
}
```

## Complexity Intuition

| Measure (`c` commands) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Command replay | $O(c)$ | $O(1)$ | Applies each command in constant time using a tiny direction table. |

## Common Beginner Pitfalls

- Updating state **halfway through** a simultaneous round so later entities see *new* values instead of *start-of-round* values (use a snapshot buffer when updates happen simultaneously!).
- Writing `(dir - 1) % 4` in C++, where `-1 % 4` evaluates to `-1` instead of `3`! Always write `(dir + 3) % 4`.
- Writing huge brittle `if/else` ladders instead of compact direction/transition lookup tables.

## Quick Self-Check

<details><summary>1. Why does C++ use `(dir + 3) % 4` instead of `(dir - 1) % 4` for a left turn?</summary>
In C++, the remainder operator keeps the dividend's sign, so `(0 - 1) % 4` yields `-1`, which would index out of bounds. Adding `3` keeps the dividend non-negative and produces `3`.
</details>

<details><summary>2. When should you double-buffer state during a simulation?</summary>
Whenever all cells or agents are defined to update **simultaneously** based on the state at the start of the round.
</details>
