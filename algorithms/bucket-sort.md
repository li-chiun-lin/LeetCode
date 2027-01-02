---
title: Bucket Sort
---

## Everyday Observation & Mental Model

Sort rain readings in whole millimeters from 0 through 99. Drop readings into trays covering successive ranges. A bucket is one such tray. Sort within each tray, then empty them left to right.

## Before You Start

Review sorting and array indexing. With b buckets, integer division of x times b by 100 gives a bucket index. Larger readings can never map to an earlier bucket. Within each bucket, insertion sort slides larger items right to make room for the next item.

## Worked Trace

With four buckets, [68, 12, 51, 25, 9] maps to indices [2, 0, 2, 1, 0]. Bucket zero sorts [12, 9] into [9, 12]. Bucket one holds 25. Bucket two sorts [68, 51] into [51, 68]. The last is empty. Concatenation gives [9, 12, 25, 51, 68].

```mermaid
flowchart LR
    A["0 to 24: 9, 12"] --> B["25 to 49: 25"] --> C["50 to 74: 51, 68"] --> D["75 to 99: empty"]
```

## Counterexample: When It Breaks

Using remainders instead of ranges fails. With four trays, 8 lands in tray zero and 3 in tray three. Even perfectly sorted trays would emit 8 before 3.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <vector>
#include <stdexcept>

std::vector<int> buckets(const std::vector<int>& a, int b) {
    if (b <= 0) throw std::invalid_argument("bucket count");
    if (a.empty()) return {};
    std::vector<std::vector<int>> bins(b);
    for (int x : a) {
        if (x < 0 || x >= 100) throw std::out_of_range("reading");
        auto& row = bins[1LL * x * b / 100];
        row.push_back(x);
        std::size_t j = row.size() - 1;
        while (j > 0 && row[j - 1] > x) {
            row[j] = row[j - 1];
            --j;
        }
        row[j] = x;
    }
    std::vector<int> out;
    for (const auto& row : bins)
        out.insert(out.end(), row.begin(), row.end());
    return out;
}

int main() {
    auto a = buckets({68, 12, 51, 25, 9}, 4);
    for (int x : a) std::cout << x << ' ';
}
```

## Complexity Intuition

For n readings, distribution and collection cost O(n + b) plus the shifts. Bounded bucket sizes give O(n + b) time. A single tray with many high readings followed by many low ones can require O(n² + b) time. Buckets and output take O(n + b) space.

## Common Beginner Pitfalls

- Reject 100 because it maps to index b.
- Keep each bucket as an independent container so insertions into one bucket cannot affect another.

## Quick Self-Check

<details><summary>Where does 75 go with four buckets?</summary>

Index 3 because 300 divided by 100 is 3.

</details>

<details><summary>Does one bucket still work?</summary>

Yes. Insertion sort then handles the entire input.

</details>
