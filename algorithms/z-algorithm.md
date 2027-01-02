---
title: Z Algorithm
---

## Everyday Observation & Mental Model

For every position `i` inside a string `s`, ask: **"How many characters starting at `i` match the very beginning (`prefix`) of `s`?"** That array of match lengths is called the **Z-array** (`z[i]`).

Instead of comparing from scratch at every `i`, the **Z Algorithm** remembers the rightmost matched box `[l, r]` (a copy of `s[0 .. r - l]`). Whenever `i <= r`, we **copy a mirrored hint** `z[i - l]` capped at `r - i + 1` and only compare characters past `r` — keeping total work strictly **$O(n)$**!

## Before You Start

Read **String Matching** first. To search `pattern` inside `text`, simply run the Z Algorithm on `pattern + sentinel + text` and collect every position where `z[i] == len(pattern)`!

## Worked Trace

Compute `z` for `s = "aabxaab"`:
- `z[0] = 0` (by convention; some texts define `z[0] = n`).
- `i = 1`: `s[1]='a' == s[0]='a'`, `s[2]='b' != s[1]='a'` → `z[1] = 1`, box `[1, 1]`.
- `i = 2`: `'b' != 'a'` → `z[2] = 0`.
- `i = 3`: `'x' != 'a'` → `z[3] = 0`.
- `i = 4`: matches `s[0..2] = "aab"` → `z[4] = 3`, box `[4, 6]`.
- `i = 5`: inside `[4, 6]`! Mirrors `z[5 - 4] = z[1] = 1`, cap `6 - 5 + 1 = 2` → `z[5] = 1`.
- `i = 6`: inside `[4, 6]`! Mirrors `z[2] = 0` → `z[6] = 0`.

```mermaid
flowchart LR
    B["Rightmost Z-box [l=4, r=6] matches s[0..2]"] --> M["i=5 mirrors z[5-4]=z[1]=1"]
```

Result: `[0, 1, 0, 0, 3, 1, 0]`.

## Counterexample: When It Breaks

Concatenating `pattern + text` **without a unique sentinel** (e.g., `'\0'` or a character guaranteed absent from both strings) allows a match to **bleed across the boundary**! For `pattern = "aa"` and `text = "ab"`, `"aaab"` gives `z[1] = 2 == len(pattern)` even though `"aa"` does not sit inside `"ab"` at all!

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <cstddef>
#include <string>
#include <vector>

std::vector<std::size_t> compute_z(const std::string& s) {
    std::size_t n = s.size();
    std::vector<std::size_t> z(n, 0);
    std::size_t l = 0;
    std::size_t r = 0;
    for (std::size_t i = 1; i < n; ++i) {
        if (i <= r) {
            z[i] = std::min(r - i + 1, z[i - l]);
        }
        while (i + z[i] < n && s[z[i]] == s[i + z[i]]) {
            ++z[i];
        }
        if (i + z[i] > 0 && i + z[i] - 1 > r) {
            l = i;
            r = i + z[i] - 1;
        }
    }
    return z;
}
```

## Complexity Intuition

| Operation (`n = len(s)`) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| `compute_z` | $O(n)$ | $O(n)$ output | Every character comparison inside the `while` either mismatches (once per `i`) or pushes `r` strictly right (at most `n` times total). |

## Common Beginner Pitfalls

- Omitting `min(r - i + 1, z[i - l])` — reading past the known Z-box `[l, r]` assumes unverified characters match!
- Updating `r = i + z[i] - 1` when `z[i] == 0` in C++ with unsigned `std::size_t` (underflows if `i == 0`, guarded safely here since `i >= 1`).
- Forgetting the sentinel character when combining `pattern + sentinel + text`.

## Quick Self-Check

<details><summary>1. Why does the inner `while` loop execute only $O(n)$ times across all `i`?</summary>
Whenever `s[z[i]] == s[i + z[i]]` succeeds past `r`, the right boundary `r` strictly increases. Since `r < n` always, total successful extensions cannot exceed `n`.
</details>

<details><summary>2. How does the sentinel prevent false matches in `pattern + sentinel + text`?</summary>
Because the sentinel never matches any character of `pattern` or `text`, `z[i]` can never cross the boundary separating the pattern copy from the text.
</details>
