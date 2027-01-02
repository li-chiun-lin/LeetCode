---
title: Suffix Automaton
---

## Everyday Observation & Mental Model

A string of length `n` can have up to $n(n + 1)/2$ distinct substrings — too many to store one by one! A **Suffix Automaton (SAM)** is the **smallest deterministic finite automaton (DFA)** that accepts every **suffix** of a string `s` (and therefore every **substring** corresponds to a path from the start state!).

Remarkably, it always has at most **`2n - 1` states** and **`3n - 4` transitions** (for `n >= 2`), built online character by character in **$O(n)$** time!

## Before You Start

Read **String** and **Directed Acyclic Graph** first (transitions form a DAG; **suffix links** point to the state of the longest strictly shorter suffix belonging to a different ending-position class).

## Worked Trace

Build a SAM incrementally for `"abb"`:
- Start: state `0` (`len = 0, link = -1`).
- Add `'a'`: state `1` (`len = 1, link = 0`), transition `0 -a-> 1`.
- Add `'b'`: state `2` (`len = 2, link = 0`), transitions `0 -b-> 2`, `1 -b-> 2`.
- Add `'b'`: state `3` (`len = 3`). Following suffix links from `2 -> 0` reaches state `0`, which already has transition `0 -b-> 2` with `len[2] = 2 != len[0] + 1 = 1`! **Clone** state `2` into `4` (`len = 1, link = 0`, copying `2`'s transitions), redirect `link[2] = 4`, `link[3] = 4`, and update `0 -b-> 4`!

```mermaid
flowchart LR
    S0["0 (len 0)"] -->|a| S1["1 (len 1)"]
    S0 -->|b| S4["4 (len 1, clone)"]
    S1 -->|b| S2["2 (len 2)"]
    S4 -->|b| S3["3 (len 3)"]
    S2 -->|b| S3
```

Count distinct non-empty substrings directly from `sum(len[u] - len[link[u]])`:
`(1-0) + (2-1) + (3-1) + (1-0) = 5` (`"a", "b", "ab", "bb", "abb"`)!

## Counterexample: When It Breaks

Updating `p -c-> q` **without cloning** when `len[q] > len[p] + 1` merges unrelated longer substrings into the wrong equivalence class, overcounting or corrupting substring transitions! Whenever `len[p] + 1 != len[q]`, cloning `q` is mandatory.

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <map>
#include <string>
#include <vector>

class SuffixAutomaton {
    struct State {
        std::size_t len = 0;
        int link = -1;
        std::map<char, int> next;
    };
    std::vector<State> st_;
    int last_ = 0;

public:
    SuffixAutomaton() {
        st_.push_back(State{0, -1, {}});
    }

    void extend(char ch) {
        int cur = static_cast<int>(st_.size());
        st_.push_back(State{st_[last_].len + 1, 0, {}});
        int p = last_;
        while (p != -1 && !st_[p].next.count(ch)) {
            st_[p].next[ch] = cur;
            p = st_[p].link;
        }
        if (p == -1) {
            st_[cur].link = 0;
        } else {
            int q = st_[p].next[ch];
            if (st_[p].len + 1 == st_[q].len) {
                st_[cur].link = q;
            } else {
                int clone = static_cast<int>(st_.size());
                st_.push_back(State{st_[p].len + 1, st_[q].link, st_[q].next});
                while (p != -1 && st_[p].next[ch] == q) {
                    st_[p].next[ch] = clone;
                    p = st_[p].link;
                }
                st_[q].link = clone;
                st_[cur].link = clone;
            }
        }
        last_ = cur;
    }

    long long count_distinct_substrings() const {
        long long total = 0;
        for (std::size_t i = 1; i < st_.size(); ++i) {
            total += static_cast<long long>(st_[i].len - st_[st_[i].link].len);
        }
        return total;
    }
};
```

## Complexity Intuition

| Measure (`n = len(s)`) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Build SAM (dict/map transitions) | $O(n \log \lvert\Sigma\rvert)$ ($O(n)$ fixed array) | $O(n)$ states | At most `2n - 1` states and `3n - 4` edges. |
| Count distinct substrings | $O(n)$ | $O(1)$ | Sums `len[i] - len[link[i]]` across states. |

## Common Beginner Pitfalls

- Assigning a reference/pointer to `q`'s transition map instead of cloning it when splitting a state (sharing transitions corrupts both states!).
- Skipping the `clone` branch when `len[p] + 1 != len[q]`.
- Treating suffix-link jumps as regular forward character transitions.

## Quick Self-Check

<details><summary>1. Why does `count_distinct_substrings` sum `len[i] - len[link[i]]`?</summary>
Each non-root state `i` owns a contiguous range of substring lengths `(len[link[i]], len[i]]` sharing the same ending-position set, and those sets partition all distinct non-empty substrings cleanly!
</details>

<details><summary>2. What is the maximum number of states in a SAM for a string of length `n >= 2`?</summary>
At most `2n - 1` states — linear, even though there are quadratically many substrings.
</details>
