const MAX_STEPS = 200;

function buildFourSumArray(nums, highlightIndices = new Set(), activeIndices = new Set(), foundSet = new Set()) {
    return nums.map((v, idx) => {
        if (foundSet.has(idx)) return { value: v, state: "found" };
        if (activeIndices.has(idx)) return { value: v, state: "active" };
        if (highlightIndices.has(idx)) return { value: v, state: "highlight" };
        return { value: v, state: "default" };
    });
}

export default {
    id: 18,
    title: "18. 4Sum — Recursive kSum + Two-Pointer Trace",
    subtitle:
        "Sorts `nums`, prunes `kSum` using exact `minSum` / `maxSum` bounds, and solves `k == 2` with `long long` `twoSum`.",
    presets: [
        { name: "Example 1", input: { nums: [1, 0, -1, 0, -2, 2], target: 0 } },
        { name: "All Twos", input: { nums: [2, 2, 2, 2, 2], target: 8 } },
        { name: "Pruned", input: { nums: [1, 2, 3, 4], target: 100 } },
    ],
    fields: [
        { key: "nums", label: "nums (comma-separated integers)", type: "array", placeholder: "1, 0, -1, 0, -2, 2" },
        { key: "target", label: "target", type: "number", placeholder: "0" },
    ],
    code: [
        "vector<vector<int>> kSum(vector<int>& nums, long long target, int start, int k) {",
        "    if (start == nums.size() || nums.size() - start < k) return result;",
        "    long long minSum = (long long)nums[start] * k, maxSum = (long long)nums.back() * k;",
        "    if (minSum > target || maxSum < target) return result;",
        "    if (k == 2) return twoSum(nums, target, start);",
        "    for (int i = start; i < nums.size(); ++i)",
        "        if (i == start || nums[i - 1] != nums[i])",
        "            for (auto& sub : kSum(nums, target - nums[i], i + 1, k - 1))",
        "                result.push_back(concat(nums[i], sub));",
        "    return result;",
        "}",
        "sort(begin(nums), end(nums));",
        "return kSum(nums, target, 0, 4);",
    ],
    trace(input) {
        const raw = input?.nums;
        const target = input?.target;
        if (!Array.isArray(raw) || raw.length < 1 || raw.length > 12) {
            throw new Error("nums must contain 1 to 12 integers.");
        }
        if (!raw.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }
        if (!Number.isInteger(target)) {
            throw new Error("target must be an integer.");
        }

        const nums = [...raw].sort((a, b) => a - b);
        const steps = [];
        const allQuads = [];
        let truncated = false;

        function addStep(step) {
            if (steps.length >= MAX_STEPS) {
                truncated = true;
                return false;
            }
            steps.push(step);
            return true;
        }

        addStep({
            title: "Sort `nums` $\\to$ `[" + nums.join(", ") + "]` and call `kSum(nums, " + target + ", 0, 4)`",
            note: "Reduce `4Sum` $\\to$ `3Sum` $\\to$ `twoSum` using sorted duplicate skipping and `minSum` / `maxSum` pruning.",
            activeLine: 11,
            vars: { target, k: 4 },
            views: [
                {
                    type: "kv",
                    label: "kSum State",
                    items: [
                        { label: "k", value: 4 },
                        { label: "target", value: target },
                        { label: "Quadruplets", value: 0 },
                    ],
                },
                { type: "array", label: "nums (sorted)", items: nums },
            ],
        });

        function twoSum(t, start, prefixIdxs, prefixVals) {
            const res = [];
            let left = start;
            let right = nums.length - 1;
            const hi = new Set(prefixIdxs);

            while (left < right && !truncated) {
                const pairSum = nums[left] + nums[right];
                if (pairSum < t || (left > start && nums[left] === nums[left - 1])) {
                    left += 1;
                } else if (pairSum > t || (right < nums.length - 1 && nums[right] === nums[right + 1])) {
                    right -= 1;
                } else {
                    const quad = [...prefixVals, nums[left], nums[right]];
                    res.push([nums[left], nums[right]]);
                    allQuads.push(quad);
                    const foundSet = new Set([...prefixIdxs, left, right]);
                    addStep({
                        title: "Base `k == 2` (`twoSum`) found `[" + quad.join(", ") + "]`",
                        note: "Prefix `[" + prefixVals.join(", ") + "]` + pair `[" + nums[left] + ", " + nums[right] + "]` sums to `" + target + "`.",
                        activeLine: 4,
                        vars: { k: 2, target: t, left, right, total: allQuads.length },
                        views: [
                            {
                                type: "kv",
                                label: "Match Found",
                                items: [
                                    { label: "Prefix", value: `[${prefixVals.join(", ")}]` },
                                    { label: "Pair", value: `[${nums[left]}, ${nums[right]}]` },
                                    { label: "Quadruplet", value: `[${quad.join(", ")}]`, accent: true },
                                ],
                            },
                            {
                                type: "array",
                                label: "nums (sorted)",
                                items: buildFourSumArray(nums, hi, new Set(), foundSet),
                                pointers: [
                                    { index: left, name: "left", position: "top", color: "#15803d" },
                                    { index: right, name: "right", position: "bottom", color: "#0f766e" },
                                ],
                            },
                            {
                                type: "queue",
                                label: "Found Quadruplets",
                                frontLabel: "First",
                                backLabel: "Latest",
                                items: allQuads.map((q, idx) => ({
                                    value: `[${q.join(", ")}]`,
                                    state: idx === allQuads.length - 1 ? "found" : "default",
                                })),
                            },
                        ],
                    });
                    left += 1;
                    right -= 1;
                }
            }
            return res;
        }

        function kSum(t, start, k, prefixIdxs, prefixVals) {
            if (truncated || start === nums.length || nums.length - start < k) return [];
            const minSum = nums[start] * k;
            const maxSum = nums[nums.length - 1] * k;
            if (minSum > t || maxSum < t) {
                addStep({
                    title: "Prune `kSum(start=" + start + ", k=" + k + ")`: `[" + minSum + ", " + maxSum + "]` misses `" + t + "`",
                    note: "Possible range `[" + minSum + ", " + maxSum + "]` cannot equal `target = " + t + "`.",
                    activeLine: 3,
                    vars: { k, start, target: t, minSum, maxSum },
                    views: [
                        {
                            type: "kv",
                            label: "Pruned Branch",
                            items: [
                                { label: "k", value: k },
                                { label: "target", value: t },
                                { label: "[minSum, maxSum]", value: `[${minSum}, ${maxSum}]`, accent: true },
                                { label: "Prefix", value: prefixVals.length ? `[${prefixVals.join(", ")}]` : "[]" },
                            ],
                        },
                        {
                            type: "array",
                            label: "nums (sorted)",
                            items: buildFourSumArray(nums, new Set(prefixIdxs), new Set([start])),
                            pointers: [{ index: start, name: "start", position: "top", color: "#b45309" }],
                        },
                    ],
                });
                return [];
            }

            if (k === 2) {
                return twoSum(t, start, prefixIdxs, prefixVals);
            }

            const res = [];
            for (let i = start; i < nums.length && !truncated; i += 1) {
                if (i === start || nums[i - 1] !== nums[i]) {
                    addStep({
                        title: "`k = " + k + "`: Fix `nums[" + i + "] = " + nums[i] + "` $\\to$ `kSum(target=" + (t - nums[i]) + ", start=" + (i + 1) + ", k=" + (k - 1) + ")`",
                        note: "Choose `nums[" + i + "] = " + nums[i] + "` and recurse with remaining target `" + (t - nums[i]) + "`.",
                        activeLine: 7,
                        vars: { k, i, "nums[i]": nums[i], nextTarget: t - nums[i] },
                        views: [
                            {
                                type: "kv",
                                label: "kSum Recursion",
                                items: [
                                    { label: "k", value: k },
                                    { label: "start", value: start },
                                    { label: "Next target", value: t - nums[i], accent: true },
                                    { label: "Prefix", value: `[${[...prefixVals, nums[i]].join(", ")}]` },
                                ],
                            },
                            {
                                type: "array",
                                label: "nums (sorted)",
                                items: buildFourSumArray(nums, new Set(prefixIdxs), new Set([i])),
                                pointers: [{ index: i, name: "i", position: "top" }],
                            },
                        ],
                    });
                    const subs = kSum(t - nums[i], i + 1, k - 1, [...prefixIdxs, i], [...prefixVals, nums[i]]);
                    for (const sub of subs) res.push([nums[i], ...sub]);
                }
            }
            return res;
        }

        kSum(target, 0, 4, [], []);

        steps.push({
            title: truncated
                ? "Trace capped at `" + MAX_STEPS + "` steps"
                : "Return `" + allQuads.length + "` unique quadruplet" + (allQuads.length === 1 ? "" : "s"),
            note: allQuads.length ? "Search complete." : "No quadruplet sums to `" + target + "`.",
            activeLine: 12,
            vars: { count: allQuads.length },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [{ label: "Unique Quadruplets", value: allQuads.length, accent: true }],
                },
                {
                    type: "queue",
                    label: "Found Quadruplets",
                    frontLabel: "First",
                    backLabel: "Last",
                    items: allQuads.map((q) => ({ value: `[${q.join(", ")}]`, state: "found" })),
                    emptyText: "None",
                },
            ],
        });

        return steps;
    },
};
