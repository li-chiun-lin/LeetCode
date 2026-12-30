/**
 * Interactive universal atelier visualization for LeetCode #397: Integer Replacement.
 * Grounded strictly in `0/397. Integer Replacement.md`:
 *   - Top-down memoized recursion solve(int num, map<int, int>& memo)
 *   - Base case: num <= 1 -> return 0
 *   - Even: solve(num / 2, memo) + 1
 *   - Odd: min(solve(num - 1, memo), solve(num / 2 + 1, memo) + 1) + 1
 */

function makeViews(num, parity, branch, stack, memo, bestOps, status) {
    const stackItems = stack.map((val, idx) => ({
        value: val,
        state: idx === stack.length - 1 ? (status === "found" ? "found" : "active") : "default",
    }));

    const sortedMemo = [...memo.entries()].sort((a, b) => a[0] - b[0]);
    const cappedMemo = sortedMemo.length > 24 ? sortedMemo.slice(0, 24) : sortedMemo;
    const memoEntries = cappedMemo.map(([k, v]) => ({
        key: k,
        value: v,
        state: k === num && status === "found" ? "found" : k === num ? "active" : "default",
    }));

    return [
        {
            type: "kv",
            label: "Current State",
            items: [
                { label: "num", value: num, accent: true },
                { label: "parity", value: parity },
                { label: "branch", value: branch },
                { label: "depth", value: stack.length },
                { label: "bestOps", value: bestOps !== null ? bestOps : "?", accent: status === "found" },
            ],
        },
        {
            type: "array",
            label: "Recursion Call Stack (top at right)",
            items: stackItems.length ? stackItems : [{ value: "empty", state: "muted" }],
            pointers: stackItems.length ? [{ index: stackItems.length - 1, name: "top", position: "top", color: "highlight" }] : [],
        },
        {
            type: "map",
            label: `memo (value -> min operations)${sortedMemo.length > 24 ? ` [showing 24/${sortedMemo.length}]` : ""}`,
            entries: memoEntries,
            emptyText: "Empty memo map",
        },
    ];
}

export default {
    id: 397,
    title: "397. Integer Replacement — Overflow-Safe Memoization",
    subtitle:
        "Top-down DP `solve(num, memo)`. For odd `num`, computes `(num + 1) / 2` as `num / 2 + 1` in 2 steps to avoid 32-bit overflow.",
    presets: [
        { name: "Example 1 (8)", input: { n: 8 } },
        { name: "Example 2 (7)", input: { n: 7 } },
        { name: "Example 3 (4)", input: { n: 4 } },
        { name: "Tricky Odd (15)", input: { n: 15 } },
        { name: "Deeper (27)", input: { n: 27 } },
    ],
    fields: [
        { key: "n", label: "n (positive integer)", type: "number", min: 1, max: 10000, placeholder: "7" },
    ],
    code: [
        "int solve(int num, map<int, int>& memo) {",
        "    if (num <= 1) return 0;",
        "    if (memo.count(num)) return memo[num];",
        "    if (num % 2) {",
        "        memo[num] = min(solve(num - 1, memo),",
        "                        solve(num / 2 + 1, memo) + 1) + 1;",
        "    } else {",
        "        memo[num] = solve(num / 2, memo) + 1;",
        "    }",
        "    return memo[num];",
        "}",
        "int integerReplacement(int n) { map<int, int> memo; return solve(n, memo); }",
    ],
    randomInput() {
        const n = 5 + Math.floor(Math.random() * 41);
        return { n };
    },
    trace(input) {
        const n = Number(input?.n);
        if (!Number.isInteger(n) || n < 1 || n > 10000) {
            throw new Error("n must be an integer between 1 and 10000.");
        }

        const MAX_STEPS = 175;
        const steps = [];
        const memo = new Map();
        const stack = [];

        function pushStep(title, note, num, parity, branch, bestOps, status) {
            if (steps.length >= MAX_STEPS) return;
            steps.push({
                title,
                note,
                views: makeViews(num, parity, branch, stack, memo, bestOps, status),
            });
        }

        function solve(num) {
            stack.push(num);
            if (num <= 1) {
                pushStep(
                    `Base case: num = ${num} -> 0`,
                    `Reached \`num <= 1\`, so 0 more operations are needed.`,
                    num, "base", "return 0", 0, "found"
                );
                stack.pop();
                return 0;
            }

            if (memo.has(num)) {
                const cached = memo.get(num);
                pushStep(
                    `Memo hit: memo[${num}] = ${cached}`,
                    `Already solved \`num = ${num}\`; return cached value \`${cached}\` in O(log |memo|).`,
                    num, num % 2 ? "odd" : "even", "cache hit", cached, "found"
                );
                stack.pop();
                return cached;
            }

            if (num % 2 === 1) {
                const upHalf = Math.floor(num / 2) + 1;
                pushStep(
                    `Odd num = ${num}: compare (num - 1) vs (num / 2 + 1)`,
                    `Will compute \`min(solve(${num - 1}), solve(${upHalf}) + 1) + 1\`. Using \`${num} / 2 + 1\` avoids overflow for \`num + 1\`.`,
                    num, "odd", `try ${num - 1} & ${upHalf}`, null, "active"
                );
                const downOps = solve(num - 1);
                const upOps = solve(upHalf) + 1;
                const ans = Math.min(downOps, upOps) + 1;
                memo.set(num, ans);
                pushStep(
                    `Store memo[${num}] = ${ans}`,
                    `\`down = solve(${num - 1}) = ${downOps}\`, \`up = solve(${upHalf}) + 1 = ${upOps}\` -> \`min + 1 = ${ans}\`.`,
                    num, "odd", downOps <= upOps ? "choose -1" : "choose +1, /2", ans, "found"
                );
                stack.pop();
                return ans;
            }

            const half = num / 2;
            pushStep(
                `Even num = ${num}: divide by 2`,
                `Even step is always optimal: compute \`solve(${half}) + 1\`.`,
                num, "even", `-> ${half}`, null, "active"
            );
            const ans = solve(half) + 1;
            memo.set(num, ans);
            pushStep(
                `Store memo[${num}] = ${ans}`,
                `\`solve(${half}) + 1 = ${ans}\` saved in \`memo\`.`,
                num, "even", "memoized", ans, "found"
            );
            stack.pop();
            return ans;
        }

        const result = solve(n);
        // Keep the final summary even when intermediate frames fill the budget.
        const playbackTruncated = steps.length >= MAX_STEPS;
        if (playbackTruncated) steps.pop();
        pushStep(
            `Complete: return ${result}`,
            `Minimum operations to reduce \`${n}\` to \`1\` is \`${result}\` (${memo.size} distinct states memoized).`,
            n, n % 2 ? "odd" : "even", "done", result, "found"
        );

        Object.assign(steps[steps.length - 1], { result, computationComplete: true });
        if (playbackTruncated) steps[steps.length - 1].playbackTruncated = true;
        return steps;
    },
};
