---
title: Linear Algebra
---

## Everyday Observation & Mental Model

Think of mixing recipes with fixed ingredient ratios — or transforming shapes on a screen with rotation and scaling grids. **Linear Algebra** packages systems of linear equations and linear transformations into **vectors** and **Matrices**, unlocking two algorithmic superpowers:
1. **Matrix multiplication & binary exponentiation:** jump linear recurrences `F(n)` directly to step `n = 10^18` in $O(k^3 \log n)$!
2. **Gaussian elimination:** solve `n` linear equations in `n` unknowns systematically in $O(n^3)$.

## Before You Start

Read **Matrix** and **Math** first (especially binary exponentiation!).

## Worked Trace

Multiply two `2 × 2` matrices `A = [[1, 1], [1, 0]]` and `B = [[2, 1], [1, 1]]`:
- `(0, 0) = 1*2 + 1*1 = 3`
- `(0, 1) = 1*1 + 1*1 = 2`
- `(1, 0) = 1*2 + 0*1 = 2`
- `(1, 1) = 1*1 + 0*1 = 1`
Result: `[[3, 2], [2, 1]]`.

```mermaid
flowchart LR
    R["Row i of A"] --> D["Dot product"]
    C["Col j of B"] --> D
    D --> Out["Out[i][j]"]
```

Notice matrix multiplication is **associative** `(AB)C = A(BC)` — which enables fast matrix exponentiation — yet **NOT commutative** (`AB != BA` in general)!

## Counterexample: When It Breaks

Attempting to multiply a `2 × 3` matrix by a `2 × 4` matrix fails because the inner dimensions (`3 != 2`) disagree! Likewise, solving a linear system without **partial pivoting** divides by `0` whenever a diagonal entry happens to be `0` even though a valid solution exists after swapping rows.

## Standalone Reference Implementation

### C++

```cpp
#include <cstddef>
#include <cstdint>
#include <limits>
#include <stdexcept>
#include <vector>

using Mat = std::vector<std::vector<long long>>;

static std::uint64_t mul_mod_mat(std::uint64_t a, std::uint64_t b, std::uint64_t mod) {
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

static std::uint64_t norm_mod(long long x, long long mod) {
    long long r = x % mod;
    if (r < 0) r += mod;
    return static_cast<std::uint64_t>(r);
}

Mat mat_mul_mod(const Mat& a, const Mat& b, long long mod) {
    if (a.empty() || b.empty() || a[0].empty() || b[0].empty() || a[0].size() != b.size()) {
        throw std::invalid_argument("Incompatible matrix dimensions");
    }
    if (mod <= 0) {
        throw std::invalid_argument("mod must be positive");
    }
    std::size_t m = a.size();
    std::size_t k = a[0].size();
    std::size_t n = b[0].size();
    std::uint64_t umod = static_cast<std::uint64_t>(mod);
    Mat out(m, std::vector<long long>(n, 0));
    for (std::size_t i = 0; i < m; ++i) {
        for (std::size_t t = 0; t < k; ++t) {
            std::uint64_t ait = norm_mod(a[i][t], mod);
            if (ait == 0) continue;
            for (std::size_t j = 0; j < n; ++j) {
                std::uint64_t prod = mul_mod_mat(ait, norm_mod(b[t][j], mod), umod);
                std::uint64_t cur = static_cast<std::uint64_t>(out[i][j]);
                out[i][j] = static_cast<long long>((cur >= umod - prod) ? cur - (umod - prod) : cur + prod);
            }
        }
    }
    return out;
}
```

## Complexity Intuition

| Operation (`m × k` by `k × n`) | Time | Extra Space | Why |
| --- | --- | --- | --- |
| Matrix multiplication | $O(m \cdot k \cdot n)$ (extra $\log(\text{mod})$ in C++ if `mod > 2^32`) | $O(m \cdot n)$ output | Three nested loops; `i-t-j` order improves CPU cache locality and skips zeros. |
| Matrix power (`d × d` to power `exp`) | $O(d^3 \log \text{exp})$ | $O(d^2)$ | Binary exponentiation performs $O(\log \text{exp})$ multiplications. |

## Common Beginner Pitfalls

- Assuming `A * B == B * A`.
- Initializing the identity matrix for `M^0` incorrectly (must be `1`s on the main diagonal and `0`s elsewhere).
- Ignoring floating-point tolerances (e.g., `abs(x) < 1e-9`) during Gaussian elimination.

## Quick Self-Check

<details><summary>1. Why does the loop order `i -> t -> j` often run faster than `i -> j -> t`?</summary>
Row `b[t]` is read sequentially (cache-friendly), and any zero entry `a[i][t] == 0` skips an entire inner loop of multiplications.
</details>

<details><summary>2. What matrix acts like the number `1` in matrix exponentiation?</summary>
The **identity matrix** $I_d$ (`1` on the diagonal, `0` everywhere else), satisfying $I_d A = A I_d = A$.
</details>
