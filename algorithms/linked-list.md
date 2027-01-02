---
title: Linked List
---

## Everyday Observation & Mental Model

Think of a scavenger hunt. Each clue card holds two things: a small piece of treasure (the **value**) and directions to where the **next** card is hidden (the **pointer**). You never need all cards parked on adjacent shelves — cards can sit anywhere in memory as long as each points to the next.

That makes splicing a new card into the middle effortless once you hold the preceding card, at the cost of walking clue-by-clue from the start whenever you want card number `5`.

## Before You Start

No prior data structures are required, though contrasting **Linked List** with **Array** makes the trade-off between pointer-chasing and contiguous indexing immediately clear.

## Worked Trace

Start with the chain `10 -> 20 -> 30 -> null`, and insert `15` right after `10`:

1. Create a new node `N(15)`.
2. Point `N.next` to `20` (the old `head.next`).
3. Redirect `head.next` to `N`.

Result: `10 -> 15 -> 20 -> 30 -> null`. Not a single existing value moved in memory.

```mermaid
flowchart LR
    H["10"] -. "new link" .-> N["15"]
    N --> M["20"] --> T["30"] --> Z["null"]
```

Order matters! If you overwrote `head.next = N` **before** saving `20` into `N.next`, the rest of the chain (`20 -> 30`) would be orphaned and lost.

## Counterexample: When It Breaks

Suppose you try to run **Binary Search** on a singly linked list of length $n$. Even though the values are sorted, jumping to the middle node requires walking $n/2$ pointers sequentially, then $n/4$, then $n/8$ — totaling $O(n)$ steps instead of $O(\log n)$. Random access is an array strength, not a linked-list strength.

## Standalone Reference Implementation

### C++

```cpp
// Generic singly linked node
struct ChainNode {
    int data;
    ChainNode* next = nullptr;
};

ChainNode* reverse_chain(ChainNode* head) {
    ChainNode* prev = nullptr;
    ChainNode* curr = head;
    while (curr != nullptr) {
        ChainNode* saved_next = curr->next;
        curr->next = prev;
        prev = curr;
        curr = saved_next;
    }
    return prev;
}

bool insert_after(ChainNode* node, int value) {
    if (node == nullptr) {
        return false;
    }
    ChainNode* fresh = new ChainNode{value, node->next};
    node->next = fresh;
    return true;
}
```

## Complexity Intuition

| Operation | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Prepend at head / insert after known node | $O(1)$ | $O(1)$ | Updates only 1–2 pointers. |
| Access `k`-th node from head | $O(k)$ | $O(1)$ | Must follow `next` links one by one. |
| Search by value | $O(n)$ | $O(1)$ | Linear walk from `head`. |
| Reverse full chain in place | $O(n)$ | $O(1)$ | Rewires every `next` link once using 3 pointers. |

Each node spends extra memory storing its `next` pointer alongside `data`.

## Common Beginner Pitfalls

- Dereferencing `node.next` without checking whether `node` itself is `null` / `None`.
- Forgetting to save `saved_next = curr.next` before reversing a pointer, dropping the tail of the list.
- Forgetting special handling when updating or deleting the very first node (`head`) — a temporary dummy sentinel node often eliminates separate head-case branches cleanly.

## Quick Self-Check

<details><summary>1. Why does reversing a linked list require three pointer variables (`prev`, `curr`, `saved_next`)?</summary>
Redirecting `curr.next` to `prev` breaks the only link to the unvisited tail, so `saved_next` must hold that link before the reversal happens.
</details>

<details><summary>2. When is a linked list weaker than an array even for insertions?</summary>
When you must first **search** for the insertion index by position `k`, finding it takes $O(k)$ pointer hops, and pointer chasing has poorer CPU cache locality than contiguous array memory.
</details>
