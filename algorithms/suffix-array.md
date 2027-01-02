---
title: Suffix Array
---

## Everyday Observation & Mental Model

Imagine writing down every possible **suffix** (ending slice) of a word like `"banana"` on index cards and sorting those cards alphabetically. Now you don't need to store all the cards — just store each suffix's **starting index** in an integer array!

That sorted list of starting indices is a **suffix array**. Because every substring is a **prefix of some suffix**, **Binary Search** over a suffix array finds any pattern of length `m` inside text of length `n` in **$O(m \log n)$** using compact memory!

## Before You Start

Read **String**, **Sorting**, and **Binary Search** first.

## Worked Trace

Build the suffix array of `"banana"` (`n = 6`):

| Rank | Starting index | Suffix |
| --- | --- | --- |
| `0` | `5` | `"a"` |
| `1` | `3` | `"ana"` |
| `2` | `1` | `"anana"` |
| `3` | `0` | `"banana"` |
| `4` | `4` | `"na"` |
| `5` | `2` | `"nana"` |

```mermaid
flowchart LR
    SA["Suffix Array: [5, 3, 1, 0, 4, 2]"] --> BS["Binary search for prefix 'ana' -> ranks 1..2!"]
```

Suffix array: **`[5, 3, 1, 0, 4, 2]`**. Notice all suffixes starting with `"ana"` sit **right next to each other**!

## Counterexample: When It Breaks

Building a suffix array by calling `sort` directly on string slices `s[i:]` compares up to $O(n)$ characters per comparison and allocates $O(n^2)$ memory — turning into **$O(n^2 \log n)$** on `"aaaa...a"`! Prefix-doubling (comparing ranks of lengths `1, 2, 4, 8, ...`) builds it in **$O(n \log n)$** (or $O(n \log^2 n)$ with comparison sort) and **$O(n)$** space.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <cstddef>
#include <numeric>
#include <string>
#include <vector>

// Prefix-doubling suffix array builder in O(n log^2 n) time and O(n) space.
std::vector<std::size_t> build_suffix_array(const std::string& s) {
    std::size_t n = s.size();
    if (n == 0) {
        return {};
    }
    std::vector<std::size_t> sa(n);
    std::iota(sa.begin(), sa.end(), 0);
    std::vector<int> rank(n);
    std::vector<int> tmp(n);
    for (std::size_t i = 0; i < n; ++i) {
        rank[i] = static_cast<unsigned char>(s[i]);
    }
    for (std::size_t k = 1; k < n; k <<= 1) {
        auto cmp = [&](std::size_t a, std::size_t b) {
            if (rank[a] != rank[b]) return rank[a] < rank[b];
            int ra = (a + k < n) ? rank[a + k] : -1;
            int rb = (b + k < n) ? rank[b + k] : -1;
            return ra < rb;
        };
        std::sort(sa.begin(), sa.end(), cmp);
        tmp[sa[0]] = 0;
        for (std::size_t i = 1; i < n; ++i) {
            tmp[sa[i]] = tmp[sa[i - 1]] + (cmp(sa[i - 1], sa[i]) ? 1 : 0);
        }
        rank.swap(tmp);
        if (rank[sa[n - 1]] == static_cast<int>(n - 1)) {
            break;
        }
    }
    return sa;
}
```

## Complexity Intuition

| Construction Method | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Prefix doubling + comparison sort (above) | $O(n \log^2 n)$ | $O(n)$ | `log n` rounds sorting `n` integer-pair keys. |
| Prefix doubling + radix sort | $O(n \log n)$ | $O(n)$ | Linear-time counting sort per round. |
| SA-IS (advanced) | $O(n)$ | $O(n)$ | Induced sorting in linear time. |

## Common Beginner Pitfalls

- Assigning out-of-bounds second half rank `0` instead of `-1` (breaks ordering of shorter suffixes like `"a"` vs `"aa"`!).
- Stopping without early-exit when all `n` ranks are distinct (wasting extra rounds).
- Comparing full slices `s[a:] < s[b:]` inside the sort comparator ($O(n^2)$ memory/time!).

## Quick Self-Check

<details><summary>1. Why must out-of-bounds `rank[i + k]` be `-1` (smaller than every real rank)?</summary>
In alphabetical order, a shorter suffix that ends early (`"a"`) must sort **strictly before** any longer suffix sharing the same prefix (`"ana"`).
</details>

<details><summary>2. How can you search for any pattern `p` of length `m` once `sa` is built?</summary>
Binary search `sa` for the first and last suffixes whose `m`-character prefix matches `p`, in $O(m \log n)$ total time.
</details>
