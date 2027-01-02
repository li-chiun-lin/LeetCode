---
title: Persistent Data Structure
---

## Everyday Observation & Mental Model

A cook keeps old recipe drafts. Each new note points to the previous draft, so an earlier version can still be read or used as a starting point. A persistent structure preserves these older versions.

## Before You Start

Review linked lists and segment trees. An immutable node cannot change after creation. A stack, where the newest item comes off first, can share a whole linked list below its top. In a tree representing an array, a persistent segment tree copies the path to an edited leaf and shares the other branches.

## Worked Trace

Start with an empty draft. Push mint to make version A. Push lime onto A to make B. Push pear onto A to make C. The three tops read mint, lime, pear. Removing the top of B returns A. Only three note nodes exist.

```mermaid
flowchart TD
    B["B • lime"] --> A["A • mint"]
    C["C • pear"] --> A
    A --> D["Empty"]
```

## Counterexample: When It Breaks

If you overwrite mint with basil in place, both branches inherit basil and the original draft is lost. Shared nodes must remain unchanged.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <vector>
#include <memory>
#include <string>

struct Note;
using Draft = std::shared_ptr<const Note>;
struct Note {
    std::string text;
    Draft previous;
    Note(std::string s, Draft p) : text(std::move(s)), previous(std::move(p)) {}
};

Draft push(Draft d, std::string s) {
    return std::make_shared<const Note>(std::move(s), d);
}

Draft pop(Draft d) {
    if (!d) throw std::out_of_range("empty draft");
    return d->previous;
}

int main() {
    auto a = push(nullptr, "mint");
    auto b = push(a, "lime");
    auto c = push(a, "pear");
    std::cout << a->text << " " << b->text << " " << c->text << '\n';
    std::cout << (pop(b) == a) << '\n';
}
```

## Complexity Intuition

| Operation | Time | Extra space |
| --- | --- | --- |
| Push a fixed-size label | O(1) | O(1) new |
| Pop a retained version | O(1) | O(1) |
| Keep m pushes | O(m) | O(m) |

Each push allocates one node. Pop follows one link, printing 1 in the identity check. These costs exclude releasing entire chains. Copying long C++ labels also costs time and space proportional to their length.

## Common Beginner Pitfalls

- Keep a reference to each version you want to revisit.
- Popping an empty version has no defined predecessor.

## Quick Self-Check

<details><summary>Does C contain lime?</summary>

No. C branches directly from A.

</details>

<details><summary>How many nodes would one more push onto B create?</summary>

One. Its previous link would point to B.

</details>
