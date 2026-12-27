export default {
    id: 31,
    title: "31. Next Permutation",
    subtitle:
        "Illustrates `std::next_permutation`: locate rightmost ascending pivot, swap with smallest larger suffix element, and reverse the suffix.",
    presets: [
        { name: "Example 1", input: { nums: [1, 2, 3] } },
        { name: "Classic Pivot", input: { nums: [1, 3, 5, 4, 2] } },
        { name: "Wrap Around", input: { nums: [3, 2, 1] } },
        { name: "Duplicates", input: { nums: [1, 1, 5] } },
    ],
    fields: [
        { key: "nums", label: "nums (1 to 12 integers)", type: "array", placeholder: "1, 3, 5, 4, 2" },
    ],
    code: [
        "void nextPermutation(vector<int>& nums) {",
        "    next_permutation(begin(nums), end(nums));",
        "}",
    ],
    trace(input) {
        const raw = input?.nums;
        if (!Array.isArray(raw) || raw.length < 1 || raw.length > 12 || !raw.every((x) => Number.isInteger(x))) {
            throw new Error("nums must contain 1 to 12 integers.");
        }

        const nums = [...raw];
        const n = nums.length;
        const steps = [];

        steps.push({
            title: `Start with \`[${nums.join(", ")}]\``,
            note: "Search from right to left for the first descending pair `nums[pivot] < nums[pivot + 1]`.",
            activeLine: 1,
            vars: { nums: `[${nums.join(", ")}]` },
            views: [
                { type: "kv", label: "State", items: [{ label: "Phase", value: "Initial Array" }, { label: "Length", value: n }] },
                { type: "array", label: "nums", items: nums.map((v) => ({ value: v, state: "default" })) },
            ],
        });

        let pivot = n - 2;
        while (pivot >= 0 && nums[pivot] >= nums[pivot + 1]) {
            pivot -= 1;
        }

        if (pivot >= 0) {
            steps.push({
                title: `Found pivot at index \`${pivot}\` (\`nums[${pivot}] = ${nums[pivot]} < ${nums[pivot + 1]}\`)`,
                note: `Suffix \`[${pivot + 1}..${n - 1}]\` is non-increasing, so \`${nums[pivot]}\` is the rightmost position we can increase.`,
                activeLine: 1,
                vars: { pivot, pivotVal: nums[pivot] },
                views: [
                    {
                        type: "kv",
                        label: "Step 1: Find Pivot",
                        items: [
                            { label: "pivot", value: pivot, accent: true },
                            { label: "nums[pivot]", value: nums[pivot] },
                        ],
                    },
                    {
                        type: "array",
                        label: "nums",
                        items: nums.map((v, idx) => ({
                            value: v,
                            state: idx === pivot ? "active" : idx > pivot ? "highlight" : "default",
                        })),
                        pointers: [{ index: pivot, name: "pivot", position: "top" }],
                    },
                ],
            });

            let succ = n - 1;
            while (nums[succ] <= nums[pivot]) {
                succ -= 1;
            }

            const prevPivotVal = nums[pivot];
            const prevSuccVal = nums[succ];
            [nums[pivot], nums[succ]] = [nums[succ], nums[pivot]];

            steps.push({
                title: `Swap \`nums[${pivot}] = ${prevPivotVal}\` with rightmost successor \`nums[${succ}] = ${prevSuccVal}\``,
                note: `\`${prevSuccVal}\` is the smallest value in the suffix strictly greater than \`${prevPivotVal}\`.`,
                activeLine: 1,
                vars: { pivot, succ, swappedValues: `${prevPivotVal} <-> ${prevSuccVal}` },
                views: [
                    {
                        type: "kv",
                        label: "Step 2: Swap Successor",
                        items: [
                            { label: "pivot", value: pivot },
                            { label: "succ", value: succ },
                            { label: "Swapped", value: `${prevPivotVal} ↔ ${prevSuccVal}`, accent: true },
                        ],
                    },
                    {
                        type: "array",
                        label: "nums (after swap)",
                        items: nums.map((v, idx) => ({
                            value: v,
                            state: idx === pivot || idx === succ ? "active" : idx > pivot ? "highlight" : "default",
                        })),
                        pointers: [
                            { index: pivot, name: "pivot", position: "top" },
                            { index: succ, name: "succ", position: "bottom", color: "#0f766e" },
                        ],
                    },
                ],
            });
        } else {
            steps.push({
                title: "Entire array is non-increasing — No pivot exists",
                note: "`nums` is already the largest lexicographical permutation; reverse the whole array to wrap around.",
                activeLine: 1,
                vars: { pivot: -1 },
                views: [
                    { type: "kv", label: "Step 1: Find Pivot", items: [{ label: "pivot", value: "None (-1)", accent: true }] },
                    { type: "array", label: "nums", items: nums.map((v) => ({ value: v, state: "highlight" })) },
                ],
            });
        }

        let lo = pivot + 1;
        let hi = n - 1;
        while (lo < hi) {
            [nums[lo], nums[hi]] = [nums[hi], nums[lo]];
            lo += 1;
            hi -= 1;
        }

        steps.push({
            title: `Reverse suffix \`[${pivot + 1}..${n - 1}]\` $\\to$ Result: \`[${nums.join(", ")}]\``,
            note: "Sorting the reversed suffix ascending yields the immediate next permutation.",
            activeLine: 1,
            vars: { result: `[${nums.join(", ")}]` },
            views: [
                {
                    type: "kv",
                    label: "Step 3: Reverse Suffix",
                    items: [
                        { label: "Reversed Range", value: `[${pivot + 1}..${n - 1}]` },
                        { label: "Next Permutation", value: `[${nums.join(", ")}]`, accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "nums (final)",
                    items: nums.map((v, idx) => ({ value: v, state: idx > pivot ? "found" : "default" })),
                },
            ],
        });

        return steps;
    },
};
