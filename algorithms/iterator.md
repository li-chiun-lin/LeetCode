---
title: Iterator
---

## Everyday Observation & Mental Model

Think of a bookmark moving through a multi-volume encyclopedia one paragraph at a time. You do **not** photocopy the entire encyclopedia onto a single sheet just to read the next line — you keep one tiny cursor knowing where you stopped, plus two simple actions:
- `has_next()`: is another item left?
- `next()`: return the current item and advance the cursor.

An **iterator** provides that uniform, lazy cursor across arrays, **Linked List**s, trees, or nested collections with minimal extra memory.

## Before You Start

Read **Linked List** and **Stack** first (lazy tree/nested iterators use a small explicit stack to pause traversal between `next()` calls!).

## Worked Trace

Flatten a 2D ragged grid `[[1, 2], [], [3], [4, 5]]` lazily using `(row, col)` cursor without allocating a flattened copy:

| Call | Skips empty? | Returned | Cursor after `(row, col)` |
| --- | --- | --- | --- |
| Start | — | — | `(0, 0)` |
| `next()` | — | `1` | `(0, 1)` |
| `next()` | — | `2` | `(0, 2)` → advances to `(2, 0)` skipping empty `[]`! |
| `next()` | Skipped row `1` | `3` | `(3, 0)` |
| `next()` | — | `4` | `(3, 1)` |
| `next()` | — | `5` | `(4, 0)` (`has_next() == false`) |

```mermaid
flowchart LR
    R0["[1, 2]"] --> R1["[] (skipped)"] --> R2["[3]"] --> R3["[4, 5]"]
```

## Counterexample: When It Breaks

Advancing `row` with a single `if col >= len(grid[row])` instead of a **`while` loop** breaks on consecutive empty rows `[[], [], [7]]`: after skipping only the first empty row, `grid[1][0]` crashes out of bounds! Always advance in a `while` loop until either a valid element is reached or all rows finish.

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <optional>
#include <vector>

class Grid2DIterator {
    const std::vector<std::vector<int>>& grid_;
    std::size_t row_ = 0;
    std::size_t col_ = 0;

    void advance_to_valid() {
        while (row_ < grid_.size() && col_ >= grid_[row_].size()) {
            ++row_;
            col_ = 0;
        }
    }

public:
    explicit Grid2DIterator(const std::vector<std::vector<int>>& grid) : grid_(grid) {
        advance_to_valid();
    }

    bool has_next() const {
        return row_ < grid_.size();
    }

    std::optional<int> next() {
        if (!has_next()) {
            return std::nullopt;
        }
        int val = grid_[row_][col_++];
        advance_to_valid();
        return val;
    }
};
```

## Complexity Intuition

| Operation (`R` rows, `N` total items) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Full iteration (`N` calls) | $O(R + N)$ total ($O(1)$ amortized if `R = O(N)`) | $O(1)$ | Cursor skips each empty row once and visits each value once — zero copied buffer! |

## Common Beginner Pitfalls

- Using `if` instead of `while` when skipping empty nested containers.
- Failing to call `advance_to_valid()` in the constructor, causing `has_next()` to lie (`true`) on `[ [], [] ]`.
- Mutating the underlying container while an iterator holds indices into it.

## Quick Self-Check

<details><summary>1. Why does `Grid2DIterator` call `_advance_to_valid()` inside `__init__`?</summary>
So `has_next()` immediately returns `False` for an input containing only empty rows like `[[], []]`, without requiring a speculative `next()` call first.
</details>

<details><summary>2. How much extra memory does lazy iteration save compared to pre-flattening?</summary>
It drops extra space from $O(N)$ (copying all elements) down to $O(1)$ (just `row` and `col`).
</details>
