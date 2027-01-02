---
title: Floyd's Cycle Finding Algorithm
---

## Everyday Observation & Mental Model

Imagine two runners jogging on a path that might eventually loop into a circular track. One runner (**tortoise**) jogs `1` step per second; the other (**hare**) sprints `2` steps per second. If the path ends, the hare hits the finish line first. If the path loops into a track, the hare closes the gap by `1` step every second and **must** eventually lap the tortoise inside the loop!

**Floyd's Cycle Finding Algorithm** detects cycles — and even finds the **exact entry node** of the cycle — using only **$O(1)$ extra memory** (no `visited` hash set!).

## Before You Start

Read **Linked List** and **Two Pointers** first. It applies to any chain where every node has at most one `next` link (linked lists or functional graphs `x -> f(x)`).

## Worked Trace

Trace `1 -> 2 -> 3 -> 4 -> 5 -> (back to 3)`:

| Step | Tortoise (`+1`) | Hare (`+2`) |
| --- | --- | --- |
| Start | `1` | `1` |
| 1 | `2` | `3` |
| 2 | `3` | `5` |
| 3 | `4` | `4` *(meet!)* |

```mermaid
flowchart LR
    N1["1"] --> N2["2"] --> N3["3 (entry)"] --> N4["4 (meet)"] --> N5["5"] --> N3
```

**Finding the entry node:** once they meet (`4`), place one pointer back at `head` (`1`) and move **both** forward `1` step at a time:
- `(1, 4)` → `(2, 5)` → `(3, 3)` → **entry node is `3`**!

## Counterexample: When It Breaks

Running the pointer check `while hare.next:` without checking **`hare != nullptr` first** crashes immediately on even-length non-cyclic lists (`1 -> 2 -> null`): after step 1, `hare` becomes `null`, and accessing `hare.next` throws a null-pointer error! Always test `hare != nullptr && hare.next != nullptr`.

## Standalone Reference Implementation

### C++

```cpp
struct LoopNode {
    int value;
    LoopNode* next = nullptr;
};

// Returns entry node of the cycle, or nullptr if the chain terminates.
LoopNode* find_cycle_entry(LoopNode* head) {
    LoopNode* slow = head;
    LoopNode* fast = head;
    while (fast != nullptr && fast->next != nullptr) {
        slow = slow->next;
        fast = fast->next->next;
        if (slow == fast) {
            LoopNode* entry = head;
            while (entry != slow) {
                entry = entry->next;
                slow = slow->next;
            }
            return entry;
        }
    }
    return nullptr;
}
```

## Complexity Intuition

| Measure (`n` reachable nodes) | Floyd's Algorithm | `visited` Hash Set | Why |
| --- | --- | --- | --- |
| Time | $O(n)$ | $O(n)$ average | Hare closes gap by 1 per step inside the cycle. |
| Extra Space | $O(1)$ | $O(n)$ | Uses only 3 pointer variables. |

## Common Beginner Pitfalls

- Checking `slow == fast` **before** advancing on the initial step (they both start at `head`!).
- Comparing **node values** instead of **node identity/addresses** (`slow == fast` pointers in C++): two distinct nodes can share the same value without forming a cycle!
- Missing the `fast != nullptr && fast->next != nullptr` guard.

## Quick Self-Check

<details><summary>1. Why must we compare pointer identity (`is` / `==` on pointers) rather than node values?</summary>
A straight list `5 -> 5 -> null` has duplicate values yet zero cycle; only revisiting the **exact same node object** proves a cycle exists.
</details>

<details><summary>2. Why does the tortoise-and-hare loop terminate in linear time when a cycle of length `C` exists?</summary>
Once both pointers are inside the cycle, each step decreases the hare-to-tortoise distance around the loop by `1` modulo `C`, so they must meet within at most `C` iterations.
</details>
