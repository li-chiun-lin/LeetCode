---
title: Bracket Sequences
---

## Everyday Observation & Mental Model

Imagine writing nested chapters and sub-notes using pairs of opening `<` and closing `>` folders. Every folder opened must eventually close — and you can never close a folder when zero folders are currently open!

For a **single bracket type**, one integer `balance` tracks everything: `+1` on open, `-1` on close. It is balanced iff:
1. `balance` **never drops below `0`** at any prefix, AND
2. `balance` finishes at **`0`** at the very end!

For **multiple bracket types** (`()`, `[]`, `{}`), order of nesting matters too — so replace the counter with a **Stack** pushing expected closing symbols.

## Before You Start

Read **Stack** and **String** first.

## Worked Trace

Trace running `balance` on `"(()())"`:

| Char | `(` | `(` | `)` | `(` | `)` | `)` |
| --- | --- | --- | --- | --- | --- | --- |
| `balance` | `1` | `2` | `1` | `2` | `1` | **`0`** |

```mermaid
flowchart LR
    B0["0"] -->|(| B1["1"] -->|(| B2["2"] -->|)| B1b["1"] -->|(| B2b["2"] -->|)| B1c["1"] -->|)| B0b["0 (balanced!)"]
```

Never negative, ends at `0` → **balanced**!

## Counterexample: When It Breaks

Two classic failures:
1. Checking only the **final count** fails on `")("`: total opens (`1`) equals total closes (`1`), yet prefix `")"` drops `balance` to **`-1`**!
2. Using a **single counter** for **multiple** bracket types fails on `"([)]"`: both counts balance to `0`, yet `'['` is still open when `')'` arrives! Use a **Stack**.

## Standalone Reference Implementation

### C++

```cpp
#include <string>
#include <vector>

bool is_balanced_nested(const std::string& expr) {
    std::vector<char> expected_close;
    for (char ch : expr) {
        if (ch == '(') expected_close.push_back(')');
        else if (ch == '[') expected_close.push_back(']');
        else if (ch == '{') expected_close.push_back('}');
        else if (ch == ')' || ch == ']' || ch == '}') {
            if (expected_close.empty() || expected_close.back() != ch) {
                return false;
            }
            expected_close.pop_back();
        }
    }
    return expected_close.empty();
}

// Single-type balance check returning maximum nesting depth, or -1 if unbalanced.
int max_nesting_depth(const std::string& parens) {
    int depth = 0;
    int best = 0;
    for (char ch : parens) {
        if (ch == '(') {
            ++depth;
            if (depth > best) best = depth;
        } else if (ch == ')') {
            --depth;
            if (depth < 0) return -1;
        }
    }
    return depth == 0 ? best : -1;
}
```

## Complexity Intuition

| Operation (`n = len(expr)`) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Multi-type stack check | $O(n)$ | $O(n)$ | Each opener is pushed once and popped at most once. |
| Single-type depth counter | $O(n)$ | $O(1)$ | Tracks only `depth` and `best`. |

## Common Beginner Pitfalls

- Returning `true` for leftover unclosed openers (e.g., `"((("`) by forgetting `expected_close.empty()`.
- Popping from an empty stack on an unmatched closing symbol.
- Using a single counter for mixed bracket types.

## Quick Self-Check

<details><summary>1. Why does pushing the *expected closing* character simplify the stack check?</summary>
On any closing bracket you simply compare `stack.pop() == ch` directly instead of maintaining a second lookup table to match openers against closers.
</details>

<details><summary>2. What two rules characterize every balanced single-type bracket string?</summary>
Prefix balance never drops below `0`, and total final balance equals `0`.
</details>
