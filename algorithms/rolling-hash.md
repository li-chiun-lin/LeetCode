---
title: Rolling Hash
---

## Everyday Observation & Mental Model

Imagine reading a 5-letter number like `48271` through a 3-digit **Sliding Window**: first you see `482`. Slide one digit right: drop the leading `4` (`482 - 4*100 = 82`), shift left (`82 * 10 = 820`), and add the new digit `7` → **`827`**!

A **rolling hash** applies that exact idea to a polynomial **Hash Function**: updating the substring fingerprint as the window slides by one character takes **$O(1)$** time instead of re-hashing all `m` characters (Rabin–Karp matching!).

## Before You Start

Read **Hash Function** and **Sliding Window** first.

## Worked Trace

Slide width `m = 3` across `"ababc"` (`a=1, b=2, c=3`, `base=10`, `mod=101`, `highest_pow = 10^2 = 100`):
- `[0..2] "aba"`: `121 % 101 = 20`.
- Drop `'a'` (`1 * 100`), shift `* 10`, add `'b'` (`2`):
  `(20 - 100) % 101 = 21` → `(21 * 10 + 2) % 101 = 212 % 101 = 10` (`"bab"` = `212 % 101 = 10`!).
- Drop `'b'` (`2 * 100`), shift `* 10`, add `'c'` (`3`):
  `(10 - 200) % 101 = 12` → `(12 * 10 + 3) % 101 = 123 % 101 = 22` (`"abc"` = `123 % 101 = 22`!).

```mermaid
flowchart LR
    H1["hash('aba') = 20"] -->|"drop 'a', *10, +'b'"| H2["hash('bab') = 10"] -->|"drop 'b', *10, +'c'"| H3["hash('abc') = 22"]
```

## Counterexample: When It Breaks

Two classic bugs:
1. Skipping the exact character-by-character verification step after a hash match allows a **spurious collision** to report a false-positive hit!
2. Using a tiny modulus (like `mod = 101`) causes frequent collisions, degrading expected $O(n + m)$ back toward $O(n \cdot m)$ if every window triggers a full comparison. Use a large prime modulus (or two independent moduli!).

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <cstdint>
#include <string>
#include <vector>

// Rabin-Karp exact match indices (verifies characters on hash match to prevent false positives).
std::vector<std::size_t> rabin_karp_search(const std::string& text, const std::string& pattern) {
    std::size_t n = text.size();
    std::size_t m = pattern.size();
    if (m == 0 || m > n) {
        return {};
    }
    constexpr std::uint64_t BASE = 257;
    constexpr std::uint64_t MOD = 1000000007ULL;

    std::uint64_t high_pow = 1;
    std::uint64_t pat_h = 0;
    std::uint64_t win_h = 0;
    for (std::size_t i = 0; i < m; ++i) {
        if (i + 1 < m) {
            high_pow = (high_pow * BASE) % MOD;
        }
        pat_h = (pat_h * BASE + static_cast<unsigned char>(pattern[i]) + 1) % MOD;
        win_h = (win_h * BASE + static_cast<unsigned char>(text[i]) + 1) % MOD;
    }

    std::vector<std::size_t> hits;
    for (std::size_t i = 0; i + m <= n; ++i) {
        if (win_h == pat_h && text.compare(i, m, pattern) == 0) {
            hits.push_back(i);
        }
        if (i + m < n) {
            std::uint64_t lead = (static_cast<unsigned char>(text[i]) + 1) * high_pow % MOD;
            std::uint64_t removed = (win_h + MOD - lead) % MOD;
            win_h = (removed * BASE + static_cast<unsigned char>(text[i + m]) + 1) % MOD;
        }
    }
    return hits;
}
```

## Complexity Intuition

| Measure (`n = len(text)`, `m = len(pattern)`) | Expected Time | Worst Case | Extra Space | Why |
| --- | --- | --- | --- | --- |
| Rabin–Karp with verify | $O(n + m)$ | $O(n \cdot m)$ | $O(1)$ (plus output) | Window rolls in $O(1)$; rare collisions check `m` chars. |

## Common Beginner Pitfalls

- Multiplying by `base^m` instead of `base^(m - 1)` when subtracting the outgoing leading character!
- Forgetting `+ MOD` before subtracting `lead` in unsigned C++ arithmetic (wrap-around bug!).
- Skipping the exact equality verification when a collision would corrupt output.

## Quick Self-Check

<details><summary>1. Why is `high_pow` equal to `base^(m - 1)` rather than `base^m`?</summary>
The leftmost character in a window of length `m` has been multiplied by `base` exactly `m - 1` times by the time the rightmost character enters.
</details>

<details><summary>2. How does double hashing reduce collision risk further?</summary>
By maintaining two hashes with different large prime moduli (or bases) simultaneously; two unequal strings must collide on both independently.
</details>
