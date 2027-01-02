---
title: Aho–Corasick Algorithm
---

## Everyday Observation & Mental Model

Suppose you need to scan a huge log file simultaneously for **`500` banned keywords**. Running **Knuth–Morris–Pratt** `500` separate times re-reads the entire file `500` times!

**Aho–Corasick** puts **all `500` patterns into one single Trie**, then attaches **failure links** (just like KMP's `lps` table, built level-by-level with **Breadth-First Search**!). When a text character doesn't match the next Trie edge, follow the failure link to the longest matching proper suffix anywhere in the dictionary — scanning the text **just once**!

## Before You Start

Read **Trie**, **Knuth–Morris–Pratt Algorithm**, and **Breadth-First Search** first.

## Worked Trace

Insert dictionary `["he", "she", "hers"]`:
- Trie path `s -> h -> e` ends `"she"`.
- Node `"sh"` fails to `"h"` (longest proper suffix present in the trie!).
- Node `"she"` fails to **`"he"`** — so reading `"she"` matches **BOTH** `"she"` AND `"he"` in one pass (by summing output counts along failure links during BFS!).

```mermaid
flowchart LR
    R["root"] -->|h| H["h"] -->|e| HE["he (out=1)"] -->|r| HER["her"] -->|s| HERS["hers (out=1)"]
    R -->|s| S["s"] -->|h| SH["sh"] -->|e| SHE["she (out=1+1=2)"]
    SH -. "fail" .-> H
    SHE -. "fail" .-> HE
```

## Counterexample: When It Breaks

Checking only `out[state] > 0` **without propagating failure-link outputs** (`out[v] += out[fail[v]]`) misses embedded suffix patterns! Scanning `"ushers"` against `["he", "she", "hers"]` would report `"she"` and `"hers"` yet silently miss **`"he"`**!

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <map>
#include <queue>
#include <string>
#include <vector>

class AhoCorasick {
    struct Node {
        std::map<char, int> next;
        int fail = 0;
        int match_count = 0;
    };
    std::vector<Node> nodes_;
    bool built_ = false;

public:
    AhoCorasick() {
        nodes_.push_back(Node{});
    }

    void add_pattern(const std::string& pat) {
        if (pat.empty()) return;
        int u = 0;
        for (char ch : pat) {
            auto it = nodes_[u].next.find(ch);
            if (it == nodes_[u].next.end()) {
                int fresh = static_cast<int>(nodes_.size());
                nodes_.push_back(Node{});
                nodes_[u].next[ch] = fresh;
                u = fresh;
            } else {
                u = it->second;
            }
        }
        nodes_[u].match_count += 1;
        built_ = false;
    }

    void build() {
        std::queue<int> q;
        for (auto& [ch, child] : nodes_[0].next) {
            (void)ch;
            nodes_[child].fail = 0;
            q.push(child);
        }
        while (!q.empty()) {
            int u = q.front();
            q.pop();
            for (auto& [ch, v] : nodes_[u].next) {
                int f = nodes_[u].fail;
                while (f != 0 && !nodes_[f].next.count(ch)) {
                    f = nodes_[f].fail;
                }
                auto it = nodes_[f].next.find(ch);
                nodes_[v].fail = (it != nodes_[f].next.end()) ? it->second : 0;
                nodes_[v].match_count += nodes_[nodes_[v].fail].match_count;
                q.push(v);
            }
        }
        built_ = true;
    }

    long long count_all_matches(const std::string& text) {
        if (!built_) build();
        long long total = 0;
        int u = 0;
        for (char ch : text) {
            while (u != 0 && !nodes_[u].next.count(ch)) {
                u = nodes_[u].fail;
            }
            auto it = nodes_[u].next.find(ch);
            u = (it != nodes_[u].next.end()) ? it->second : 0;
            total += nodes_[u].match_count;
        }
        return total;
    }
};
```

## Complexity Intuition

| Phase (`P = sum(len(pat))`, `N = len(text)`) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Build trie + BFS failure links (map) | $O(P \log \lvert\Sigma\rvert)$ | $O(P)$ | Each trie node is visited once in BFS. |
| Count all matches (above) | $O(N \log \lvert\Sigma\rvert)$ | $O(1)$ | Failure-link `while` drops depth at most as often as chars advance it. |

## Common Beginner Pitfalls

- Building failure links with **DFS** instead of **BFS** (failure links depend strictly on shorter-depth nodes already being resolved!).
- Forgetting to propagate `out[v] += out[fail[v]]` (misses suffix-embedded matches).
- Calling `count_all_matches` after adding new patterns without rebuilding (`built_ = false` flag prevents stale links!).

## Quick Self-Check

<details><summary>1. Why must failure links be computed in BFS (level-by-level) order?</summary>
The failure link of node `v` depends on `fail[parent(v)]` (and its shorter ancestors), all of which sit at strictly smaller depth and are guaranteed finished first in BFS.
</details>

<details><summary>2. What if the exact same pattern is added twice?</summary>
Incrementing `match_count += 1` (instead of setting a boolean `true`) preserves multiplicity accurately.
</details>
