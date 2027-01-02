---
title: Trie
---

## Everyday Observation & Mental Model

A sign shop stores the words ink and inn. Both begin with in, so a single path can represent those first two letters. A trie is a tree with one character per edge and a marker where a complete word ends.

## Before You Start

Review trees, strings and hash tables. A prefix is an initial part of a string. Each node uses a hash table to map the next character to a child. The examples use case-sensitive ASCII text.

## Worked Trace

Insert ink, creating three edges from the root. Insert inn by reusing i and n and adding one edge. There are five nodes including the root. Looking up in reaches a node without a word marker, so exact lookup prints 0. Looking up inn prints 1.

```mermaid
flowchart TD
    A["Root"] -->|i| B["i"]
    B -->|n| C["in"]
    C -->|k| D["ink • word"]
    C -->|n| E["inn • word"]
```

## Counterexample: When It Breaks

Testing only whether the path exists would accept i as a word. Conversely, requiring a leaf fails if the shop later adds in, which ends at a branching node.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <vector>
#include <string>
#include <unordered_map>

class Trie {
    struct Node {
        std::unordered_map<char, std::size_t> next;
        bool word = false;
    };
    std::vector<Node> nodes{Node{}};
public:
    void insert(const std::string& s) {
        std::size_t v = 0;
        for (char c : s) {
            auto [it, fresh] = nodes[v].next.emplace(c, nodes.size());
            v = it->second;
            if (fresh) nodes.emplace_back();
        }
        nodes[v].word = true;
    }
    bool contains(const std::string& s) const {
        std::size_t v = 0;
        for (char c : s) {
            auto it = nodes[v].next.find(c);
            if (it == nodes[v].next.end()) return false;
            v = it->second;
        }
        return nodes[v].word;
    }
};

int main() {
    Trie t;
    t.insert("ink");
    t.insert("inn");
    std::cout << t.contains("in") << " " << t.contains("inn") << '\n';
}
```

## Complexity Intuition

| Operation | Time | Extra space |
| --- | --- | --- |
| Insert L letters | O(L + 1) expected amortized | O(L + 1) new storage |
| Lookup | O(L + 1) expected | O(1) |

Each letter costs one expected constant-time dictionary step. Array growth costs are averaged across insertions. Storage tracks distinct prefixes, including the root.

## Common Beginner Pitfalls

- A lookup should never create a missing child.
- An empty word marks the root. An empty trie starts with that marker off.

## Quick Self-Check

<details><summary>How many new nodes does inserting in create?</summary>

Zero. Only its marker changes.

</details>

<details><summary>Where do ink and inn diverge?</summary>

At the third letter, leaving the node for in.

</details>
