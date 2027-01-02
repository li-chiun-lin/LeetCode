---
title: Ordered Set
---

## Everyday Observation & Mental Model

A reading room lists available desk numbers once each. A visitor wants the first free desk at or beyond desk 5. An ordered set keeps distinct keys in order, so this lower bound (the first key at least as large as the request) is easy to find.

## Before You Start

Binary search discards half a sorted range per comparison. A binary search tree keeps smaller keys left and larger keys right. A balanced tree keeps paths short. C++ uses a balanced tree-style container (`std::set`) here.

## Worked Trace

Offer desks 9, 3, 6, 3. After three insertions the order is [3, 6, 9]. Searching for 3 again lands on the existing entry, so skip insertion. For 5, compare with 6 and keep it as a candidate. Since 3 is too small, return 6.

```mermaid
flowchart LR
    A["Request 5"] --> B["6 qualifies"]
    B --> C["3 is too small"]
    C --> D["Choose 6"]
```

## Counterexample: When It Breaks

For a request of 6, a strict successor (first key greater than 6) gives 9 and skips an eligible desk. For 10 no desk qualifies, so the search reaches the end.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <vector>
#include <set>
#include <optional>

std::optional<int> desk(const std::vector<int>& offers, int request) {
    std::set<int> free(offers.begin(), offers.end());
    auto it = free.lower_bound(request);
    if (it == free.end()) return std::nullopt;
    return *it;
}

int main() {
    if (auto d = desk({9, 3, 6, 3}, 5)) std::cout << *d;
}
```

## Complexity Intuition

For n offers and u unique desks, searching takes O(log(u + 1)) time for nonempty sets and storage is O(u) keys. Building the `std::set` costs O(n log n) worst case.

## Common Beginner Pitfalls

- Check the end position before reading it, even for an empty collection.
- An unordered set (`std::unordered_set`) removes duplicates but does not maintain numeric order.

## Quick Self-Check

<details><summary>What is the strict predecessor of 6 here?</summary>

3, the largest desk number below 6.

</details>

<details><summary>What does `lower_bound(10)` return here?</summary>

The end iterator (`free.end()`), so the function returns `std::nullopt`.

</details>
