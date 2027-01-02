---
title: Algorithm X
---

## Everyday Observation & Mental Model

A shop needs exactly one worker for each shift A, B and C. Workers offer indivisible bundles of shifts. This is exact cover. Algorithm X picks an uncovered shift, tries each compatible bundle containing it, and repeats.

## Before You Start

A binary matrix has a row per offer and a column per shift. A 1 means the offer covers that shift. Backtracking tries a choice and undoes it on failure. Doubly linked lists let larger solvers hide conflicting rows efficiently. Here a small set of covered shifts suffices.

## Worked Trace

Offers are AB, A and BC. Choose column A. Trying AB leaves C with only BC, which overlaps B. Undo AB. Trying A leaves B and C, both covered by BC. Print A and BC.

```mermaid
flowchart LR
    S[Choose A column] --> X[Try AB] --> F[No legal C]
    S --> Y[Try A] --> Z[Take BC]
```

## Counterexample: When It Breaks

Taking the first available offer permanently would leave the shop stranded after AB. Covering every shift with AB and BC also fails because B is covered twice.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <string>
#include <vector>
using namespace std;

const vector<string> offers{"AB", "A", "BC"};

bool solve(string used, vector<string>& picks) {
    char need = 0;
    for (char c : string("ABC"))
        if (used.find(c) == string::npos) {
            need = c;
            break;
        }
    if (!need) return true;
    for (const auto& row : offers) {
        if (row.find(need) == string::npos) continue;
        if (row.find_first_of(used) != string::npos) continue;
        picks.push_back(row);
        if (solve(used + row, picks)) return true;
        picks.pop_back();
    }
    return false;
}

int main() {
    vector<string> picks;
    if (solve("", picks))
        for (const auto& row : picks) cout << row << '\n';
}
```

## Complexity Intuition

The fixed schedule is constant size. For R offers over C distinct shifts, each call scans up to R rows and can spend O(C²) comparing characters. For T calls, O(T(R+1)C²) bounds time for positive C. T can grow exponentially. Copied choices along a depth-C branch use O(C²) extra space.

## Common Beginner Pitfalls

- Each row must contain distinct known shift labels.
- An uncovered column with no compatible row means failure. No uncovered columns means success.

## Quick Self-Check

<details><summary>Why try only rows containing the chosen shift?</summary>

Every completion must contain exactly one such row.

</details>

<details><summary>Which column could reduce branching here?</summary>

C has only one offer, BC. Choosing it first forces the rest.

</details>
