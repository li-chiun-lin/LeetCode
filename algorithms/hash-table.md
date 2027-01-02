---
title: Hash Table
---

## Everyday Observation & Mental Model

Imagine a library coatroom with 10 numbered hooks (`0` through `9`). Instead of hanging every coat on hook `0` and digging through the whole pile when someone returns, the attendant uses a quick rule (a **hash function**) to convert a visitor's last name into a hook number. When the ticket comes back, the attendant walks straight to that single hook.

A **hash table** turns arbitrary keys (words, numbers, pairs) into array indices so lookup, insertion, and deletion usually finish in just a step or two.

## Before You Start

Understanding **Array** indexing helps explain why jumping straight to a bucket is fast. You do not need advanced math to use a hash table effectively — only the idea that a deterministic rule maps each key to a bucket index, and **collisions** (two different keys mapping to the same bucket) must be handled cleanly.

## Worked Trace

Store 4 fruit inventory counts in a table with `5` buckets using the simple hash `sum(ord(ch)) % 5`:

| Key | Value | Bucket (`hash % 5`) | Table state at bucket |
| --- | --- | --- | --- |
| `"pear"` | `14` | `424 % 5 = 4` | `[("pear", 14)]` |
| `"date"` | `9` | `414 % 5 = 4` | `[("pear", 14), ("date", 9)]` *(collision!)* |
| `"kiwi"` | `22` | `436 % 5 = 1` | `[("kiwi", 22)]` |
| `"fig"` | `6` | `310 % 5 = 0` | `[("fig", 6)]` |

```mermaid
flowchart LR
    K["Keys"] --> H["hash(key) % 5"]
    H --> B0["Bucket 0: (fig, 6)"]
    H --> B1["Bucket 1: (kiwi, 22)"]
    H --> B2["Bucket 2: empty"]
    H --> B3["Bucket 3: empty"]
    H --> B4["Bucket 4: (pear, 14) -> (date, 9)"]
```

With **separate chaining**, each bucket holds a tiny list of colliding entries. Looking up `"date"` jumps to bucket `4` and scans only the 2 items sitting there.

## Counterexample: When It Breaks

If a weak hash function maps every single key to the same bucket (for example, `hash(x) = x % 10` when all keys end in `0`), every entry piles into bucket `0`. Lookup silently degrades from $O(1)$ average time to a linear $O(n)$ scan. Real hash tables also **resize** (rehash into a bigger bucket array) whenever the load factor `entries / buckets` grows too high.

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

std::unordered_map<std::string, int> count_words(const std::vector<std::string>& words) {
    std::unordered_map<std::string, int> counts;
    for (const std::string& w : words) {
        counts[w] += 1;
    }
    return counts;
}

// Fixed-bucket educational map (does not auto-resize; production maps like
// std::unordered_map rehash when the load factor grows too high to keep O(1) avg).
class SimpleHashMap {
    struct Entry {
        int key;
        int value;
    };
    std::vector<std::vector<Entry>> buckets_;

    std::size_t bucket_index(int key) const {
        long long h = static_cast<long long>(key);
        long long m = static_cast<long long>(buckets_.size());
        return static_cast<std::size_t>(((h % m) + m) % m);
    }

public:
    explicit SimpleHashMap(std::size_t num_buckets = 16) : buckets_(num_buckets) {
        if (num_buckets == 0) {
            throw std::invalid_argument("num_buckets must be positive");
        }
    }

    void put(int key, int value) {
        auto& chain = buckets_[bucket_index(key)];
        for (Entry& e : chain) {
            if (e.key == key) {
                e.value = value;
                return;
            }
        }
        chain.push_back({key, value});
    }

    bool get(int key, int& out_value) const {
        const auto& chain = buckets_[bucket_index(key)];
        for (const Entry& e : chain) {
            if (e.key == key) {
                out_value = e.value;
                return true;
            }
        }
        return false;
    }
};
```

## Complexity Intuition

| Operation | Average Time | Worst Case | Why |
| --- | --- | --- | --- |
| Lookup / Insert / Delete | $O(1)$ | $O(n)$ | Good hashing + resizing keeps each bucket near constant length; adversarial collisions pile keys in one bucket. |
| Space | $O(n)$ | $O(n)$ | Stores all entries plus some empty bucket overhead. |

## Common Beginner Pitfalls

- Expecting keys in a hash table to stay sorted (use an **Ordered Set** or sorted map when order matters).
- Mutating an object after using it as a key — its hash changes, leaving the entry "lost" in the wrong bucket.
- Accidentally inserting a default entry in C++ by reading `counts[missing]` instead of calling `counts.find(missing)` or `counts.count(missing)`.

## Quick Self-Check

<details><summary>1. Why does separate chaining still give $O(1)$ average lookup even though collisions happen?</summary>
With a well-spread hash function and periodic resizing keeping `entries / buckets` bounded by a small constant (the load factor), the expected length of any single bucket stays constant.
</details>

<details><summary>2. What is the difference between a hash table and an ordered set/map?</summary>
A hash table prioritizes $O(1)$ average lookup with no key ordering, whereas an ordered set/map keeps keys sorted for range and predecessor/successor queries at $O(\log n)$ per operation.
</details>
