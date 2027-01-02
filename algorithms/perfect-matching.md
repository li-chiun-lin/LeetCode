---
title: Perfect Matching
---

## Everyday Observation & Mental Model

Every cyclist needs one bike and every bike must be used. A line connects a cyclist to a bike that fits.

A matching selects edges with no shared endpoint. A perfect matching covers both groups completely. Start by checking equal sizes. In a bipartite graph every edge crosses between two groups. An augmenting path alternates unused and selected edges between two free endpoints. Swapping their roles gains one pair.

## Before You Start

Review **Matching (Graph)**, **Bipartite Graph**, **Graph Theory**. Each row lists the right-side indices acceptable to one left vertex. The owner array maps each right vertex to its current partner, with −1 for free. Search for a new home for a previous owner before taking its place. These recursive examples allow up to 400 left vertices.

## Worked Trace

```mermaid
flowchart LR
    A --- X
    A --- Y
    B --- X
```

Number A and B as 0 and 1, and X and Y as 0 and 1 on their side. A tries X first, giving owners [0, −1]. B requests X. Follow X back to A, then try Y. A moves to Y and B takes X. Owners are [1, 0]. Every vertex is paired, so return true.

## Counterexample: When It Breaks

If both A and B can use only X, two bikes still exist but Y has no rider. Equal group sizes alone cannot guarantee coverage.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <iostream>
#include <vector>
#include <queue>
#include <functional>
#include <stdexcept>
#include <utility>
using namespace std;
using Matrix = vector<vector<int>>;

bool perfect(const Matrix& choices, int right) {
    if (right < 0 || choices.size() > 400) throw invalid_argument("size");
    for (const auto& row : choices)
        for (int v : row)
            if (v < 0 || v >= right) throw invalid_argument("index");
    if (choices.size() != static_cast<size_t>(right)) return false;
    vector<int> owner(right,-1);
    vector<bool> seen(right);
    function<bool(int)> place = [&](int u) {
        for (int v : choices[u]) {
            if (seen[v]) continue;
            seen[v] = true;
            if (owner[v] < 0 || place(owner[v])) {
                owner[v] = u;
                return true;
            }
        }
        return false;
    };
    int count = 0;
    for (int u = 0; u < static_cast<int>(choices.size()); ++u) {
        fill(seen.begin(), seen.end(), false);
        if (place(u)) ++count;
    }
    return count == right;
}

int main() {
    cout << perfect({{0,1},{0}}, 2);
}
```

## Complexity Intuition

| Worst case | Time | Extra space |
| --- | --- | --- |
| C++ | O(R + L(R + E + 1)) | O(L + R) |

For L left vertices, R right vertices and E choices, each attempt clears R flags. A right vertex and its unique owner are explored at most once per attempt, so at most E entries are scanned. The stack holds at most L calls.

## Common Beginner Pitfalls

- Reset seen between attempts, keeping it shared during one search.
- This two-group routine needs a bipartition. Arbitrary graphs require different handling.

## Quick Self-Check

<details><summary>Can a successful reassignment reduce the pair count?</summary>

No. Old partners move and one free endpoint becomes occupied.

</details>

<details><summary>What if both groups are empty?</summary>

The empty matching covers every vertex, so the result is true.

</details>
