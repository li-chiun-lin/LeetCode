---
title: Sqrt Decomposition
---

## Everyday Observation & Mental Model

A parcel clerk keeps a total weight for each tray. To weigh a run of parcels, use totals for complete trays and weigh loose parcels at the ends. Dividing an array into trays of about √n items is square root decomposition.

## Before You Start

Review arrays and prefix sums. A prefix sum reaches back to the beginning. A block sum covers just one tray, so changing a parcel affects only one stored total. Assume signed 64-bit totals fit.

## Worked Trace

For [2, 5, 1, 4, 3, 6, 2, 1, 8], use width 3. Totals are 8, 13, 11. Add 2 at index 4, raising 3 to 5 and 13 to 15. Query [1, 8), excluding index 8. Take 5 + 1, then 15, then 2 + 1 for 24.

```mermaid
flowchart TD
    A["Loose • 5 + 1"] --> B["Full tray • 15"]
    B --> C["Loose • 2 + 1"]
```

## Counterexample: When It Breaks

A tray minimum cannot be repaired by adding the change. Raising 1 to 6 in [1, 4] changes the minimum to 4, while adding 5 to the old minimum gives 6.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <vector>
#include <cmath>

class Trays {
    std::vector<long long> a, sums;
    std::size_t w;
public:
    explicit Trays(const std::vector<int>& data) : a(data.begin(), data.end()) {
        w = std::max<std::size_t>(1, std::sqrt(a.size()));
        sums.resize(a.size()/w + (a.size()%w != 0));
        for (std::size_t i = 0; i < a.size(); ++i) sums[i/w] += a[i];
    }
    void add(int i, int delta) {
        if (i < 0 || std::size_t(i) >= a.size())
            throw std::out_of_range("index");
        a[i] += delta;
        sums[i/w] += delta;
    }
    long long sum(int l, int r) const {
        if (l < 0 || r < l || std::size_t(r) > a.size())
            throw std::out_of_range("interval");
        long long ans = 0;
        for (std::size_t i = l; i < std::size_t(r); ) {
            if (i%w == 0 && r-i >= w) {
                ans += sums[i/w];
                i += w;
            } else ans += a[i++];
        }
        return ans;
    }
};

int main() {
    Trays t({2,5,1,4,3,6,2,1,8});
    t.add(4,2);
    std::cout << t.sum(1,8) << '\n';
}
```

## Complexity Intuition

| Operation | Time | Extra space |
| --- | --- | --- |
| Build | O(n) | O(n) |
| Add | O(1) | O(1) |
| Range sum | O(√n) | O(1) |

Width w costs up to two partial trays plus n/w complete ones. Choosing w near √n balances those costs. The structure copies the input array.

## Common Beginner Pitfalls

- Keep width at least one for empty data.
- Use a tray total only at its start and only if it fits.

## Quick Self-Check

<details><summary>Which tray contains index 7?</summary>

Tray 2 because floor(7/3) = 2.

</details>

<details><summary>How many trays hold ten parcels at width three?</summary>

Four. The last holds one parcel.

</details>
