---
title: Two Pointers
---

## Everyday Observation & Mental Model

Imagine two friends trying to check whether a long word reads the same forward and backward. One puts a finger on the **first** letter, the other puts a finger on the **last** letter, and both move inward one letter at a time, stopping immediately if their letters disagree.

**Two pointers** simply maintains two coordinated indices (`left` and `right`, or `i` and `j`) so each element is visited at most once instead of pairing every element with every other element in nested loops.

## Before You Start

Read **Array** first for zero-based indexing. Two pointers applies broadly to **Array**, **String**, and **Linked List**.

## Worked Trace

Check whether `"radar"` is a palindrome with opposite-end pointers:

| Step | `left` | `right` | Comparison | Move |
| --- | --- | --- | --- | --- |
| 1 | `0` (`'r'`) | `4` (`'r'`) | Match | `left = 1`, `right = 3` |
| 2 | `1` (`'a'`) | `3` (`'a'`) | Match | `left = 2`, `right = 2` |
| 3 | `2` | `2` | `left >= right` | Stop → **true** |

```mermaid
flowchart LR
    C0["[0] r"] --- C1["[1] a"] --- C2["[2] d"] --- C3["[3] a"] --- C4["[4] r"]
    L["left ->"] --> C0
    R["<- right"] --> C4
```

Another classic flavor uses **same-direction pointers across two sorted sequences**: merge two sorted visitor ticket lists `[102, 108, 115]` and `[104, 108, 120]` by advancing whichever pointer currently sees the smaller ID, producing `[102, 104, 108, 108, 115, 120]` in one linear pass (this exact merge step powers **Merge Sort**!).

## Counterexample: When It Breaks

Suppose you try merging two **unsorted** lists `[115, 102]` and `[120, 104]` by picking the smaller front element at each step. Picking `115` over `120` locks `115` permanently before `102` and `104`, yielding `[115, 102, 120, 104]` — completely unsorted! **Pointer-elimination rules only hold when the input obeys the assumed monotonic (sorted) order.**

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <string>
#include <vector>

bool is_palindrome(const std::string& text) {
    if (text.empty()) {
        return true;
    }
    std::size_t left = 0;
    std::size_t right = text.size() - 1;
    while (left < right) {
        if (text[left] != text[right]) {
            return false;
        }
        ++left;
        --right;
    }
    return true;
}

std::vector<int> merge_sorted_lists(const std::vector<int>& first, const std::vector<int>& second) {
    std::vector<int> merged;
    merged.reserve(first.size() + second.size());
    std::size_t i = 0;
    std::size_t j = 0;
    while (i < first.size() && j < second.size()) {
        if (first[i] <= second[j]) {
            merged.push_back(first[i++]);
        } else {
            merged.push_back(second[j++]);
        }
    }
    while (i < first.size()) merged.push_back(first[i++]);
    while (j < second.size()) merged.push_back(second[j++]);
    return merged;
}
```

## Complexity Intuition

| Variant | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Opposite-end scan | $O(n)$ | $O(1)$ | Each iteration moves `left` right or `right` left; distance shrinks by at least 1 per step. |
| Merging two sorted lists | $O(n + m)$ | $O(n + m)$ output | Every element from `first` and `second` is appended exactly once to the result list. |

## Common Beginner Pitfalls

- Underflowing an unsigned index (`std::size_t right = text.size() - 1`) when the string is empty.
- Forgetting the leftover tail elements after one of the two sorted lists finishes first in a merge loop.
- Applying two-pointer elimination when the input is **not** sorted.

## Quick Self-Check

<details><summary>1. In `merge_sorted_lists`, why do we use `<=` (instead of `<`) when comparing `first[i]` and `second[j]`?</summary>
Using `<=` takes tied items from `first` before `second`, making the merge **stable** — preserving original relative order when equal keys come from earlier halves.
</details>

<details><summary>2. What guarantees the `is_palindrome` loop always terminates cleanly?</summary>
Every iteration either returns early or strictly decreases `right - left` (by 2), ensuring termination in at most $\lfloor n / 2 \rfloor$ steps.
</details>
