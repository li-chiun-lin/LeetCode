---
title: Hungarian Algorithm
---

## Everyday Observation & Mental Model

Two printers can each take one poster. The first printer is slightly cheaper for either poster, but the second is very slow on the second poster. Which pairing finishes with the least total machine time?

The Hungarian method assigns each row to a different column at minimum total cost. Give rows and columns adjustable numbers called potentials. Subtract both potentials from a cell’s cost to get its slack. Keep all slacks nonnegative and match only zero-slack cells. A complete matching of those cells costs exactly the sum of the potentials, a lower bound for any assignment.

## Before You Start

Review **Bipartite Graph**, **Matrix**, **Maximum Matching**. Use a complete square table of nonnegative integer costs. Internally indices start at one. Column zero temporarily holds the next row. Grow a search through matched columns, remembering the smallest slack to each unused column and the predecessor that attained it. Raise reached row potentials and lower reached column potentials by the smallest unused slack. This opens a zero-slack step while preserving matched cells.

## Worked Trace

```mermaid
flowchart LR
    A -->|1| X
    A -->|2| Y
    B -->|2| X
    B -->|8| Y
```

The rows are [1, 2] and [2, 8]. Raise A by 1 and take X. Raise B by 2 to reach occupied X. Through X we reach A, whose slack to Y is 1, better than B’s 6. Raise both rows by 1 and lower X by 1. Potentials are now A = 2, B = 3, X = −1, Y = 0. Follow predecessors to assign A to Y and B to X. Cost 2 + 2 = 4 matches the potential sum.

## Counterexample: When It Breaks

Permanently giving A the cheapest cell X leaves B paying 8 for Y. The total becomes 9. Allowing the earlier row to move saves 5.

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

long long assignCost(const Matrix& a) {
    if (a.size() > 1000) throw invalid_argument("size");
    for (const auto& row : a)
        if (row.size() != a.size() || any_of(row.begin(),row.end(),[](int x){return x < 0;}))
            throw invalid_argument("cost table");
    int n = a.size();
    vector<long long> u(n+1), v(n+1);
    vector<int> owner(n+1), prev(n+1);
    const long long inf = 1LL << 60;
    for (int i = 1; i <= n; ++i) {
        owner[0] = i;
        int j = 0;
        vector<long long> slack(n+1,inf);
        vector<bool> used(n+1);
        do {
            used[j] = true;
            int row = owner[j], next = 0;
            long long delta = inf;
            for (int k = 1; k <= n; ++k) if (!used[k]) {
                long long x = a[row-1][k-1] - u[row] - v[k];
                if (x < slack[k]) {
                    slack[k] = x;
                    prev[k] = j;
                }
                if (slack[k] < delta) {
                    delta = slack[k];
                    next = k;
                }
            }
            for (int k = 0; k <= n; ++k) {
                if (used[k]) {
                    u[owner[k]] += delta;
                    v[k] -= delta;
                } else slack[k] -= delta;
            }
            j = next;
        } while (owner[j]);
        while (j) {
            owner[j] = owner[prev[j]];
            j = prev[j];
        }
    }
    long long total = 0;
    for (int j = 1; j <= n; ++j) total += a[owner[j]-1][j-1];
    return total;
}

int main() {
    cout << assignCost({{1,2},{2,8}});
}
```

## Complexity Intuition

| Worst case | Time | Extra space |
| --- | --- | --- |
| C++ | O(n³) | O(n) |

Each of n new rows can reach n columns. Every step scans n entries twice. Only one-dimensional arrays are allocated beyond the supplied table.

## Common Beginner Pitfalls

- Exclude the dummy column from the final sum.
- Keep the best slack across all reached rows during one search.

## Quick Self-Check

<details><summary>What is the cost of an empty square table?</summary>

Zero. There are no assignments to make.

</details>

<details><summary>Can two zero-slack cells in the same column both be selected?</summary>

No. The matching must use each column once.

</details>
