---
title: Li Chao Tree
---

## Everyday Observation & Mental Model

Two print shops charge a setup fee plus a price per page. For x pages each quote is a line m·x + b, with rate m and fee b. A Li Chao tree keeps enough quotes to find the cheapest at any allowed page count.

## Before You Start

Review segment trees and line geometry. A segment tree halves an interval at its midpoint. Two straight lines can switch order at most once. Keep the cheaper line at the midpoint and send the other to the only half where it might win. Here x is an integer from 0 through a chosen limit.

## Worked Trace

On [0, 7], insert 2x + 1 and then x + 5. At midpoint 3 they cost 7 and 8. Keep 2x + 1. At 0 it also wins, but at 7 the second line wins 12 to 15. Store x + 5 on [4, 7]. For x = 6 compare 13 at the root with 11 below. Return 11.

```mermaid
flowchart TD
    A["0 through 7 • 2x + 1"] -->|x up to 3| B["No further quote"]
    A -->|x from 4| C["4 through 7 • x + 5"]
```

## Counterexample: When It Breaks

A curved quote can win on both sides. Compare the constant 4 with (x − 3)² on [0, 6]. The curve wins at 3, but the constant wins at both 0 and 6. Sending it to one child loses a correct answer.

## Standalone Reference Implementation

### C++

```cpp
#include <algorithm>
#include <iostream>
#include <stdexcept>
#include <vector>
#include <memory>
#include <utility>

struct Line {
    int m, b;
    long long at(int x) const { return 1LL*m*x + b; }
};

class Quotes {
    struct Node {
        Line line;
        std::unique_ptr<Node> left, right;
        explicit Node(Line f) : line(f) {}
    };
    std::unique_ptr<Node> root;
    int limit;

    static void put(std::unique_ptr<Node>& t, int l, int r, Line f) {
        if (!t) {
            t = std::make_unique<Node>(f);
            return;
        }
        int mid = l + (r-l)/2;
        if (f.at(mid) < t->line.at(mid)) std::swap(f, t->line);
        if (l == r) return;
        if (f.at(l) < t->line.at(l)) put(t->left, l, mid, f);
        else if (f.at(r) < t->line.at(r)) put(t->right, mid+1, r, f);
    }
public:
    explicit Quotes(int last) : limit(last) {
        if (last < 0) throw std::invalid_argument("limit");
    }
    void add(Line f) { put(root, 0, limit, f); }
    long long best(int x) const {
        if (x < 0 || x > limit) throw std::out_of_range("pages");
        if (!root) throw std::logic_error("no quotes");
        int l = 0, r = limit;
        const Node* t = root.get();
        long long ans = t->line.at(x);
        while (t && l < r) {
            int mid = l + (r-l)/2;
            if (x <= mid) {
                t = t->left.get();
                r = mid;
            } else {
                t = t->right.get();
                l = mid+1;
            }
            if (t) ans = std::min(ans, t->line.at(x));
        }
        return ans;
    }
};

int main() {
    Quotes q(7);
    q.add({2,1});
    q.add({1,5});
    std::cout << q.best(6) << '\n';
}
```

## Complexity Intuition

| Operation | Time | Extra space |
| --- | --- | --- |
| Add | O(log(X + 1)) | O(log(X + 1)) stack |
| Best quote | O(log(X + 1)) | O(1) |

X is the number of allowed integers. Each step halves the remaining interval. Insertion creates at most one new node, so m insertions store O(m) nodes. Costs assume fixed-width arithmetic, with 32-bit input coefficients and coordinates.

## Common Beginner Pitfalls

- Evaluate every stored line on the search path. A child may lose at your x.
- Widen before multiplying in C++ to avoid overflowing an int.

## Quick Self-Check

<details><summary>What happens at x = 4?</summary>

Both quotes cost 9.

</details>

<details><summary>Can a line losing at both endpoints still win inside?</summary>

No. The difference is linear and stays between its endpoint values.

</details>
