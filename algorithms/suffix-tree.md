---
title: Suffix Tree
---

## Everyday Observation & Mental Model

Imagine putting **every suffix** of a word into a **Trie**, and then **compressing** any chain of single-child nodes into one single edge labeled with a `(start, end)` slice of the original text!

That compressed suffix trie is a **Suffix Tree**. Because it stores only `(start, end)` index pairs on edges (never copying substrings!), a string of length `n` uses just **$O(n)$ nodes and $O(n)$ space** — and checks whether a length-`m` pattern appears anywhere in the text in **$O(m)$ time**!

## Before You Start

Read **Trie** and **String** first. Compare with **Suffix Array** (far simpler to code in practice with compact memory) and **Suffix Automaton** (minimal DAG version).

## Worked Trace

Append a unique terminator `'$'` to `"ab$"` so no suffix is a prefix of another! Suffixes are `"ab$"`, `"b$"`, `"$"`:

```mermaid
flowchart TD
    R["root"] -->|"ab$"| L1["leaf 0"]
    R -->|"b$"| L2["leaf 1"]
    R -->|"$"| L3["leaf 2"]
```

Every root-to-leaf path spells one unique suffix, and every prefix of any path spells a substring!

## Counterexample: When It Breaks

Omitting the unique end sentinel **`'$'`** on `"aba"`: suffixes are `"aba"`, `"ba"`, `"a"`. Now `"a"` is a **prefix** of `"aba"`, so it hides inside an internal edge instead of ending at its own leaf — breaking leaf-count = suffix-count invariants!

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <map>
#include <string>
#include <vector>

// Educational compressed suffix tree storing (start, length) edge slices (O(n^2) build).
// For production O(n) construction, use Ukkonen's algorithm or a Suffix Array.
class SimpleSuffixTree {
    struct Edge {
        std::size_t start;
        std::size_t len;
        int target;
    };
    std::string text_;
    std::vector<std::map<char, Edge>> nodes_;

    int new_node() {
        nodes_.push_back({});
        return static_cast<int>(nodes_.size() - 1);
    }

    void insert_suffix(std::size_t pos) {
        int cur = 0;
        std::size_t i = pos;
        while (i < text_.size()) {
            char ch = text_[i];
            auto it = nodes_[cur].find(ch);
            if (it == nodes_[cur].end()) {
                int leaf = new_node();
                nodes_[cur][ch] = Edge{i, text_.size() - i, leaf};
                return;
            }
            Edge edge = it->second;
            std::size_t k = 0;
            while (k < edge.len && i + k < text_.size() && text_[edge.start + k] == text_[i + k]) {
                ++k;
            }
            if (k == edge.len) {
                cur = edge.target;
                i += k;
            } else {
                int mid = new_node();
                int leaf = new_node();
                nodes_[mid][text_[edge.start + k]] = Edge{edge.start + k, edge.len - k, edge.target};
                nodes_[mid][text_[i + k]] = Edge{i + k, text_.size() - (i + k), leaf};
                it->second = Edge{edge.start, k, mid};
                return;
            }
        }
    }

public:
    explicit SimpleSuffixTree(const std::string& raw) : text_(raw) {
        text_.push_back('\0');
        new_node(); // root 0
        for (std::size_t i = 0; i < text_.size(); ++i) {
            insert_suffix(i);
        }
    }

    bool contains(const std::string& pattern) const {
        if (pattern.empty()) return true;
        int cur = 0;
        std::size_t i = 0;
        while (i < pattern.size()) {
            auto it = nodes_[cur].find(pattern[i]);
            if (it == nodes_[cur].end()) return false;
            const Edge& edge = it->second;
            for (std::size_t k = 0; k < edge.len && i < pattern.size(); ++k, ++i) {
                if (text_[edge.start + k] != pattern[i]) return false;
            }
            cur = edge.target;
        }
        return true;
    }
};
```

## Complexity Intuition

| Operation (`n = len(text)`, `m = len(pattern)`) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Educational insert build (above) | $O(n^2)$ | $O(n)$ nodes | Edges store `(start, len)` slices, never copied strings. |
| Ukkonen's linear build | $O(n)$ | $O(n)$ | Online active-point + suffix-link construction. |
| `contains(pattern)` | $O(m)$ (with `map`: $O(m \log \lvert\Sigma\rvert)$) | $O(1)$ | Walks edges matching one character at a time. |

## Common Beginner Pitfalls

- Storing actual copied edge substrings instead of `(start, length)` indices (blows memory up to $O(n^2)$!).
- Omitting the unique sentinel terminator (`'\0'` — watch out if binary inputs can contain `'\0'`).
- Confusing **Suffix Tree** with a **Suffix Array** when memory constants matter.

## Quick Self-Check

<details><summary>1. Why do compressed suffix trees store `(start, length)` pairs on edges?</summary>
Because every edge label is a contiguous slice of `text`, referencing indices keeps total edge storage $O(n)$ instead of $O(n^2)$!
</details>

<details><summary>2. What is the role of the unique end sentinel?</summary>
It guarantees no suffix is a proper prefix of another suffix, so every suffix ends at its own distinct leaf node.
</details>
