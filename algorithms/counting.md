---
title: Counting
---

## Everyday Observation & Mental Model

Imagine sorting a jar of colored buttons into little bowls — one bowl per color — and writing the number of buttons on each bowl. Suddenly, questions like "which color appears most often?", "how many colors appear exactly once?", or "do two jars contain the exact same mix?" become trivial without re-checking every button pair.

**Counting** replaces repeated scanning with a **frequency table** mapping each distinct item to how many times it occurs.

## Before You Start

Read **Array** and **Hash Table** first. When keys come from a small fixed range (like lowercase ASCII letters `'a'..'z'`), a fixed-size array beats a hash table in speed and memory.

## Worked Trace

Count vote tokens `["red", "blue", "red", "green", "blue", "red"]`:

| Token | Updated counts |
| --- | --- |
| `"red"` | `red: 1` |
| `"blue"` | `red: 1, blue: 1` |
| `"red"` | `red: 2, blue: 1` |
| `"green"` | `red: 2, blue: 1, green: 1` |
| `"blue"` | `red: 2, blue: 2, green: 1` |
| `"red"` | `red: 3, blue: 2, green: 1` |

```mermaid
flowchart LR
    T["Tokens (6 items)"] --> F["Frequency Map"]
    F --> R["red: 3 (winner)"]
    F --> B["blue: 2"]
    F --> G["green: 1"]
```

## Counterexample: When It Breaks

Suppose you try storing counts in a fixed `26`-slot array indexed by `ch - 'a'`, and the input contains an uppercase letter `'A'`, a space `' '`, or an accented letter `'é'`. Subtracting `'a'` produces a **negative or out-of-bounds index**! Use a **Hash Table** whenever the alphabet or key domain is unbounded or mixed.

## Standalone Reference Implementation

### C++

```cpp
#include <optional>
#include <string>
#include <unordered_map>
#include <vector>

std::unordered_map<std::string, int> count_frequencies(const std::vector<std::string>& items) {
    std::unordered_map<std::string, int> freq;
    for (const std::string& item : items) {
        freq[item] += 1;
    }
    return freq;
}

std::optional<std::string> most_frequent(const std::vector<std::string>& items) {
    if (items.empty()) {
        return std::nullopt;
    }
    auto freq = count_frequencies(items);
    std::string best_item = items[0];
    int best_count = 0;
    for (const auto& [item, cnt] : freq) {
        if (cnt > best_count || (cnt == best_count && item < best_item)) {
            best_count = cnt;
            best_item = item;
        }
    }
    return best_item;
}
```

## Complexity Intuition

| Measure (`n` items, `k` distinct) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Frequency map (`Hash Table`) | $O(n)$ average | $O(k)$ | One hash update per input item; one entry stored per distinct key. |
| Fixed alphabet array (size `A`) | $O(n + A)$ | $O(A)$ | Direct array indexing with zero hashing overhead. |

## Common Beginner Pitfalls

- Forgetting tie-breaking rules when returning "the most frequent item" (our helper breaks ties deterministically by alphabetical order).
- Using a `26`-element letter array without checking input casing or non-letter characters.
- Checking `freq[missing]` in C++ `std::unordered_map` by accident, which silently inserts a zero-count entry.

## Quick Self-Check

<details><summary>1. When does a fixed-size counting array beat a hash table?</summary>
When all possible keys fit inside a small, known contiguous range (such as bytes `0..255` or lowercase ASCII `'a'..'z'`), avoiding hashing overhead and dynamic allocations.
</details>

<details><summary>2. Why does the tie-break `item < best_item` matter in `most_frequent`?</summary>
Hash-table iteration order is unspecified (in C++), so an explicit tie-break guarantees deterministic results across runs and languages.
</details>
