---
title: Doubly-Linked List
---

## Everyday Observation & Mental Model

Imagine train cars hooked together with latches at **both** the front and back of every car. Standing beside any car, you can walk forward to the next car **or** backward to the previous car — and uncouple that single car smoothly without hunting from the locomotive!

A **doubly-linked list** specializes **Linked List** by giving every node both `prev` and `next` pointers.

## Before You Start

Read **Linked List** first so rewiring `next` pointers already feels comfortable. Doubly-linked lists are ideal for O(1) node removal, undo/redo cursors, and bounded-capacity eviction caches.

## Worked Trace

Remove middle node `B` from `head <-> A <-> B <-> C <-> tail` (using dummy sentinel endpoints so zero null checks are needed!):

1. Read `left = B.prev` (`A`) and `right = B.next` (`C`).
2. Set `left.next = right`.
3. Set `right.prev = left`.

```mermaid
flowchart LR
    A["A"] <-->|"rewired"| C["C"]
    B["B (unlinked)"]
```

Result: `head <-> A <-> C <-> tail` in **$O(1)$** — no scan required!

## Counterexample: When It Breaks

Removing a node `B` **without** sentinel head/tail nodes forces four brittle cases (removing the only node, removing `head`, removing `tail`, removing a middle node). Missing any single `if (node.prev != nullptr)` crashes with a null-pointer dereference! Two dummy sentinel nodes eliminate all four branches cleanly.

## Standalone Reference Implementation

### C++

```cpp
struct DNode {
    int key;
    DNode* prev = nullptr;
    DNode* next = nullptr;
};

class DoublyLinkedList {
    DNode head_{0};
    DNode tail_{0};

public:
    DoublyLinkedList() {
        head_.next = &tail_;
        tail_.prev = &head_;
    }

    ~DoublyLinkedList() {
        DNode* curr = head_.next;
        while (curr != &tail_) {
            DNode* nxt = curr->next;
            delete curr;
            curr = nxt;
        }
    }

    DoublyLinkedList(const DoublyLinkedList&) = delete;
    DoublyLinkedList& operator=(const DoublyLinkedList&) = delete;

    DNode* push_back(int key) {
        DNode* node = new DNode{key, tail_.prev, &tail_};
        tail_.prev->next = node;
        tail_.prev = node;
        return node;
    }

    void unlink_and_delete(DNode* node) {
        if (node == nullptr || node == &head_ || node == &tail_) {
            return;
        }
        node->prev->next = node->next;
        node->next->prev = node->prev;
        delete node;
    }

    bool empty() const {
        return head_.next == &tail_;
    }
};
```

## Complexity Intuition

| Operation | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Insert/remove at ends or given node | $O(1)$ | $O(1)$ | Updates 2–4 adjacent pointers directly. |
| Access `k`-th node by index | $O(k)$ | $O(1)$ | Sequential pointer walk required. |

Each node stores **two** pointers (`prev`, `next`) instead of one, doubling link-memory overhead compared to a singly linked list.

## Common Beginner Pitfalls

- Updating `tail.prev` before wiring `node.prev` and `node.next`, losing the reference to the old last node.
- Forgetting to guard against accidentally unlinking the sentinel `head` or `tail`.
- Calling `delete` in C++ without disabling copy construction/assignment (double-free risk — disabled cleanly above!).

## Quick Self-Check

<details><summary>1. Why do dummy `head` and `tail` sentinels make `unlink` so clean?</summary>
Every real node is guaranteed to have a non-null `prev` and non-null `next`, so removing the first, last, only, or middle node uses the exact same two lines.
</details>

<details><summary>2. What extra memory cost does a doubly-linked list pay compared to a singly-linked list?</summary>
One additional pointer (`prev`) per node.
</details>
