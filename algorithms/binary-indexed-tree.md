---
title: Binary Indexed Tree
---

## Everyday Observation & Mental Model

A theater counts entries by gate. A binary indexed tree, also called a Fenwick tree, records selected sums ending at each gate. A prefix is the first few gates together.

## Before You Start

Review array prefix sums and bit manipulation. Number gates from 1. The lowest set bit of i, written i & −i, gives the width of the block ending there. Keep all totals within signed 64 bits.

## Worked Trace

For gates [2, 4, 1, 3, 5, 2], add each count to an empty tree. Gate 3 contributes to cells 3 and 4. To total six gates, cell 6 covers gates 5–6 for 7. Subtract its width 2 to reach cell 4, worth 10. Subtract 4 to stop at zero. Total 17.

```mermaid
flowchart TD
    A["6 • 7"] -->|subtract 2| B["4 • 10"]
    B -->|subtract 4| C["0 • stop"]
```

## Counterexample: When It Breaks

A minimum cannot replace addition in the subtraction trick. For [2, 9], the first two prefix minima are both 2. Their difference is 0, yet gate 2 holds 9.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <vector>
class Gates {
    std::vector<long long> bit;
public:
    explicit Gates(int n) {
        if (n < 0) throw std::invalid_argument("gate count");
        bit.resize(std::size_t(n)+1);
    }
    void add(int gate, int delta) {
        if (gate <= 0 || std::size_t(gate) >= bit.size())
            throw std::out_of_range("gate");
        for (std::size_t i = gate; i < bit.size(); i += i & -i)
            bit[i] += delta;
    }
    long long prefix(int count) const {
        if (count < 0 || std::size_t(count) >= bit.size())
            throw std::out_of_range("count");
        long long result = 0;
        for (std::size_t i = count; i; i -= i & -i)
            result += bit[i];
        return result;
    }
};

int main() {
    Gates g(6);
    int gate = 1;
    for (int x : {2,4,1,3,5,2}) g.add(gate++, x);
    std::cout << g.prefix(6) << '\n';
}
```

## Complexity Intuition

| Operation | Time | Extra space |
| --- | --- | --- |
| Allocate n gates | O(n) | O(n) |
| Load via n additions | O(n log n) | O(1) beyond tree |
| Add or prefix | O(log n) | O(1) |

Each query clears a set bit. Each update moves to a containing block at least twice as wide.

## Common Beginner Pitfalls

- Updating zero would loop forever because its width is zero.
- To replace 4 with 7 add the difference 3.

## Quick Self-Check

<details><summary>How many people entered gates 5 and 6?</summary>

prefix(6) − prefix(4) = 17 − 10 = 7.

</details>

<details><summary>Which block ends at 5?</summary>

Just gate 5 because 5 is odd.

</details>
