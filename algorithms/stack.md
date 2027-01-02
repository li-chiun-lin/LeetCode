---
title: Stack
---

## Everyday Observation & Mental Model

Imagine washing ceramic dinner plates and setting them down one on top of another in a narrow cupboard. When dinner starts, the plate you take off the top is always the **last** one you put down.

A **stack** enforces this exact **Last-In, First-Out (LIFO)** rule. You interact strictly with one end — the **top** — using three operations: `push` (place on top), `pop` (remove from top), and `peek` (look at the top without removing it).

## Before You Start

No prior data structure is required. A dynamic **Array** (append/pop at the end) or a **Linked List** (insert/remove at the head) can implement a stack effortlessly.

## Worked Trace

Simulate browser "Back" history as a reader moves between pages:

| Action | Top of stack (rightmost) | Stack contents |
| --- | --- | --- |
| Visit `"home"` | `"home"` | `["home"]` |
| Visit `"books"` | `"books"` | `["home", "books"]` |
| Visit `"maps"` | `"maps"` | `["home", "books", "maps"]` |
| Click **Back** (pop) | `"books"` returned | `["home", "books"]` |
| Visit `"weather"` | `"weather"` | `["home", "books", "weather"]` |

```mermaid
flowchart TB
    T["Top: 'weather'"] --- B["'books'"] --- H["Bottom: 'home'"]
```

Notice why your computer also uses a **call stack** behind the scenes: whenever function A calls function B, B must finish and pop before A resumes.

## Counterexample: When It Breaks

Using a stack to run a fair ticket-counter line fails immediately: the very first customer who arrived gets stuck at the bottom while latecomers are served first. Any task requiring **oldest-first** fairness needs a **Queue**, not a stack.

## Standalone Reference Implementation

### C++

```cpp
#include <optional>
#include <vector>

template <typename T>
class ArrayStack {
    std::vector<T> data_;

public:
    void push(const T& value) {
        data_.push_back(value);
    }

    std::optional<T> pop() {
        if (data_.empty()) {
            return std::nullopt;
        }
        T top = data_.back();
        data_.pop_back();
        return top;
    }

    std::optional<T> peek() const {
        if (data_.empty()) {
            return std::nullopt;
        }
        return data_.back();
    }

    bool empty() const {
        return data_.empty();
    }
};
```

## Complexity Intuition

| Operation | Time | Why |
| --- | --- | --- |
| `push` | $O(1)$ amortized | Appends to the end of the backing dynamic array. |
| `pop` | $O(1)$ | Removes the last slot — zero shifting required. |
| `peek` / `empty` | $O(1)$ | Reads the last slot or length directly. |

Space complexity is $O(n)$ for $n$ currently stacked items.

## Common Beginner Pitfalls

- Calling `pop()` or `peek()` on an empty stack without guarding with `empty()`.
- Choosing the **front** (index `0`) of an array as the stack top instead of the back — turning every `push`/`pop` into an $O(n)$ shift.
- Mixing up nested-order checks (stack) with level-by-level exploration (**Queue**).

## Quick Self-Check

<details><summary>1. Why does backing a stack with the end of a dynamic array beat using index `0`?</summary>
Adding or removing at the end touches zero neighboring slots ($O(1)$ amortized), whereas inserting or deleting at index `0` shifts all remaining elements ($O(n)$).
</details>

<details><summary>2. What output order do you get if you push `1, 2, 3, 4` onto a stack and then pop everything?</summary>
`4, 3, 2, 1` — the exact reverse order (LIFO).
</details>
