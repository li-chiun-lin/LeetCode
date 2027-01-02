---
title: Matrix
---

## Everyday Observation & Mental Model

Think of a spreadsheet, a cinema seating chart, or a chessboard. Instead of a single line of numbered lockers, values sit in a **rectangular grid** of horizontal **rows** and vertical **columns**. To locate any seat, you give a pair of indices `(row, col)` — zero-based from the top-left corner `(0, 0)`.

A **matrix** is simply a two-dimensional **Array** (an array of rows, each row having the same number of columns).

## Before You Start

Read **Array** first for zero-based indexing and contiguous memory. Matrix patterns connect directly to **Prefix Sum** (2D totals), **Breadth-First Search**, **Depth-First Search** (grid exploration), and **Linear Algebra**.

## Worked Trace

Sum the main diagonal and inspect a 4-neighbor check on a `3 × 3` garden elevation grid:

| | Col `0` | Col `1` | Col `2` |
| --- | --- | --- | --- |
| **Row `0`** | `4` | `2` | `7` |
| **Row `1`** | `1` | `5` | `3` |
| **Row `2`** | `8` | `6` | `9` |

```mermaid
flowchart LR
    C00["(0,0): 4"] --> C11["(1,1): 5"] --> C22["(2,2): 9"]
```

- **Main diagonal (`r == c`):** `4 + 5 + 9 = 18`.
- **4-directional neighbors of `(1, 1)`:** `(0, 1)=2`, `(2, 1)=6`, `(1, 0)=1`, `(1, 2)=3`.
- **Transpose (swap rows and columns):** element `(r, c)` moves to `(c, r)`, turning an `m × n` grid into an `n × m` grid.

## Counterexample: When It Breaks

Assuming every grid is **square** (`rows == cols`) breaks immediately on a `2 × 4` timetable: writing `grid[c][r] = grid[r][c]` in place goes out of bounds at `r = 0, c = 2`! Always store `rows = len(grid)` and `cols = len(grid[0])` separately (after checking `rows > 0`).

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <vector>

std::vector<std::vector<int>> transpose_matrix(const std::vector<std::vector<int>>& grid) {
    if (grid.empty() || grid[0].empty()) {
        return {};
    }
    std::size_t rows = grid.size();
    std::size_t cols = grid[0].size();
    std::vector<std::vector<int>> out(cols, std::vector<int>(rows, 0));
    for (std::size_t r = 0; r < rows; ++r) {
        for (std::size_t c = 0; c < cols; ++c) {
            out[c][r] = grid[r][c];
        }
    }
    return out;
}

long long main_diagonal_sum(const std::vector<std::vector<int>>& grid) {
    long long total = 0;
    std::size_t rows = grid.size();
    std::size_t cols = rows > 0 ? grid[0].size() : 0;
    std::size_t limit = rows < cols ? rows : cols;
    for (std::size_t i = 0; i < limit; ++i) {
        total += static_cast<long long>(grid[i][i]);
    }
    return total;
}
```

## Complexity Intuition

| Operation (`m` rows, `n` cols) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Read `grid[r][c]` | $O(1)$ | $O(1)$ | Direct two-index lookup. |
| Transpose rectangular grid | $O(m \cdot n)$ | $O(m \cdot n)$ | Copies every cell into a new `n × m` grid. |
| Main diagonal sum | $O(\min(m, n))$ | $O(1)$ | Visits only entries `(i, i)`. |

## Common Beginner Pitfalls

- Passing mismatched row lengths (jagged vectors) when a rectangular `rows × cols` matrix is expected.
- Mixing up `grid[r][c]` (row first, column second) with `(x, y)` Cartesian coordinates.
- Forgetting empty-grid checks (`grid.empty()` or `grid[0].empty()`).

## Quick Self-Check

<details><summary>1. How do you allocate a `2 × 3` zero-initialized matrix safely in C++?</summary>
`std::vector<std::vector<int>> m(2, std::vector<int>(3, 0));` creates two independent row vectors of length `3`.
</details>

<details><summary>2. What is the shape of the transpose of a `4 × 7` matrix?</summary>
`7 × 4` — rows and columns trade roles.
</details>
