---
title: Sorting
---

## Everyday Observation & Mental Model

Imagine holding a messy handful of playing cards or organizing books on a shelf by height. Once items sit in order, tasks that felt exhausting suddenly become effortless: equal items sit side by side, extremes sit at both ends, and you can jump straight to a target with **Binary Search**.

**Sorting** rearranges a sequence according to a comparison rule (or numeric key) so `items[0] <= items[1] <= ... <= items[n - 1]`. A sort is called **stable** when items with equal keys keep their original relative order (useful when sorting a spreadsheet first by name and then by department).

## Before You Start

Read **Array** first for indexing and swapping. **Sorting** applies directly to arrays and feeds into **Binary Search**, **Two Pointers**, and **Greedy** strategies.

## Worked Trace

Sort parcel weights `[18, 7, 12, 5, 14]` using **Insertion Sort** (great for tiny or nearly sorted lists):

| Pass | Element placed (`key`) | Sorted prefix after pass |
| --- | --- | --- |
| Start | — | `[18] \| 7, 12, 5, 14` |
| 1 | `7` | `[7, 18] \| 12, 5, 14` |
| 2 | `12` | `[7, 12, 18] \| 5, 14` |
| 3 | `5` | `[5, 7, 12, 18] \| 14` |
| 4 | `14` | `[5, 7, 12, 14, 18]` |

```mermaid
flowchart LR
    U["[18, 7, 12, 5, 14]"] --> P1["[7, 18] | 12, 5, 14"]
    P1 --> P2["[7, 12, 18] | 5, 14"]
    P2 --> P3["[5, 7, 12, 18] | 14"]
    P3 --> P4["[5, 7, 12, 14, 18]"]
```

For large inputs, divide-and-conquer sorts (**Merge Sort**, **Quicksort**, or Python's **Timsort**) scale far better than insertion sort.

## Counterexample: When It Breaks

Running insertion sort on a strictly **reversed** array `[100, 99, 98, ..., 1]` forces every new element to shift across the entire sorted prefix, performing roughly $n(n - 1)/2 = O(n^2)$ shifts. Meanwhile, using an **unstable** sort on multi-column records (like sorting orders by date and then re-sorting by status) can scramble equal-status entries out of date order.

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <vector>

void insertion_sort(std::vector<int>& items) {
    for (std::size_t i = 1; i < items.size(); ++i) {
        int key = items[i];
        std::size_t j = i;
        while (j > 0 && items[j - 1] > key) {
            items[j] = items[j - 1];
            --j;
        }
        items[j] = key;
    }
}
```

## Complexity Intuition

| Algorithm | Best Case | Average | Worst Case | Extra Space | Stable? |
| --- | --- | --- | --- | --- | --- |
| Insertion Sort | $O(n)$ | $O(n^2)$ | $O(n^2)$ | $O(1)$ | Yes |
| Merge Sort | $O(n \log n)$ | $O(n \log n)$ | $O(n \log n)$ | $O(n)$ | Yes |
| Quicksort | $O(n \log n)$ | $O(n \log n)$ | $O(n^2)$ | $O(\log n)$ avg stack | No |
| Timsort (Python built-in) | $O(n)$ | $O(n \log n)$ | $O(n \log n)$ | $O(n)$ | Yes |

Any general comparison-based sort needs $\Omega(n \log n)$ comparisons in the worst case because there are $n!$ possible orderings to distinguish.

## Common Beginner Pitfalls

- Writing a custom comparator that is not transitive or returns `true` for equal items (`a <= b` instead of strict weak ordering `a < b` in C++ `std::sort`).
- Sorting unnecessarily when a single $O(n)$ scan or **Counting Sort** over a tiny key range is cleaner and faster.
- Forgetting that sorting mutates the input in place unless you copy it first (and loses original element indices unless you store `(value, index)` pairs).

## Quick Self-Check

<details><summary>1. What does it mean for a sorting algorithm to be stable?</summary>
Whenever two elements compare equal according to the sort key, the element that appeared earlier in the original input still appears earlier in the sorted output.
</details>

<details><summary>2. Why does insertion sort finish in $O(n)$ when the input is already sorted?</summary>
The inner `while` condition (`result[j - 1] > key`) fails immediately on the first check for every item, so only `n - 1` comparisons occur and zero shifts happen.
</details>
