/**
 * Interactive step visualization for LeetCode #268: Missing Number.
 * Grounded strictly in `0/268. Missing Number.md`:
 *   int n = nums.size();
 *   int total = n * (n + 1) / 2;
 *   for (int num : nums)
 *       total -= num;
 *   return total;
 */

function makeViews({ nums, activeIdx, initialSum, total, done, currentNum }) {
    return [
        {
            type: "kv",
            label: "Gauss Sum State",
            items: [
                { label: "n", value: String(nums.length) },
                { label: "n*(n+1)/2", value: String(initialSum) },
                { label: "num", value: currentNum === null ? "—" : String(currentNum) },
                { label: "total", value: String(total), accent: true },
            ],
        },
        {
            type: "array",
            label: "nums (distinct values in [0, n])",
            items: nums.map((val, idx) => {
                let state = "default";
                if (activeIdx !== null && idx === activeIdx) state = "active";
                else if (done || (activeIdx !== null && idx < activeIdx)) state = "muted";
                return { value: val, state };
            }),
            pointers: activeIdx === null ? [] : [{ name: "num", index: activeIdx, color: "brass" }],
        },
        {
            type: "bars",
            label: "Remaining Sum vs. Expected Sum",
            maxValue: Math.max(1, initialSum),
            items: [
                {
                    label: "expected",
                    value: initialSum,
                    state: "muted",
                },
                {
                    label: "subtracted",
                    value: initialSum - total,
                    state: done ? "active" : "highlight",
                },
                {
                    label: "total",
                    value: total,
                    state: done ? "found" : "active",
                },
            ],
        },
    ];
}

export default {
    id: 268,
    title: "268. Missing Number",
    subtitle: "Starts with the Gauss sum `n * (n + 1) / 2` and subtracts every value in `nums` so only the missing integer remains.",
    presets: [
        { name: "Example 1 ([3,0,1])", input: { nums: [3, 0, 1] } },
        { name: "Example 2 ([0,1])", input: { nums: [0, 1] } },
        { name: "Example 3 (n = 9)", input: { nums: [9, 6, 4, 2, 3, 5, 7, 0, 1] } },
        { name: "Missing Zero ([1,2,3])", input: { nums: [1, 2, 3] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (n distinct integers from [0, n])",
            type: "array",
            placeholder: "3, 0, 1",
        },
    ],
    randomInput() {
        const n = 3 + Math.floor(Math.random() * 8);
        const missing = Math.floor(Math.random() * (n + 1));
        const nums = [];
        for (let i = 0; i <= n; i += 1) {
            if (i !== missing) nums.push(i);
        }
        for (let i = nums.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [nums[i], nums[j]] = [nums[j], nums[i]];
        }
        return { nums };
    },
    code: [
        "int missingNumber(vector<int>& nums) {",
        "    int n = nums.size();",
        "    int total = n * (n + 1) / 2;",
        "",
        "    for (int num : nums)",
        "        total -= num;",
        "",
        "    return total;",
        "}",
    ],
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length < 1 || nums.length > 30) {
            throw new Error("nums must contain between 1 and 30 integers.");
        }
        if (!nums.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }
        const n = nums.length;
        const seen = new Set(nums);
        if (seen.size !== n || nums.some((x) => x < 0 || x > n)) {
            throw new Error(`nums must contain ${n} distinct integers in the range [0, ${n}].`);
        }

        const initialSum = (n * (n + 1)) / 2;
        let total = initialSum;
        const steps = [];

        steps.push({
            title: `Initialize total = ${n} × ${n + 1} / 2 = ${initialSum}`,
            note: `All integers in \`[0, ${n}]\` sum to \`${initialSum}\`. Subtract each element of \`nums\` to expose the missing value.`,
            vars: { n, total },
            views: makeViews({ nums, activeIdx: null, initialSum, total, done: false, currentNum: null }),
        });

        for (let i = 0; i < n; i += 1) {
            const num = nums[i];
            const prev = total;
            total -= num;
            steps.push({
                title: `Subtract nums[${i}] = ${num} -> total = ${total}`,
                note: `\`total = ${prev} - ${num} = ${total}\`.`,
                vars: { i, num, total },
                views: makeViews({ nums, activeIdx: i, initialSum, total, done: false, currentNum: num }),
            });
        }

        steps.push({
            title: `Return total = ${total}`,
            note: `All ${n} present numbers have been subtracted; \`${total}\` is the only number in \`[0, ${n}]\` missing from \`nums\`.`,
            vars: { n, initialSum, missing: total },
            views: makeViews({ nums, activeIdx: null, initialSum, total, done: true, currentNum: null }),
        });

        Object.assign(steps[steps.length - 1], { result: total, computationComplete: true });
        return steps;
    },
};
