---
title: Newton's Method
---

## Everyday Observation & Mental Model

Imagine standing on a foggy curved hillside looking for sea level (`f(x) = 0`). Instead of guessing blindly, you check your current height `f(x)` and the steepness (`f'(x)`), follow that **straight tangent line** straight down to `y = 0`, and repeat from where it lands!

For finding $\sqrt{S}$ (`f(x) = x^2 - S`), that update simplifies to the ancient **Babylonian averaging rule**:
$$x_{k+1} = \frac{1}{2}\left(x_k + \frac{S}{x_k}\right).$$

Near a **simple root** of a smooth function with a good starting guess, Newton's method converges **quadratically** — the number of accurate digits roughly **doubles every iteration**!

## Before You Start

Read **Math** first, and contrast with **Binary Search** / **Ternary Search** (slower linear convergence, yet guaranteed never to jump away!).

## Worked Trace

Approximate $\sqrt{25}$ starting from `x = 10.0`:

| Iteration | `x` | `(x + 25 / x) / 2` |
| --- | --- | --- |
| 0 | `10.000000` | `6.250000` |
| 1 | `6.250000` | `5.125000` |
| 2 | `5.125000` | `5.001524` |
| 3 | `5.001524` | `5.000000` |

```mermaid
flowchart LR
    X0["x0 = 10.0"] --> X1["6.25"] --> X2["5.125"] --> X3["5.001524"] --> X4["5.000000"]
```

Just `4` steps reach 6+ digits of accuracy!

## Counterexample: When It Breaks

Two real failures when assumptions fail:
1. **Zero derivative (`f'(x) == 0`):** a flat tangent line never crosses `y = 0` → **division by zero**!
2. **Bad initial guess or oscillating curve:** functions like `f(x) = x^3 - 2x + 2` starting at `x = 0` bounce forever between `0` and `1` without converging. Always cap maximum iterations and handle `S < 0` explicitly!

## Standalone Reference Implementation

### C++

```cpp
#include <cmath>
#include <optional>

// Computes sqrt(s) via Newton's method; returns std::nullopt for negative input.
std::optional<double> newton_sqrt(double s, double eps = 1e-12, int max_iters = 100) {
    if (s < 0.0) {
        return std::nullopt;
    }
    if (s == 0.0) {
        return 0.0;
    }
    double x = (s >= 1.0) ? s : 1.0;
    for (int i = 0; i < max_iters; ++i) {
        double next = 0.5 * (x + s / x);
        if (std::fabs(next - x) <= eps * std::max(1.0, next)) {
            return next;
        }
        x = next;
    }
    return x;
}
```

## Complexity Intuition

| Method (tolerance `eps`) | Typical Iterations | Extra Space | Why |
| --- | --- | --- | --- |
| Newton's method (simple root, good start) | $O(\log \log(1/\text{eps}))$ | $O(1)$ | Accurate digits roughly double each step. |
| Binary search on real interval | $O(\log(1/\text{eps}))$ | $O(1)$ | One bit of accuracy gained per step, always safe. |

## Common Beginner Pitfalls

- Starting at `x = 0.0` for `newton_sqrt` (immediate division by zero!).
- Omitting `max_iters` (risks an infinite loop on oscillating functions or overly tight `eps` below float precision).
- Comparing absolute step difference `|next - x| <= eps` on huge `s` where ULP spacing exceeds `eps` (scaling by `max(1.0, next)` prevents hanging!).

## Quick Self-Check

<details><summary>1. Why does the convergence check multiply `eps` by `max(1.0, next)`?</summary>
IEEE-754 floating-point numbers have relative precision (~`1e-16`), so for very large `s`, adjacent floats can be farther apart than an unscaled absolute `eps`.
</details>

<details><summary>2. What conditions allow Newton's method to converge quadratically?</summary>
A smooth function near a **simple root** (`f'(root) != 0`) with a sufficiently close initial guess.
</details>
