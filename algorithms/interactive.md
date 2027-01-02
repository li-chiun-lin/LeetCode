---
title: Interactive
---

## Everyday Observation & Mental Model

Imagine playing "higher or lower" against a referee who holds a secret integer in `[1, 100]`. You do not receive the whole input up front — instead you ask a question (`guess(x)`), receive feedback (`"too low"`, `"too high"`, `"correct"`), and choose your next query based on the answer!

**Interactive** strategies optimize **how few queries** you need to pin down hidden information. The classic mental model is **information theory**: each yes/no answer reveals at most `1` bit, so distinguishing `N` possibilities always needs at least $\lceil \log_2 N \rceil$ yes/no queries — which **Binary Search** achieves!

## Before You Start

Read **Binary Search** first (querying the midpoint splits the remaining candidate range in half every turn!).

## Worked Trace

Locate secret `x = 63` in `[1, 100]` using at most `7` queries ($\lceil \log_2 100 \rceil = 7$):

| Query | `[lo, hi]` | `mid` | Oracle reply | Next range |
| --- | --- | --- | --- | --- |
| 1 | `[1, 100]` | `50` | `too low` | `[51, 100]` |
| 2 | `[51, 100]` | `75` | `too high` | `[51, 74]` |
| 3 | `[51, 74]` | `62` | `too low` | `[63, 74]` |
| 4 | `[63, 74]` | `68` | `too high` | `[63, 67]` |
| 5 | `[63, 67]` | `65` | `too high` | `[63, 64]` |
| 6 | `[63, 64]` | `63` | **`correct!`** | Done in `6` queries! |

```mermaid
flowchart LR
    Q["Choose mid query"] --> O["Oracle replies: -1 / 0 / +1"] --> S["Halve [lo, hi]"] --> Q
```

## Counterexample: When It Breaks

Asking queries linearly (`1, 2, 3, ...`) uses up to **`N` queries** instead of **`log2(N)`** — failing query budgets on `N = 10^9` (`10^9` vs `30` queries!). In real interactive protocols over stdio, forgetting to **flush stdout** after every query deadlocks both sides waiting for each other forever.

## Standalone Reference Implementation

### C++

```cpp
#include <functional>
#include <optional>

// Oracle returns -1 if guess < secret, +1 if guess > secret, 0 if equal.
std::optional<long long> find_secret(
    long long lo,
    long long hi,
    const std::function<int(long long)>& ask
) {
    while (lo <= hi) {
        long long mid = lo + (hi - lo) / 2;
        int reply = ask(mid);
        if (reply == 0) {
            return mid;
        }
        if (reply < 0) {
            lo = mid + 1;
        } else {
            hi = mid - 1;
        }
    }
    return std::nullopt;
}
```

## Complexity Intuition

| Strategy (`N = hi - lo + 1`) | Worst-Case Queries | Extra Space | Why |
| --- | --- | --- | --- |
| Linear scan | $N$ | $O(1)$ | Rules out only `1` value per query. |
| Midpoint binary query | $\lceil \log_2(N + 1) \rceil$ | $O(1)$ | Cuts candidate range roughly in half every turn. |

## Common Beginner Pitfalls

- Forgetting to flush output buffers (`std::flush` / `flush=True`) when talking to an external interactive process.
- Ignoring the possibility of an inconsistent oracle (returning `std::nullopt` / `None` cleanly once `lo > hi`).
- Writing `(lo + hi) / 2` in C++ when `lo` and `hi` are large.

## Quick Self-Check

<details><summary>1. At most how many yes/no comparison queries find any secret integer in `[1, 1,000,000]`?</summary>
`20` queries, because $2^{20} = 1{,}048{,}576 \ge 1{,}000{,}000$.
</details>

<details><summary>2. Why can interactive stdio programs hang even when the algorithm logic is right?</summary>
Buffered stdout holds the query in memory instead of sending it to the oracle, so both processes wait indefinitely for input.
</details>
