export default {
    id: 53,
    title: "53. Maximum Subarray — Kadane's Algorithm",
    subtitle:
        "Updates `currentMax = max(nums[i], currentMax + nums[i])` and `globalMax = max(currentMax, globalMax)` in a single $O(n)$ scan.",
    presets: [
        { name: "Example 1", input: { nums: [-2, 1, -3, 4, -1, 2, 1, -5, 4] } },
        { name: "All Negative", input: { nums: [-5, -2, -8, -1] } },
        { name: "All Positive", input: { nums: [3, 2, 5, 1] } },
        { name: "Single Element", input: { nums: [7] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (comma-separated integers)",
            type: "array",
            placeholder: "-2, 1, -3, 4, -1, 2, 1, -5, 4",
        },
    ],
    code: [
        "int maxSubArray(int* nums, int numsSize) {",
        "    int globalMax = nums[0];",
        "    int currentMax = nums[0];",
        "    for (int i = 1; i < numsSize; ++i) {",
        "        currentMax = max(nums[i], currentMax + nums[i]);",
        "        globalMax = max(currentMax, globalMax);",
        "    }",
        "    return globalMax;",
        "}",
    ],
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length === 0) {
            throw new Error("nums must contain at least 1 integer.");
        }
        if (nums.length > 30) {
            throw new Error("Please enter at most 30 elements in nums.");
        }
        if (!nums.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }

        const buildItems = (curStart, curEnd, activeIdx, bestStart, bestEnd, mode = "scan") =>
            nums.map((val, idx) => {
                if (mode === "done") {
                    return { value: val, state: idx >= bestStart && idx <= bestEnd ? "found" : "muted" };
                }
                if (idx === activeIdx) return { value: val, state: "active" };
                if (idx >= curStart && idx <= curEnd) return { value: val, state: "highlight" };
                if (idx >= bestStart && idx <= bestEnd) return { value: val, state: "found" };
                return { value: val, state: "default" };
            });

        let globalMax = nums[0];
        let currentMax = nums[0];
        let curStart = 0;
        let bestStart = 0;
        let bestEnd = 0;
        const steps = [];

        steps.push({
            title: "Initialize `globalMax` and `currentMax` to `nums[0]`",
            note: `Start with the single-element subarray \`[${nums[0]}]\` at index \`0\`.`,
            activeLine: 2,
            vars: { i: 0, currentMax, globalMax },
            views: [
                {
                    type: "kv",
                    label: "Kadane State",
                    items: [
                        { label: "i", value: 0 },
                        { label: "currentMax", value: currentMax },
                        { label: "globalMax", value: globalMax, accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "nums",
                    items: buildItems(0, 0, 0, 0, 0),
                    pointers: [{ index: 0, name: "i", position: "top" }],
                },
            ],
        });

        for (let i = 1; i < nums.length; i += 1) {
            const val = nums[i];
            const extended = currentMax + val;
            const restart = val > extended;
            if (restart) {
                currentMax = val;
                curStart = i;
            } else {
                currentMax = extended;
            }

            const newBest = currentMax > globalMax;
            if (newBest) {
                globalMax = currentMax;
                bestStart = curStart;
                bestEnd = i;
            }

            const bestNote = newBest
                ? `New best! Update \`globalMax\` to \`${globalMax}\`.`
                : `Keep \`globalMax = ${globalMax}\`.`;

            steps.push({
                title: `i = ${i}: ${restart ? "Start fresh" : "Extend"} subarray (currentMax = ${currentMax})`,
                note: `Compare \`nums[${i}] = ${val}\` vs \`extend = ${extended}\` $\\to$ choose \`${currentMax}\`. ${bestNote}`,
                activeLine: newBest ? 5 : 4,
                vars: { i, "nums[i]": val, extended, currentMax, globalMax },
                views: [
                    {
                        type: "kv",
                        label: "Kadane State",
                        items: [
                            { label: "i", value: i },
                            { label: "Decision", value: restart ? "Restart" : "Extend" },
                            { label: "currentMax", value: currentMax },
                            { label: "globalMax", value: globalMax, accent: true },
                        ],
                    },
                    {
                        type: "array",
                        label: "nums (highlight = current, green = best)",
                        items: buildItems(curStart, i, i, bestStart, bestEnd),
                        pointers: [
                            { index: curStart, name: "start", position: "bottom", color: "#0f766e" },
                            { index: i, name: "i", position: "top" },
                        ],
                    },
                ],
            });
        }

        steps.push({
            title: `Return globalMax = ${globalMax}`,
            note: `Best contiguous subarray is \`nums[${bestStart}..${bestEnd}] = [${nums.slice(bestStart, bestEnd + 1).join(", ")}]\` with sum \`${globalMax}\`.`,
            activeLine: 7,
            vars: { bestStart, bestEnd, result: globalMax },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Best Range", value: `[${bestStart}..${bestEnd}]` },
                        { label: "globalMax", value: globalMax, accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "nums (winning subarray highlighted)",
                    items: buildItems(curStart, nums.length - 1, -1, bestStart, bestEnd, "done"),
                    pointers: [
                        { index: bestStart, name: "L", position: "bottom", color: "#0f766e" },
                        { index: bestEnd, name: "R", position: "bottom", color: "#0f766e" },
                    ],
                },
            ],
        });

        return steps;
    },
};
