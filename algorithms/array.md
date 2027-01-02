---
title: Array
---

## Everyday Observation & Mental Model

Imagine a row of numbered lockers along a school hallway: locker `0`, locker `1`, locker `2`, and so on, placed right next to one another. If someone asks what is inside locker `4`, you do not open lockers `0` through `3` first — you walk straight to position `4`.

An **array** works the exact same way in memory. It stores elements of the same kind in **contiguous** (side-by-side) slots, so given a base address and an index $i$, the computer calculates the slot's location with one multiplication and one addition.

## Before You Start

No prior data structures are required. Understanding arrays unlocks almost every other topic in this guide, including **String**, **Matrix**, **Two Pointers**, **Prefix Sum**, **Sorting**, and **Binary Search**.

## Worked Trace

Consider a bakery's daily tray counts stored in a zero-indexed array: `trays = [12, 8, 15, 6, 10]`.

```mermaid
flowchart LR
    A0["[0] 12"] --- A1["[1] 8"] --- A2["[2] 15"] --- A3["[3] 6"] --- A4["[4] 10"]
```

- **Read index `2`**: jump straight to `trays[2]` → `15` (1 step).
- **Update index `1` to `9`**: overwrite slot `1` in place → `[12, 9, 15, 6, 10]` (1 step).
- **Insert `20` at index `1`**: because slots are side by side, every element from index `1` onward must slide one slot right first:
  1. Copy `10` → slot `5`
  2. Copy `6` → slot `4`
  3. Copy `15` → slot `3`
  4. Copy `9` → slot `2`
  5. Place `20` in slot `1` → `[12, 20, 9, 15, 6, 10]`

Inserting at the **end** skips shifting entirely, while inserting near the **front** shifts almost every item.

## Counterexample: When It Breaks

Suppose you build a busy waitlist that constantly adds and removes guests at the very front of the line. Using a plain array forces every remaining guest to shift left after each removal ($O(n)$ per step), so serving $n$ guests takes $O(n^2)$ total work. A **Queue** (ring buffer) or **Linked List** fits front-removal workloads much better.

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <vector>

bool insert_at(std::vector<int>& items, std::size_t index, int value) {
    if (index > items.size()) {
        return false;
    }
    items.push_back(0);
    for (std::size_t i = items.size() - 1; i > index; --i) {
        items[i] = items[i - 1];
    }
    items[index] = value;
    return true;
}

std::size_t remove_value_in_place(std::vector<int>& items, int target) {
    std::size_t write = 0;
    for (std::size_t read = 0; read < items.size(); ++read) {
        if (items[read] != target) {
            items[write++] = items[read];
        }
    }
    items.resize(write);
    return write;
}
```

## Complexity Intuition

| Operation | Typical Time | Worst Case | Why |
| --- | --- | --- | --- |
| Read / write by index `i` | $O(1)$ | $O(1)$ | Direct address arithmetic jumps straight to slot `i`. |
| Append at end (dynamic array) | $O(1)$ amortized | $O(n)$ | Occasional capacity doubling copies existing items, spread over many cheap appends. |
| Insert / delete at index `0` | $O(n)$ | $O(n)$ | Every following element must shift by one slot. |
| Unsorted search for a value | $O(n)$ | $O(n)$ | Without order, you may have to inspect every slot. |

Memory usage for $n$ elements is $O(n)$, with zero per-element pointer overhead.

## Common Beginner Pitfalls

- **Off-by-one errors:** valid indices run from `0` to `n - 1`, never `n`.
- **Looping backward vs. forward when shifting:** inserting right requires shifting from the **back** toward `index` so you do not overwrite unread values.
- **Hidden copying in loops:** repeatedly slicing or erasing from the front inside a loop silently creates $O(n^2)$ runtime.

## Quick Self-Check

<details><summary>1. Why must the shift loop in `insert_at` count downward?</summary>
If you shifted upward (`items[i + 1] = items[i]`), the value placed in `items[i + 1]` would overwrite the original element before you had a chance to copy it further right.
</details>

<details><summary>2. What is the advantage of a separate `read` and `write` index when filtering out a value?</summary>
Each element is visited and copied at most once, reducing the work from repeated $O(n)$ shifts ($O(n^2)$ total) down to a single $O(n)$ pass using $O(1)$ extra space.
</details>
