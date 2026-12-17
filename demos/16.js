function buildClosestArray(nums, i, left, right, bestTrip = null, finalMode = false) {
    return nums.map((v, idx) => {
        if (finalMode) {
            return { value: v, state: bestTrip && bestTrip.includes(idx) ? "found" : "muted" };
        }
        if (idx === i) return { value: v, state: "highlight" };
        if (idx === left || idx === right) return { value: v, state: "active" };
        if (idx < i) return { value: v, state: "muted" };
        return { value: v, state: "default" };
    });
}

export default {
    id: 16,
    title: "16. 3Sum Closest — Sorted Two-Pointer Trace",
    subtitle:
        "Sorts `nums`, skips duplicate anchors `i`, steers `left` / `right` toward `target`, and returns early on an exact match.",
    presets: [
        { name: "Example 1", input: { nums: [-1, 2, 1, -4], target: 1 } },
        { name: "All Zero", input: { nums: [0, 0, 0], target: 1 } },
        { name: "Exact Hit", input: { nums: [1, 1, 1, 0], target: 2 } },
    ],
    fields: [
        { key: "nums", label: "nums (comma-separated integers)", type: "array", placeholder: "-1, 2, 1, -4" },
        { key: "target", label: "target", type: "number", placeholder: "1" },
    ],
    code: [
        "int len = nums.size();",
        "int closest = accumulate(begin(nums), begin(nums) + 3, 0);",
        "sort(begin(nums), end(nums));",
        "for (int i = 0; i < len - 2; ++i) {",
        "    if (i > 0 && nums[i] == nums[i - 1]) continue;",
        "    int left = i + 1, right = len - 1;",
        "    while (left < right) {",
        "        int sum = nums[i] + nums[left] + nums[right];",
        "        if (sum == target) return sum;",
        "        if (abs(sum - target) < abs(closest - target)) closest = sum;",
        "        if (sum < target) ++left;",
        "        else --right;",
        "    }",
        "}",
        "return closest;",
    ],
    trace(input) {
        const raw = input?.nums;
        const target = input?.target;
        if (!Array.isArray(raw) || raw.length < 3 || raw.length > 16) {
            throw new Error("nums must contain 3 to 16 integers.");
        }
        if (!raw.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }
        if (!Number.isInteger(target)) {
            throw new Error("target must be an integer.");
        }

        let closest = raw[0] + raw[1] + raw[2];
        const nums = [...raw].sort((a, b) => a - b);
        const len = nums.length;
        const steps = [];
        let bestTrip = null;

        steps.push({
            title: "Init `closest = " + closest + "` and sort `nums`",
            note: "Initial `closest` is sum of first 3 input elements (`" + closest + "`), then sort `nums` $\\to$ `[" + nums.join(", ") + "]`.",
            activeLine: 2,
            vars: { target, closest, "|closest - target|": Math.abs(closest - target) },
            views: [
                {
                    type: "kv",
                    label: "Closest State",
                    items: [
                        { label: "target", value: target },
                        { label: "closest", value: closest, accent: true },
                        { label: "Best Diff", value: Math.abs(closest - target) },
                    ],
                },
                { type: "array", label: "nums (sorted)", items: nums },
            ],
        });

        for (let i = 0; i < len - 2; i += 1) {
            if (i > 0 && nums[i] === nums[i - 1]) {
                steps.push({
                    title: "Anchor `i = " + i + "`: skip duplicate `nums[" + i + "] = " + nums[i] + "`",
                    note: "`nums[" + i + "] == nums[" + (i - 1) + "]`, so skip redundant anchor.",
                    activeLine: 4,
                    vars: { i, "nums[i]": nums[i], closest },
                    views: [
                        {
                            type: "kv",
                            label: "Anchor Skip",
                            items: [
                                { label: "target", value: target },
                                { label: "closest", value: closest, accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "nums (sorted)",
                            items: buildClosestArray(nums, i, -1, -1),
                            pointers: [{ index: i, name: "i (skip)", position: "top", color: "#b45309" }],
                        },
                    ],
                });
                continue;
            }

            let left = i + 1;
            let right = len - 1;

            steps.push({
                title: "Anchor `i = " + i + "` (`nums[i] = " + nums[i] + "`), `left = " + left + "`, `right = " + right + "`",
                note: "Search sorted tail `[" + left + ", " + right + "]` with two pointers.",
                activeLine: 5,
                vars: { i, left, right, closest },
                views: [
                    {
                        type: "kv",
                        label: "Closest State",
                        items: [
                            { label: "target", value: target },
                            { label: "closest", value: closest, accent: true },
                            { label: "Best Diff", value: Math.abs(closest - target) },
                        ],
                    },
                    {
                        type: "array",
                        label: "nums (sorted)",
                        items: buildClosestArray(nums, i, left, right),
                        pointers: [
                            { index: i, name: "i", position: "top", color: "#b45309" },
                            { index: left, name: "left", position: "top" },
                            { index: right, name: "right", position: "bottom", color: "#0f766e" },
                        ],
                    },
                ],
            });

            while (left < right) {
                const sum = nums[i] + nums[left] + nums[right];
                if (sum === target) {
                    steps.push({
                        title: "Exact Match — `sum = " + sum + " == target`, return `" + sum + "`",
                        note: "`nums[" + i + "] + nums[" + left + "] + nums[" + right + "] = " + target + "` has difference `0`; return early.",
                        activeLine: 8,
                        vars: { i, left, right, sum, target },
                        views: [
                            {
                                type: "kv",
                                label: "Exact Match",
                                items: [
                                    { label: "target", value: target },
                                    { label: "Diff", value: 0 },
                                    { label: "Result", value: sum, accent: true },
                                ],
                            },
                            {
                                type: "array",
                                label: "nums (sorted)",
                                items: buildClosestArray(nums, -1, -1, -1, [i, left, right], true),
                                pointers: [
                                    { index: i, name: "i", position: "top", color: "#15803d" },
                                    { index: left, name: "left", position: "top", color: "#15803d" },
                                    { index: right, name: "right", position: "bottom", color: "#0f766e" },
                                ],
                            },
                        ],
                    });
                    return steps;
                }

                const diff = Math.abs(sum - target);
                const improved = diff < Math.abs(closest - target);
                if (improved) {
                    closest = sum;
                    bestTrip = [i, left, right];
                }
                const goRight = sum < target;

                steps.push({
                    title: "`sum = " + nums[i] + " + " + nums[left] + " + " + nums[right] + " = " + sum + "` (diff `" + diff + "`)",
                    note: (improved ? "New best `closest = " + closest + "`! " : "Keep `closest = " + closest + "`. ") +
                        (goRight ? "`sum < target`, so advance `++left`." : "`sum > target`, so move `--right`."),
                    activeLine: goRight ? 10 : 11,
                    vars: { i, left, right, sum, target, closest },
                    views: [
                        {
                            type: "kv",
                            label: "Closest State",
                            items: [
                                { label: "target", value: target },
                                { label: "sum", value: sum },
                                { label: "|sum - target|", value: diff },
                                { label: "closest", value: closest, accent: improved },
                            ],
                        },
                        {
                            type: "array",
                            label: "nums (sorted)",
                            items: buildClosestArray(nums, i, left, right),
                            pointers: [
                                { index: i, name: "i", position: "top", color: "#b45309" },
                                { index: left, name: "left", position: "top" },
                                { index: right, name: "right", position: "bottom", color: "#0f766e" },
                            ],
                        },
                    ],
                });

                if (goRight) left += 1;
                else right -= 1;
            }
        }

        steps.push({
            title: "Return `closest = " + closest + "`",
            note: "All anchors checked; closest triplet sum to `" + target + "` is `" + closest + "`.",
            activeLine: 14,
            vars: { target, closest },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "target", value: target },
                        { label: "closest", value: closest, accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "nums (sorted)",
                    items: buildClosestArray(nums, -1, -1, -1, bestTrip, true),
                },
            ],
        });

        return steps;
    },
};
