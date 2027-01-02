---
title: Lexicographically Minimal String Rotation
---

## Everyday Observation & Mental Model

Imagine writing the letters of a word around a paper ring (a **necklace**) so you can start reading from any letter around the loop. Among all `n` cyclic shifts, which starting index produces the **earliest alphabetical string**?

**Booth's Algorithm** (or **Two-Pointer minimal rotation**) finds that exact starting index in **$O(n)$ time** — without allocating or sorting all `n` rotated strings ($O(n^2)$)!

## Before You Start

Read **String** and **Two Pointers** first. Pair with **Lyndon Factorization** for an alternate Duval-based linear solution.

## Worked Trace

Find the minimal rotation of `"dcab"` (`n = 4`, rotations: `"dcab"`, `"cabd"`, `"abdc"`, `"bdca"`):
- Comparing two candidate starts `i = 0` and `j = 1` with match offset `k = 0`:
  - `'d' > 'c'`: skip `i` past `i + k` → `i = 1`, `j = 2`.
  - `'c' > 'a'`: skip `i` → `i = 2`, `j = 3`.
  - `'a' < 'b'`: skip `j` → `j = 4` (done!).
- Winning start index: **`2`** (`"abdc"`).

```mermaid
flowchart LR
    C["Candidates i=0, j=1, offset k=0"] --> M["Mismatch at offset k!"]
    M -->|"s[i+k] > s[j+k]"| SI["Eliminate i..i+k (i += k + 1)"]
    M -->|"s[i+k] < s[j+k]"| SJ["Eliminate j..j+k (j += k + 1)"]
```

Every time two candidates tie for `k` letters and then mismatch, the losing candidate **and all `k` offsets behind it** lose simultaneously!

## Counterexample: When It Breaks

Advancing `i += 1` instead of **`i += k + 1`** on mismatch turns the algorithm into $O(n^2)$ on `"aaaa...ab"`! Jumping the full matched span `k + 1` is what makes the loop linear.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <cstddef>
#include <string>

// Returns starting index of the lexicographically minimal cyclic rotation in O(n) time, O(1) extra space.
std::size_t minimal_rotation_index(const std::string& s) {
    std::size_t n = s.size();
    if (n <= 1) {
        return 0;
    }
    std::size_t i = 0;
    std::size_t j = 1;
    std::size_t k = 0;
    while (i < n && j < n && k < n) {
        char a = s[(i + k) % n];
        char b = s[(j + k) % n];
        if (a == b) {
            ++k;
        } else {
            if (a > b) {
                i += k + 1;
            } else {
                j += k + 1;
            }
            if (i == j) {
                ++j;
            }
            k = 0;
        }
    }
    return std::min(i, j);
}
```

## Complexity Intuition

| Operation (`n = len(s)`) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Minimal rotation (above) | $O(n)$ | $O(1)$ | Uses modulo wrap instead of copying `s + s`; each reset advances `i + j` by `k + 1`. |

## Common Beginner Pitfalls

- Forgetting `if (i == j) ++j;` after jumping (comparing a candidate against itself loops `k` up to `n` prematurely!).
- Leaving `k` non-zero after jumping `i` or `j` (`k = 0` reset is required!).
- Returning `s[i:] + s[:i]` before checking `i < n` and `j < n` (return `min(i, j)`!).

## Quick Self-Check

<details><summary>1. Why is it safe to jump `i` all the way to `i + k + 1` when `s[i + k] > s[j + k]`?</summary>
For any offset `d` in `0..k`, starting at `i + d` matches `j + d` for `k - d` characters and then hits `s[i + k] > s[j + k]`, so `j + d` beats `i + d` automatically!
</details>

<details><summary>2. What does `minimal_rotation_index("aaaa")` return?</summary>
`0` — all characters match, so `k` reaches `n` and `min(0, 1)` returns `0`.
</details>
