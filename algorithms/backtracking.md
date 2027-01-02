---
title: Backtracking
---

## Everyday Observation & Mental Model

A print shop makes two-letter badges from A and B, forbidding identical neighbors. Backtracking grows a partial answer, explores its possible endings, then undoes the last choice.

## Before You Start

Recursion lets a function call itself. Depth-first search follows one branch to its end before trying a sibling. Pruning skips a branch that cannot lead to a legal answer.

## Worked Trace

Start empty. Append A, skip another A, append B and print AB. Remove B and then A. Append B, append A and print BA. Skip BB and return to empty.

```mermaid
flowchart LR
    S[Empty] --> A --> AB
    S --> B --> BA
```

## Counterexample: When It Breaks

If you leave AB in the shared buffer after printing, the next branch starts with stale letters. Each successful append needs its own removal.

## Standalone Reference Implementation

### C++

```cpp
#include <iostream>
#include <string>
#include <stdexcept>
using namespace std;

void badges(int n, string& path) {
    if (n < 0) throw invalid_argument("negative length");
    if (n == 0) {
        cout << path << '\n';
        return;
    }
    for (char ch : {'A', 'B'}) {
        if (!path.empty() && path.back() == ch) continue;
        path.push_back(ch);
        badges(n - 1, path);
        path.pop_back();
    }
}

int main() {
    string path;
    badges(2, path);
}
```

## Complexity Intuition

Here each first letter forces every later letter. For positive length n there are only two paths, so time and extra space are O(n), including printing, the buffer and recursive calls. More choices can make backtracking exponential.

## Common Beginner Pitfalls

- Check for an empty path before reading its last letter.
- Use short badges because recursion depth grows with length.

## Quick Self-Check

<details><summary>What prints for length zero?</summary>

One blank line for the empty badge.

</details>

<details><summary>What prints for length three?</summary>

ABA followed by BAB.

</details>
