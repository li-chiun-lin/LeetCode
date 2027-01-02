---
title: Hash Function
---

## Everyday Observation & Mental Model

Think of assigning a compact shelf code (say `0..99`) to every book title so you can jump straight near where a book belongs. A **hash function** maps an arbitrarily large key (string, tuple, integer) deterministically into a fixed-size integer code.

A good hash function has three traits:
1. **Deterministic:** the same key **always** produces the exact same hash.
2. **Uniform:** different keys spread evenly across buckets to minimize collisions.
3. **Fast:** runs in constant time or linear in key length.

## Before You Start

No prior data structures are required. Read **Hash Table** and **Rolling Hash** next to see hash functions in action!

## Worked Trace

Compute a **polynomial string hash** for `"cat"` using base `B = 31` and modulus `M = 101`:
- `'c' -> 3`, `'a' -> 1`, `'t' -> 20` (`ord(ch) - ord('a') + 1`).
- Start `h = 0`:
  - `'c'`: `(0 * 31 + 3) % 101 = 3`
  - `'a'`: `(3 * 31 + 1) % 101 = 94`
  - `'t'`: `(94 * 31 + 20) % 101 = 2934 % 101 = 5`

```mermaid
flowchart LR
    H0["h=0"] -->|"c (3)"| H1["h=3"] -->|"a (1)"| H2["h=94"] -->|"t (20)"| H3["h=5"]
```

Using `ord(ch) - ord('a') + 1` (starting at `1`, not `0`!) ensures `"a"` and `"aa"` produce **different** hashes!

## Counterexample: When It Breaks

Mapping `'a' -> 0` makes `"a"`, `"aa"`, and `"aaa"` ALL hash to `0` (`0 * 31 + 0 == 0`) — an instant flood of collisions! Also, non-cryptographic hashes like polynomial hash are **NOT** secure against deliberate collisions; use a second independent modulus (double hashing) or cryptographic hashes when inputs can be adversarial.

## Standalone Reference Implementation

### C++

```cpp
#include <cstdint>
#include <limits>
#include <string>

static std::uint64_t mul_mod_hash(std::uint64_t a, std::uint64_t b, std::uint64_t mod) {
    a %= mod;
    b %= mod;
    if (b == 0 || a <= std::numeric_limits<std::uint64_t>::max() / b) {
        return (a * b) % mod;
    }
    std::uint64_t res = 0;
    while (b > 0) {
        if (b & 1ULL) res = (res >= mod - a) ? res - (mod - a) : res + a;
        a = (a >= mod - a) ? a - (mod - a) : a + a;
        b >>= 1;
    }
    return res;
}

// Deterministic 64-bit polynomial hash using a fixed base and large prime modulus.
std::uint64_t polynomial_hash(const std::string& text, std::uint64_t base = 131, std::uint64_t mod = 1000000007ULL) {
    if (mod <= 1) {
        return 0;
    }
    std::uint64_t h = 0;
    for (unsigned char ch : text) {
        std::uint64_t val = (static_cast<std::uint64_t>(ch) + 1) % mod;
        std::uint64_t prod = mul_mod_hash(h, base, mod);
        h = (prod >= mod - val) ? prod - (mod - val) : prod + val;
    }
    return h;
}
```

## Complexity Intuition

| Operation (`L = len(text)`) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| `polynomial_hash` | $O(L)$ (with default prime mod; extra $\log(\text{mod})$ in C++ if `mod * base` overflows `uint64_t`) | $O(1)$ | Single Horner-method pass over the characters. |

## Common Beginner Pitfalls

- Mapping the smallest character to `0` (causes `"a"`, `"aa"`, `"aaa"` to collide identically).
- Choosing `base` smaller than or equal to the alphabet size (creates algebraic collisions across characters).
- Confusing **equal hash ⇒ guaranteed equal string** (false — collisions can occur! Compare strings or use double hashing when exact equality is required).

## Quick Self-Check

<details><summary>1. Why does mapping characters to `ord(ch) + 1` prevent leading-character collisions?</summary>
It guarantees no character behaves like digit `0`, distinguishing `"a"` from `"aa"` and `"ab"` from `"b"`.
</details>

<details><summary>2. If two different strings produce the same hash, is that a bug?</summary>
No — by the **Pigeonhole Principle**, mapping unbounded strings into a finite modulus guarantees collisions exist; good hash functions simply make them rare.
</details>
