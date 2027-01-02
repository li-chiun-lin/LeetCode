---
title: Manacher
---

## Everyday Observation & Mental Model

Imagine holding a pocket mirror over every character of a word to measure how far left and right it reflects identically (a **palindrome**). Checking both odd centers (`"aba"`) and even centers (`"abba"`) from scratch takes $O(n^2)$!

**Manacher's Algorithm** achieves **$O(n)$** using two clever tricks:
1. Insert separators (`#` between characters: `"abba"` → `"^#a#b#b#a#$"`) so **every** palindrome — odd or even — has a single character center!
2. Track the rightmost palindrome `[center - radius, center + radius]`: any position `i` inside it **mirrors** `2 * center - i` to jump ahead immediately without re-checking already-verified pairs!

## Before You Start

Read **String** first. Compare with **Z Algorithm** (both reuse a rightmost verified span to achieve linear time!).

## Worked Trace

Transform `"abba"` → `"^#a#b#b#a#$"` (with distinct sentinels `'^'` and `'$'` so bounds checks vanish!).
- At center `'#'` between the two `'b'`s (index `5`): matches `'b'=='b'`, `'#'=='#'`, `'a'=='a'`, `'#'=='#'` → **radius `4`**, which maps straight to original length **`4`**!

```mermaid
flowchart LR
    T["'abba' -> '^#a#b#b#a#$'"] --> C["Center index 5 ('#')"] --> R["Radius p[5] = 4 => length 4 palindrome!"]
```

## Counterexample: When It Breaks

Running Manacher without **distinct** sentinels (or explicit bounds checks) lets the expansion loop walk right off both ends of the string! Also, forgetting to handle the **empty string** (`""`) or choosing a separator `'#'` that **appears inside the input** breaks length decoding (still works if you compare only transformed chars against transformed chars — wait, using sentinel characters guaranteed absent or checking `transformed` index parity avoids any ambiguity!). Actually, any separator `sep` works mathematically **even if it appears in the input** as long as original chars always sit at odd indices and separators at even indices (only the outer end sentinels must be distinct)!

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <cstddef>
#include <string>
#include <vector>

// Returns (best_length, start_index) of the longest palindromic substring in O(n).
std::pair<std::size_t, std::size_t> longest_palindromic_span(const std::string& s) {
    if (s.empty()) {
        return {0, 0};
    }
    // Encode with non-colliding integer tokens so arbitrary byte inputs work safely.
    std::vector<int> t;
    t.reserve(s.size() * 2 + 3);
    t.push_back(-2); // left sentinel
    t.push_back(-1); // separator
    for (unsigned char ch : s) {
        t.push_back(static_cast<int>(ch));
        t.push_back(-1);
    }
    t.push_back(-3); // right sentinel

    std::size_t m = t.size();
    std::vector<std::size_t> p(m, 0);
    std::size_t center = 0;
    std::size_t right = 0;
    std::size_t best_len = 0;
    std::size_t best_center = 0;

    for (std::size_t i = 1; i + 1 < m; ++i) {
        if (i < right) {
            std::size_t mirror = 2 * center - i;
            p[i] = std::min(right - i, p[mirror]);
        }
        while (t[i + 1 + p[i]] == t[i - 1 - p[i]]) {
            ++p[i];
        }
        if (i + p[i] > right) {
            center = i;
            right = i + p[i];
        }
        if (p[i] > best_len) {
            best_len = p[i];
            best_center = i;
        }
    }
    std::size_t start = (best_center - best_len) / 2;
    return {best_len, start};
}
```

## Complexity Intuition

| Operation (`n = len(s)`) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Manacher's algorithm | $O(n)$ | $O(n)$ | Every successful character match inside `while` pushes `right` forward at most `2n` times total. |

## Common Beginner Pitfalls

- Using literal `'#'`, `'^'`, `'$'` characters that might collide with input text (using integer sentinel tokens `-1, -2, -3` avoids collisions completely!).
- Forgetting `min(right - i, p[mirror])` (mirrors past the verified boundary `right`!).
- Computing `best_center - best_len` without dividing by `2` to map back to the original string index.

## Quick Self-Check

<details><summary>1. Why does Manacher transform `"abba"` with separators between every character?</summary>
Separators give **even-length** palindromes a real center (the separator between the middle pair), unifying odd and even handling into one single loop.
</details>

<details><summary>2. Why must the left and right outer sentinels be *different* (`-2` vs `-3`)?</summary>
So the expansion `while` loop stops automatically at the string boundaries without ever matching the left sentinel to the right sentinel!
</details>
