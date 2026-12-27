function buildDpItems(dp, states = {}) {
    return dp.map((val, idx) => ({
        value: val === null ? "·" : val,
        state: states[idx] || (val === null ? "muted" : "default"),
    }));
}

export default {
    id: 70,
    title: "70. Climbing Stairs — Bottom-Up Fibonacci DP",
    subtitle:
        "Seeds `dp[0] = 1` and `dp[1] = 1`, then computes `dp[i] = dp[i - 1] + dp[i - 2]` up to `n` in $O(n)$ time and $O(n)$ space.",
    presets: [
        { name: "Example 1 (n = 2)", input: { n: 2 } },
        { name: "Example 2 (n = 3)", input: { n: 3 } },
        { name: "n = 5", input: { n: 5 } },
        { name: "n = 8", input: { n: 8 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (steps, 1 to 25)",
            type: "number",
            min: 1,
            max: 25,
            placeholder: "5",
        },
    ],
    code: [
        "int climbStairs(int n) {",
        "    vector<int> dp(n + 1);",
        "    dp[0] = 1;",
        "    dp[1] = 1;",
        "    for (int i = 2; i <= n; ++i)",
        "        dp[i] = dp[i - 1] + dp[i - 2];",
        "    return dp[n];",
        "}",
    ],
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 1 || n > 25) {
            throw new Error("n must be an integer between 1 and 25.");
        }

        const dp = Array(n + 1).fill(null);
        dp[0] = 1;
        dp[1] = 1;
        const steps = [];

        steps.push({
            title: "Seed Base Cases `dp[0] = 1`, `dp[1] = 1`",
            note: "There is `1` way to stand at step `0` (take 0 steps) and `1` way to reach step `1` (one 1-step).",
            activeLine: 3,
            vars: { n, "dp[0]": 1, "dp[1]": 1 },
            views: [
                {
                    type: "kv",
                    label: "Execution State",
                    items: [
                        { label: "Phase", value: "Base cases" },
                        { label: "n", value: n },
                        { label: "dp[0]", value: 1 },
                        { label: "dp[1]", value: 1 },
                    ],
                },
                {
                    type: "array",
                    label: "dp",
                    items: buildDpItems(dp, { 0: "highlight", 1: "highlight" }),
                },
            ],
        });

        for (let i = 2; i <= n; i += 1) {
            const prev1 = dp[i - 1];
            const prev2 = dp[i - 2];
            dp[i] = prev1 + prev2;

            steps.push({
                title: `Compute \`dp[${i}] = dp[${i - 1}] + dp[${i - 2}] = ${prev1} + ${prev2} = ${dp[i]}\``,
                note: `Reach step \`${i}\` by taking 1 step from \`${i - 1}\` (\`${prev1}\` ways) or 2 steps from \`${i - 2}\` (\`${prev2}\` ways).`,
                activeLine: 5,
                vars: { i, "dp[i-2]": prev2, "dp[i-1]": prev1, "dp[i]": dp[i] },
                views: [
                    {
                        type: "kv",
                        label: "Execution State",
                        items: [
                            { label: "i", value: i },
                            { label: "dp[i - 2]", value: prev2 },
                            { label: "dp[i - 1]", value: prev1 },
                            { label: "dp[i]", value: dp[i], accent: true },
                        ],
                    },
                    {
                        type: "array",
                        label: "dp",
                        items: buildDpItems(dp, {
                            [i - 2]: "highlight",
                            [i - 1]: "highlight",
                            [i]: "active",
                        }),
                        pointers: [
                            { index: i - 2, name: "i-2", position: "bottom", color: "#b45309" },
                            { index: i - 1, name: "i-1", position: "bottom", color: "#0f766e" },
                            { index: i, name: "i", position: "top", color: "#2563eb" },
                        ],
                    },
                ],
            });
        }

        steps.push({
            title: `Return \`dp[${n}] = ${dp[n]}\``,
            note: `There are \`${dp[n]}\` distinct ways to climb a staircase of \`${n}\` steps.`,
            activeLine: 6,
            vars: { n, result: dp[n] },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Steps (n)", value: n },
                        { label: "Distinct Ways", value: dp[n], accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "Final dp Array",
                    items: buildDpItems(dp, { [n]: "found" }),
                    pointers: [{ index: n, name: "answer", position: "top", color: "#0f766e" }],
                },
            ],
        });

        return steps;
    },
};
