---
title: Merge Sort
---

## Everyday Observation & Mental Model

Two librarians each bring a stack of books ordered by year, oldest on top. Compare the two top books and take the older one. Nothing underneath can be older than both tops. This operation combines sorted stacks into a single sorted stack and is called a merge.

## Before You Start

Merge sort uses divide and conquer (split, solve, combine) and recursion (calling the same function on smaller inputs). It works on arrays and linked lists, where each item points to the next. The array version below copies halves. A linked list can instead be split and merged by changing links.

## Worked Trace

Split [7, 3, 6, 3] into [7, 3] and [6, 3], then into single items. Merge each pair to get [3, 7] and [3, 6]. Take the left 3 on the tie, then the right 3, then 6, then the remaining 7. Choosing left first preserves the original order of equal items, called stability.

```mermaid
flowchart LR
    A["7 3"] --> B["3 7"]
    C["6 3"] --> D["3 6"]
    B --> E["3 3 6 7"]
    D --> E
```

## Counterexample: When It Breaks

Merging unsorted stacks [7, 3] and [6] picks 6 before discovering 3. The result [6, 7, 3] is wrong. Sort both halves before comparing their fronts.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <vector>

using Row = std::vector<int>;

Row merge_rows(const Row& a, const Row& b) {
    Row out;
    std::size_t i = 0, j = 0;
    while (i < a.size() || j < b.size()) {
        if (j == b.size() || (i < a.size() && a[i] <= b[j]))
            out.push_back(a[i++]);
        else
            out.push_back(b[j++]);
    }
    return out;
}

Row merge_sort(const Row& a) {
    if (a.size() < 2) return a;
    auto mid = a.begin() + a.size() / 2;
    Row left(a.begin(), mid), right(mid, a.end());
    return merge_rows(merge_sort(left), merge_sort(right));
}

int main() {
    auto a = merge_sort({7, 3, 6, 3});
    for (int x : a) std::cout << x << ' ';
}
```

## Complexity Intuition

Halving n items creates O(log n) levels. Copying and merging across each level takes O(n) time, giving O(n log n) total. Live copies along a call path shrink geometrically. Peak extra space is O(n), including copied halves, output and O(log n) stack frames.

## Common Beginner Pitfalls

- Stop at length zero as well as one.
- When a side empties, copy everything remaining on the other side.

## Quick Self-Check

<details><summary>What is the split for five items?</summary>

Two on the left and three on the right.

</details>

<details><summary>Why avoid erasing the first element of a `std::vector` repeatedly?</summary>

Each erasure shifts the remaining elements left. Advancing an index avoids that work.

</details>
