---
title: Segment Tree
---

## Everyday Observation & Mental Model

A café tracks cups sold at four counters. A segment tree keeps totals for neighboring groups. When a counter changes, only groups containing it need repairs.

## Before You Start

Review binary trees, divide and conquer, and prefix sums. Splitting an array into halves gives a tree whose leaves hold individual values. Range minimum/maximum queries use the same structure with a different combine operation. Here we add, with totals assumed to fit signed 64 bits.

## Worked Trace

Start with [3, 1, 4, 2]. The two halves total 4 and 6. Set index 1 to 5. Its half now totals 8 and the root totals 14. Query [1, 4), which excludes 4. Take index 1 alone and the entire right half for 5 + 6 = 11.

```mermaid
flowchart TD
    A["14"] --> B["8"]
    A --> C["6"]
    B --> D["3"]
    B --> E["5"]
    C --> F["4"]
    C --> G["2"]
```

## Counterexample: When It Breaks

Using zero for missing leaves breaks a minimum tree on [7, 4, 9]. The padded leaf would win with 0. Use positive infinity for minimum.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <vector>
class Totals {
    std::size_t n, base = 1;
    std::vector<long long> t;
public:
    explicit Totals(const std::vector<int>& a) : n(a.size()) {
        while (base < n) base *= 2;
        t.assign(2*base, 0);
        std::copy(a.begin(), a.end(), t.begin()+base);
        for (auto i = base; i > 1; --i) {
            auto p = i-1;
            t[p] = t[2*p] + t[2*p+1];
        }
    }
    void set(int index, int value) {
        if (index < 0 || std::size_t(index) >= n)
            throw std::out_of_range("index");
        auto i = base + index;
        t[i] = value;
        while (i > 1) {
            i /= 2;
            t[i] = t[2*i] + t[2*i+1];
        }
    }
    long long sum(int left, int right) const {
        if (left < 0 || right < left || std::size_t(right) > n)
            throw std::out_of_range("interval");
        auto l = base+left, r = base+right;
        long long total = 0;
        while (l < r) {
            if (l%2) total += t[l++];
            if (r%2) total += t[--r];
            l /= 2;
            r /= 2;
        }
        return total;
    }
};

int main() {
    Totals t({3,1,4,2});
    t.set(1,5);
    std::cout << t.sum(1,4) << '\n';
}
```

## Complexity Intuition

| Operation | Time | Extra space |
| --- | --- | --- |
| Build | O(n) | O(n) |
| Set or sum | O(log n) | O(1) |

Padding n items to a power of two keeps fewer than twice as many leaves for n positive. Each query takes unmatched boundary nodes before moving paired siblings up one level.

## Common Beginner Pitfalls

- An odd right boundary is exclusive. Decrement it before reading.
- Keep padding outside the public index range.

## Quick Self-Check

<details><summary>What is the sum of [2, 2)?</summary>

Zero. It contains no counters.

</details>

<details><summary>Why can the right half stay unchanged?</summary>

Its leaves exclude index 1.

</details>
