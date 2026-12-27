export default {
    id: 45,
    title: "45. Jump Game II",
    subtitle:
        "Fills `dp[i]` from right to left storing `(min jumps from i to n - 1) + 1` (with `0` meaning unreachable) and returns `dp[0] - 1`.",
    presets: [
        { name: "Example 1", input: { nums: [2, 3, 1, 1, 4] } },
        { name: "Example 2", input: { nums: [2, 3, 0, 1, 4] } },
        { name: "Unit Jumps", input: { nums: [1, 2, 1, 1, 1] } },
        { name: "Single Cell", input: { nums: [0] } },
    ],
    fields: [
        { key: "nums", label: "nums (non-negative ints, reachable end)", type: "array", placeholder: "2, 3, 1, 1, 4" },
    ],
    code: [
        "int jump(vector<int>& nums) {",
        "    int n = nums.size();",
        "    vector<int> dp(n);",
        "    dp.back() = 1;",
        "    for (int i = n - 2; i >= 0; --i) {",
        "        int minNext = INT_MAX;",
        "        for (int j = 1; j <= nums[i] && i + j < n; ++j)",
        "            if (dp[i + j]) minNext = min(minNext, dp[i + j]);",
        "        if (minNext != INT_MAX) dp[i] = minNext + 1;",
        "    }",
        "    return dp[0] - 1;",
        "}",
    ],
    trace(input) {
        const raw = input?.nums;
        if (!Array.isArray(raw) || raw.length < 1 || raw.length > 12 || !raw.every((x) => Number.isInteger(x) && x >= 0)) {
            throw new Error("nums must contain 1 to 12 non-negative integers.");
        }

        const nums = [...raw];
        const n = nums.length;
        const dp = new Array(n).fill(0);
        dp[n - 1] = 1;
        const steps = [];

        steps.push({
            title: `Base case: set \`dp[${n - 1}] = 1\` (0 jumps from last index)`,
            note: "Stores `jumps + 1` so `0` cleanly represents unreachable indices.",
            activeLine: 3,
            vars: { n, [`dp[${n - 1}]`]: 1 },
            views: [
                { type: "kv", label: "DP State", items: [{ label: "Phase", value: "Base Case" }, { label: "Last Index", value: n - 1 }] },
                { type: "array", label: "nums", items: nums.map((v, idx) => ({ value: v, state: idx === n - 1 ? "found" : "default" })) },
                { type: "array", label: "dp (jumps + 1)", items: dp.map((v, idx) => ({ value: v, state: idx === n - 1 ? "found" : "muted" })) },
            ],
        });

        for (let i = n - 2; i >= 0; i -= 1) {
            const reachEnd = Math.min(n - 1, i + nums[i]);
            let minNext = Infinity;
            for (let j = 1; j <= nums[i] && i + j < n; j += 1) {
                if (dp[i + j] > 0) {
                    minNext = Math.min(minNext, dp[i + j]);
                }
            }
            if (minNext !== Infinity) {
                dp[i] = minNext + 1;
            }

            steps.push({
                title: minNext !== Infinity
                    ? `\`i = ${i}\` (reach \`[${i + 1}..${reachEnd}]\`): \`dp[${i}] = ${minNext} + 1 = ${dp[i]}\``
                    : `\`i = ${i}\`: no reachable index can reach end (\`dp[${i}] = 0\`)`,
                note: minNext !== Infinity
                    ? `From index \`${i}\`, minimum jumps to the end is \`${dp[i] - 1}\`.`
                    : "Unreachable slot (likely `nums[i] == 0` or blocked).",
                activeLine: minNext !== Infinity ? 8 : 7,
                vars: { i, maxJump: nums[i], dp_i: dp[i] },
                views: [
                    {
                        type: "kv",
                        label: "DP Transition",
                        items: [
                            { label: "i", value: i },
                            { label: "Reach", value: nums[i] > 0 ? `[${i + 1}..${reachEnd}]` : "None" },
                            { label: "dp[i]", value: dp[i], accent: dp[i] > 0 },
                        ],
                    },
                    {
                        type: "array",
                        label: "nums",
                        items: nums.map((v, idx) => ({
                            value: v,
                            state: idx === i ? "active" : idx > i && idx <= reachEnd ? "highlight" : "default",
                        })),
                        pointers: [{ index: i, name: "i", position: "top" }],
                    },
                    {
                        type: "array",
                        label: "dp (jumps + 1)",
                        items: dp.map((v, idx) => ({
                            value: v,
                            state: idx === i ? (v > 0 ? "found" : "removed") : v > 0 ? "highlight" : "muted",
                        })),
                        pointers: [{ index: i, name: "i", position: "top" }],
                    },
                ],
            });
        }

        if (dp[0] === 0) {
            throw new Error("Last index is not reachable from index 0 with the given nums.");
        }

        steps.push({
            title: `Return \`dp[0] - 1 = ${dp[0] - 1}\``,
            note: `Minimum jumps required from index \`0\` to \`${n - 1}\` is \`${dp[0] - 1}\`.`,
            activeLine: 10,
            vars: { result: dp[0] - 1 },
            views: [
                { type: "kv", label: "Final Result", items: [{ label: "Min Jumps", value: dp[0] - 1, accent: true }] },
                { type: "array", label: "dp (jumps + 1)", items: dp.map((v, idx) => ({ value: v, state: idx === 0 ? "found" : "default" })) },
            ],
        });

        return steps;
    },
};
