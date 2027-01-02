---
title: Sparse Table
---

## Everyday Observation & Mental Model

A librarian records the thinnest book in every run of 1, 2, 4, … books. This sparse table stores just those lengths. Two runs can cover any requested stretch because counting a book twice cannot change the minimum.

## Before You Start

Review arrays and bit manipulation. The highest set bit of a positive length gives the exponent of the largest power of two that fits. For range minimum/maximum queries, combining two answers works even with overlap. This property of repeated values is called idempotence.

## Worked Trace

Widths [8, 6, 3, 7, 5, 9] give length-two minima [6, 3, 3, 5, 5]. Combining pairs two starts apart gives length-four minima [3, 3, 3]. For inclusive [1, 5], length 5 fits a block of 4. Combine [1, 4] and [2, 5] to get 3.

```mermaid
flowchart TD
    A["1 through 4 • min 3"] --> C["1 through 5 • min 3"]
    B["2 through 5 • min 3"] --> C
```

## Counterexample: When It Breaks

Adding overlapping blocks fails. For [4, 1, 6], the two length-two sums give 5 + 7 = 12. The true total is 11.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <vector>
class Sparse {
    std::vector<std::vector<int>> rows;
    std::vector<int> lg;
public:
    explicit Sparse(const std::vector<int>& a) : rows{a}, lg(a.size()+1) {
        for (std::size_t i = 2; i <= a.size(); ++i)
            lg[i] = lg[i/2] + 1;
        for (std::size_t h = 1; h <= a.size()/2; h *= 2) {
            const auto& prev = rows.back();
            std::vector<int> row(a.size() - 2*h + 1);
            for (std::size_t i = 0; i < row.size(); ++i)
                row[i] = std::min(prev[i], prev[i+h]);
            rows.push_back(std::move(row));
        }
    }
    int query(int l, int r) const {
        if (l < 0 || r < l || std::size_t(r) >= rows[0].size())
            throw std::out_of_range("invalid interval");
        int k = lg[std::size_t(r)-l+1];
        auto start = std::size_t(r)+1-(std::size_t{1} << k);
        return std::min(rows[k][l], rows[k][start]);
    }
};

int main() {
    Sparse table({8,6,3,7,5,9});
    std::cout << table.query(1,5) << '\n';
}
```

## Complexity Intuition

| Operation | Time | Extra space |
| --- | --- | --- |
| Build for n items | O(n log n) | O(n log n) |
| Query | O(1) | O(1) |

Each doubling adds at most n entries. Queries read two cells using machine-sized indices. It also stores precomputed floor logarithms.

## Common Beginner Pitfalls

- Rebuild after edits or old minima can survive.
- Anchor the second block at r + 1 minus its width.

## Quick Self-Check

<details><summary>Can both blocks be identical?</summary>

Yes, when the length is a power of two.

</details>

<details><summary>How would you get maxima?</summary>

Use maximum in both construction and lookup.

</details>
