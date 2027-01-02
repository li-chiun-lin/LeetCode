---
title: Loop Invariants & Proof Basics
---

## Everyday Observation & Mental Model

Imagine inspecting a stack of books as you sort through them looking for the thinnest one. After checking the first `k` books, you keep a sticky note saying: *"This bookmark points to the thinnest book among the first `k`."* You do not re-check books `0..k-1` — you only compare book `k` against the bookmark.

That always-true promise is a **loop invariant**. Proving an algorithm correct uses three short steps (the exact same pattern as **mathematical induction**):
1. **Initialization:** prove the promise is true *before* the loop starts.
2. **Maintenance:** prove that *if* it holds before an iteration, the loop body keeps it true *after* the iteration.
3. **Termination:** once the loop stops, combine the exit condition with the promise to conclude your final answer is right!

Other handy proof patterns include **proof by contradiction** (assume the answer is wrong and expose an impossible fact) and the **exchange argument** (show any competing optimal answer can swap into your choice without getting worse).

## Before You Start

Read **Algorithms** first. No fancy math symbols are required — just trace what stays true at the start of every loop iteration.

## Worked Trace

Find the lightest parcel weight in `[14, 9, 22, 6, 11]`.
- **Invariant:** before inspecting index `i`, `best` equals the minimum of `weights[0..i-1]`.
- **Initialization (`i = 1`):** set `best = weights[0] = 14`. Minimum of `[14]` is `14` — holds!
- **Maintenance:**
  - `i = 1` (`9 < 14`): update `best = 9`. Min of `[14, 9]` is `9` — holds!
  - `i = 2` (`22 ≥ 9`): keep `best = 9`. Min of `[14, 9, 22]` is `9` — holds!
  - `i = 3` (`6 < 9`): update `best = 6`. Min of `[14, 9, 22, 6]` is `6` — holds!
  - `i = 4` (`11 ≥ 6`): keep `best = 6`. Min of `[14, 9, 22, 6, 11]` is `6` — holds!
- **Termination (`i = 5 == n`):** `best` is the minimum of `weights[0..4]`, so `6` is guaranteed right!

```mermaid
flowchart LR
    I["Initialization: true at i=1"] --> M["Maintenance: true at i -> true at i+1"] --> T["Termination: i=n implies full answer"]
```

## Counterexample: When It Breaks

Initializing `best = 0` before checking `[5, 2, 9]` breaks **Initialization**: `0` is *not* an element of `weights[0..0]`. Every comparison `w < 0` fails, so `best` stays `0` forever and returns a weight that never existed in the list! A single broken step invalidates the whole proof.

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <iostream>
#include <optional>
#include <vector>

// Returns the minimum value in weights, or std::nullopt when empty.
// Invariant before iteration i: best == min(weights[0..i-1]).
std::optional<int> find_minimum_verified(const std::vector<int>& weights) {
    if (weights.empty()) {
        return std::nullopt;
    }
    int best = weights[0]; // Initialization: covers weights[0..0]
    for (std::size_t i = 1; i < weights.size(); ++i) {
        if (weights[i] < best) {
            best = weights[i]; // Maintenance: now covers weights[0..i]
        }
    }
    return best; // Termination: i == weights.size() -> covers all elements
}

int main() {
    auto ans = find_minimum_verified({14, 9, 22, 6, 11});
    if (ans.has_value()) {
        std::cout << "min=" << *ans << '\n';
    }
    auto empty_ans = find_minimum_verified({});
    std::cout << "empty_has_value=" << std::boolalpha << empty_ans.has_value() << '\n';
    return 0;
}
```

## Complexity Intuition

| Function | Time | Extra Space | Why |
| --- | --- | --- | --- |
| `find_minimum_verified` | `O(n)` | `O(1)` | Visits each weight once and keeps one scalar `best`. |

## Common Beginner Pitfalls

- Checking **Maintenance** while forgetting **Initialization** (like `best = 0` or `best = -1` for negative inputs).
- Checking **correctness** without proving **termination** (for example, forgetting `lo = mid + 1` in binary search can loop forever even when the invariant holds!).
- Writing an invariant that is *too weak* (saying "the array contains the answer" without saying *where* it sits or how the interval shrinks).

## Quick Self-Check

<details><summary>1. Which of the three invariant steps is violated by initializing `best = 0` on `[5, 2, 9]`?</summary>

**Initialization.** Before the loop begins, `best = 0` is not equal to the minimum of the non-empty prefix `[5]`.

</details>

<details><summary>2. Does a valid loop invariant automatically prove a `while` loop finishes?</summary>

No. A loop invariant proves **partial correctness** (if it stops, the answer is right). You also need a **progress measure** (such as `hi - lo` strictly shrinking every step) to prove it terminates.

</details>
