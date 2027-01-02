---
title: Palindromic Tree
---

## Everyday Observation & Mental Model

A **Palindromic Tree** (often called an **eertree**) is a specialized **Tree** (technically two rooted trees!) whose **nodes** represent every **distinct palindromic substring** of a string `s`:
- **Root `0` (even root, `len = 0`):** empty palindrome; adding character `c` on both sides creates `"cc"` (`len = 2`).
- **Root `1` (odd root, `len = -1`):** imaginary length `-1`; adding `c` creates single letter `"c"` (`len = 1`).
- **Edge `u -c-> v`:** wrapping node `u`'s palindrome with `c` on both ends (`c + u + c`).
- **Suffix link `link[u]`:** jumps to the longest **proper palindromic suffix** of `u`!

A string of length `n` has at most **`n` distinct palindromic substrings**, so the tree always has at most **`n + 2` nodes**!

## Before You Start

Read **Tree** and **Manacher** first. Notice how clean and compact eertree is compared to storing all palindromes!

## Worked Trace

Insert characters of `"aba"` one by one:
- Initially: node `0` (`len=0, link=1`), node `1` (`len=-1, link=1`).
- `'a'`: wrap node `1` → node `2` (`"a"`, `len=1, link=0`).
- `'b'`: wrap node `1` → node `3` (`"b"`, `len=1, link=0`).
- `'a'`: `s[2] == 'a'`, check node `3` (`"b"`, `2 - 1 - 1 = 0`, `s[0] == 'a'`!) → wrap node `3` → node `4` (`"aba"`, `len=3, link=2`).

```mermaid
flowchart TD
    R1["odd root (len=-1)"] -->|a| A["'a' (len=1)"]
    R1 -->|b| B["'b' (len=1)"]
    B -->|a| ABA["'aba' (len=3)"]
```

Total distinct non-empty palindromes: **`3`** (`nodes - 2` = `5 - 2 = 3`: `"a"`, `"b"`, `"aba"`!).

## Counterexample: When It Breaks

Using only a single root (`len = 0`) cannot generate odd-length palindromes (`"a"`, `"aba"`), because wrapping `len = 0` adds `2` characters every time (`0 -> 2 -> 4 -> ...`). The imaginary `len = -1` root guarantees `-1 + 2 = 1`!

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <map>
#include <string>
#include <vector>

class PalindromicTree {
    struct Node {
        int len;
        int link;
        std::map<char, int> next;
    };
    std::string s_;
    std::vector<Node> nodes_;
    int last_ = 0;

    int find_link(int u, std::size_t pos) const {
        while (true) {
            int l = nodes_[u].len;
            if (pos >= static_cast<std::size_t>(l + 1) && s_[pos - static_cast<std::size_t>(l + 1)] == s_[pos]) {
                return u;
            }
            u = nodes_[u].link;
        }
    }

public:
    PalindromicTree() {
        nodes_.push_back(Node{0, 1, {}});  // node 0: even root (len 0)
        nodes_.push_back(Node{-1, 1, {}}); // node 1: odd root (len -1)
    }

    void push_back(char ch) {
        std::size_t pos = s_.size();
        s_.push_back(ch);
        int cur = find_link(last_, pos);
        auto it = nodes_[cur].next.find(ch);
        if (it == nodes_[cur].next.end()) {
            int fresh = static_cast<int>(nodes_.size());
            nodes_.push_back(Node{nodes_[cur].len + 2, 0, {}});
            if (nodes_[fresh].len == 1) {
                nodes_[fresh].link = 0;
            } else {
                int link_parent = find_link(nodes_[cur].link, pos);
                nodes_[fresh].link = nodes_[link_parent].next[ch];
            }
            nodes_[cur].next[ch] = fresh;
            last_ = fresh;
        } else {
            last_ = it->second;
        }
    }

    std::size_t distinct_count() const {
        return nodes_.size() - 2;
    }
};
```

## Complexity Intuition

| Operation (`n = len(s)`) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Append `n` chars (map transitions) | $O(n \log \lvert\Sigma\rvert)$ ($O(n)$ fixed array) | $O(n)$ | At most `n + 2` nodes; amortized `find_link` steps are $O(n)$ total. |

## Common Beginner Pitfalls

- Checking `pos - l - 1` directly with unsigned `size_t` in C++ (underflows when `pos < l + 1`! Guard with `pos >= static_cast<std::size_t>(l + 1)` — note when `l == -1`, `l + 1 == 0`, so `pos >= 0` holds and `s_[pos] == s_[pos]` terminates!).
- Forgetting to set `link[fresh] = 0` when `new_len == 1` (single-character palindromes link to even root `0`, not back to odd root `1`).
- Forgetting to subtract the `2` sentinel roots when reporting `distinct_count()`.

## Quick Self-Check

<details><summary>1. Why does the `find_link` loop always terminate when `u` reaches node `1` (`len = -1`)?</summary>
At `len = -1`, `pos - (-1) - 1 == pos`, so the comparison becomes `s[pos] == s[pos]`, which is unconditionally true!
</details>

<details><summary>2. At most how many distinct non-empty palindromic substrings can any string of length `n` contain?</summary>
At most **`n`**, because appending one character can create at most one new longest palindromic suffix (every shorter one appeared earlier by mirror symmetry).
</details>
