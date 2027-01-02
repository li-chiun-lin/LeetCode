---
title: Maximum Matching
---

## Everyday Observation & Mental Model

Pair as many tutors and learners as possible. A line marks a time slot they share.

A matching selects edges with no shared endpoint. A maximum matching uses the largest possible number of edges. In a bipartite graph every edge crosses between two groups. An augmenting path alternates unused and selected edges between two free endpoints. Swapping their roles gains one pair.

## Before You Start

Review **Matching (Graph)**, **Bipartite Graph**, **Graph Theory**. Each row lists the right-side indices acceptable to one left vertex. The owner array maps each right vertex to its current partner, with −1 for free. Search for a new home for a previous owner before taking its place. These recursive examples allow up to 400 left vertices.

## Worked Trace

```mermaid
flowchart LR
    A --- X
    A --- Y
    B --- X
```

Number A and B as 0 and 1, and X and Y as 0 and 1 on their side. A tries X first, giving owners [0, −1]. B requests X. Follow X back to A, then try Y. A moves to Y and B takes X. Owners are [1, 0]. Two pairs meet the upper bound of two left vertices.

## Counterexample: When It Breaks

Stopping at A–X leaves no edge between two free vertices. This is called maximal. The trace shows a larger matching after reassignment.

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

int maximum(const Matrix& choices, int right) {
    if (right < 0 || choices.size() > 400) throw invalid_argument("size");
    for (const auto& row : choices)
        for (int v : row)
            if (v < 0 || v >= right) throw invalid_argument("index");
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
    return count;
}

int main() {
    cout << maximum({{0,1},{0}}, 2);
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

The largest matching has size zero.

</details>
