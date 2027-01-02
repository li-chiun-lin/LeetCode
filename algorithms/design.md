---
title: Design
---

## Everyday Observation & Mental Model

Think of a well-organized café counter. A single drawer cannot do everything well: espresso beans live near the grinder (**fast lookup**), pending orders clip onto a rail (**FIFO order**), and daily receipts drop into a tidy ledger (**append history**).

In software, **Design** means choosing and combining simple data structures intentionally so **every required operation** meets its promised time and memory budget — usually by maintaining a tight **invariant** between two coordinated structures (for example, an array plus a hash table).

## Before You Start

Read **Hash Table**, **Stack**, and **Queue** first. Design combines these building blocks to satisfy custom operation contracts cleanly.

## Worked Trace

Build a tiny **Recent Undoable Notepad Snapshot Store** supporting `save(text)`, `get_latest()`, and `undo()` in $O(1)$, plus `get_version(k)` in $O(1)$ by storing versions inside a dynamic array (stack):

| Operation | Stored versions array | Returned |
| --- | --- | --- |
| `save("draft")` | `["draft"]` | `0` |
| `save("edited")` | `["draft", "edited"]` | `1` |
| `get_version(0)` | `["draft", "edited"]` | `"draft"` |
| `undo()` | `["draft"]` | `"edited"` |
| `get_latest()` | `["draft"]` | `"draft"` |

```mermaid
flowchart LR
    API["Public API Contract"] --> S1["Array (O(1) version index)"]
    API --> S2["Stack top (O(1) latest & undo)"]
```

## Counterexample: When It Breaks

Suppose you add a fourth requirement: `delete_by_id(id)` in **$O(1)$**. A plain array can delete from the *end* in $O(1)$, not from the middle! If you forget to update the hash-table index when swapping the deleted slot with the last element, future lookups point at the wrong slot and break the invariant!

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <optional>
#include <string>
#include <vector>

class SnapshotHistory {
    std::vector<std::string> versions_;

public:
    std::size_t save(std::string text) {
        versions_.push_back(std::move(text));
        return versions_.size() - 1;
    }

    std::optional<std::string> get_latest() const {
        if (versions_.empty()) {
            return std::nullopt;
        }
        return versions_.back();
    }

    std::optional<std::string> get_version(std::size_t version_id) const {
        if (version_id >= versions_.size()) {
            return std::nullopt;
        }
        return versions_[version_id];
    }

    std::optional<std::string> undo() {
        if (versions_.empty()) {
            return std::nullopt;
        }
        std::string removed = std::move(versions_.back());
        versions_.pop_back();
        return removed;
    }
};
```

## Complexity Intuition

| Operation | Time | Extra Space | Why |
| --- | --- | --- | --- |
| `save` | $O(1)$ amortized | $O(1)$ per snapshot (plus text length) | Appends to the end of a dynamic array. |
| `get_latest` / `get_version` / `undo` | $O(1)$ | $O(1)$ | Direct tail/index access with zero shifting. |

## Common Beginner Pitfalls

- Picking the first data structure you know without listing **every** operation's target complexity up front.
- Maintaining two coupled structures (e.g., list + hash map) and forgetting to update both on every mutation path.
- Omitting edge cases: empty container reads, repeated removals, out-of-range IDs.

## Quick Self-Check

<details><summary>1. Why should you list every operation and its target complexity before picking structures?</summary>
Different structures excel at different operations; optimizing one call blindly often makes another required call unexpectedly $O(n)$.
</details>

<details><summary>2. What is the main invariant when pairing a dynamic array with an index hash map?</summary>
For every stored key, `map[key]` must always equal the exact current index of `key` inside the array after every insert, swap, or removal.
</details>
