---
title: Timsort
---

## Everyday Observation & Mental Model

A clerk combines receipt batches. Many receipts already appear in time order. Timsort finds runs (consecutive ordered stretches), extends short ones with insertion sort and merges neighboring runs. An already sorted batch needs only a scan.

## Before You Start

Review stable merge sort on arrays. Stability keeps equal keys in their original order. Insertion sort grows an ordered prefix by sliding larger entries right. The teaching version below uses a minimum run length of three and pairwise merge rounds. Full Timsort chooses a minimum based on input size, schedules merges more carefully and can copy winning stretches in bulk (galloping).

## Worked Trace

Scan [2, 6, 4, 9, 7, 5, 8]. The ascending run [2, 6] is short, so insert 4 to make [2, 4, 6]. Reverse the strictly descending run [9, 7, 5] to obtain [5, 7, 9]. Carry [8] through the first round. Merge [2, 4, 5, 6, 7, 9] with [8] to finish.

```mermaid
flowchart LR
    A["2 4 6"] --> C["2 4 5 6 7 9"]
    B["5 7 9"] --> C
    C --> D["2 4 5 6 7 8 9"]
    E["8"] --> D
```

## Counterexample: When It Breaks

Reversing a descending stretch that allows ties can break stability. For times [7A, 7B, 4], reversal produces [4, 7B, 7A]. Only reverse strictly decreasing runs so equal receipts keep their order.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <vector>
#include <algorithm>
#include <utility>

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

Row timsort_demo(const Row& a) {
    std::vector<Row> runs;
    std::size_t i = 0;
    while (i < a.size()) {
        Row run{a[i++]};
        bool down = i < a.size() && a[i] < run.back();
        while (i < a.size() && (a[i] < run.back()) == down)
            run.push_back(a[i++]);
        if (down) std::reverse(run.begin(), run.end());
        while (i < a.size() && run.size() < 3) {
            int x = a[i++];
            run.insert(std::upper_bound(run.begin(), run.end(), x), x);
        }
        runs.push_back(std::move(run));
    }
    while (runs.size() > 1) {
        std::vector<Row> next;
        for (std::size_t j = 0; j < runs.size(); j += 2) {
            if (j + 1 == runs.size()) next.push_back(std::move(runs[j]));
            else next.push_back(merge_rows(runs[j], runs[j + 1]));
        }
        runs = std::move(next);
    }
    if (runs.empty()) return {};
    return std::move(runs.front());
}

int main() {
    auto a = timsort_demo({2, 6, 4, 9, 7, 5, 8});
    for (int x : a) std::cout << x << ' ';
}
```

## Complexity Intuition

Finding runs and extending to a constant minimum takes O(n) time for n receipts. With r runs, each round roughly halves r and costs O(n) at most. Time is O(n) for one run and O(n log n) worst case. Current and next rounds together need O(n) extra space.

## Common Beginner Pitfalls

- Insert after equal keys to keep the new receipt behind older ones.
- Carry an unpaired final run into the next round or its items disappear.

## Quick Self-Check

<details><summary>Why stop a descending run at a tie?</summary>

Reversing it would exchange equal receipts.

</details>

<details><summary>How many merge rounds do five runs need here?</summary>

Three. The run counts go from five to three to two to one.

</details>
