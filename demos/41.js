export default {
    id: 41,
    title: "41. First Missing Positive",
    subtitle:
        "Places every integer $v \\in [1, n]$ into index $v - 1$ via in-place swaps, then scans for the first slot where `nums[i] != i + 1`.",
    presets: [
        { name: "Example 1", input: { nums: [1, 2, 0] } },
        { name: "Example 2", input: { nums: [3, 4, -1, 1] } },
        { name: "Example 3", input: { nums: [7, 8, 9, 11, 12] } },
        { name: "Complete 1..n", input: { nums: [1, 2, 3] } },
    ],
    fields: [
        { key: "nums", label: "nums (1 to 12 integers)", type: "array", placeholder: "3, 4, -1, 1" },
    ],
    code: [
        "int firstMissingPositive(vector<int>& nums) {",
        "    int n = nums.size();",
        "    for (int i = 0; i < n; ++i)",
        "        while (nums[i] > 0 && nums[i] <= n && nums[i] != nums[nums[i] - 1])",
        "            swap(nums[i], nums[nums[i] - 1]);",
        "    for (int i = 0; i < n; ++i)",
        "        if (nums[i] != i + 1) return i + 1;",
        "    return n + 1;",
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
            title: `Start cyclic placement (\`n = ${n}\`)`,
            note: "Target invariant: place every value `v` in `[1..n]` at slot `v - 1`.",
            activeLine: 1,
            vars: { n },
            views: [
                { type: "kv", label: "Phase", items: [{ label: "Phase", value: "Init" }, { label: "n", value: n }] },
                { type: "array", label: "nums", items: nums.map((v) => ({ value: v, state: "default" })) },
            ],
        });

        for (let i = 0; i < n; i += 1) {
            let swapped = false;
            while (nums[i] > 0 && nums[i] <= n && nums[i] !== nums[nums[i] - 1]) {
                swapped = true;
                const val = nums[i];
                const targetIdx = val - 1;
                const other = nums[targetIdx];
                [nums[i], nums[targetIdx]] = [nums[targetIdx], nums[i]];

                steps.push({
                    title: `Swap \`nums[${i}] = ${val}\` into target index \`${targetIdx}\` (with \`${other}\`)`,
                    note: `Placed \`${val}\` at its home slot \`${targetIdx}\` (\`val - 1\`).`,
                    activeLine: 4,
                    vars: { i, placed: val, targetIdx },
                    views: [
                        {
                            type: "kv",
                            label: "Cyclic Swap",
                            items: [
                                { label: "i", value: i },
                                { label: "Placed Value", value: val, accent: true },
                                { label: "Target Slot", value: targetIdx },
                            ],
                        },
                        {
                            type: "array",
                            label: "nums",
                            items: nums.map((v, idx) => ({
                                value: v,
                                state: idx === targetIdx ? "found" : idx === i ? "active" : v === idx + 1 ? "highlight" : "default",
                            })),
                            pointers: [
                                { index: i, name: "i", position: "top" },
                                ...(targetIdx !== i ? [{ index: targetIdx, name: "home", position: "bottom", color: "#0f766e" }] : []),
                            ],
                        },
                    ],
                });
            }

            if (!swapped) {
                steps.push({
                    title: `\`i = ${i}\`: \`nums[${i}] = ${nums[i]}\` — No swap needed`,
                    note: nums[i] <= 0 || nums[i] > n
                        ? `\`${nums[i]}\` is outside \`[1..${n}]\`, so skip it.`
                        : `\`${nums[i]}\` is already at its home slot.`,
                    activeLine: 3,
                    vars: { i, value: nums[i] },
                    views: [
                        { type: "kv", label: "Cyclic Pass", items: [{ label: "i", value: i }, { label: "nums[i]", value: nums[i] }] },
                        {
                            type: "array",
                            label: "nums",
                            items: nums.map((v, idx) => ({
                                value: v,
                                state: idx === i ? (v === idx + 1 ? "found" : "muted") : v === idx + 1 ? "found" : "default",
                            })),
                            pointers: [{ index: i, name: "i", position: "top" }],
                        },
                    ],
                });
            }
        }

        for (let i = 0; i < n; i += 1) {
            if (nums[i] !== i + 1) {
                steps.push({
                    title: `Scan \`i = ${i}\`: \`nums[${i}] = ${nums[i]} != ${i + 1}\` — Return \`${i + 1}\``,
                    note: `Index \`${i}\` does not contain \`${i + 1}\`, so \`${i + 1}\` is the smallest missing positive integer.`,
                    activeLine: 6,
                    vars: { i, answer: i + 1 },
                    views: [
                        { type: "kv", label: "Final Result", items: [{ label: "Missing Positive", value: i + 1, accent: true }] },
                        {
                            type: "array",
                            label: "nums (scan result)",
                            items: nums.map((v, idx) => ({
                                value: v,
                                state: idx < i ? "found" : idx === i ? "removed" : "default",
                            })),
                            pointers: [{ index: i, name: `want ${i + 1}`, position: "top" }],
                        },
                    ],
                });
                return steps;
            }
        }

        steps.push({
            title: `All slots \`1..${n}\` present — Return \`${n + 1}\``,
            note: `Every integer in \`[1..${n}]\` sits in its home slot, so \`${n + 1}\` is missing.`,
            activeLine: 7,
            vars: { answer: n + 1 },
            views: [
                { type: "kv", label: "Final Result", items: [{ label: "Missing Positive", value: n + 1, accent: true }] },
                { type: "array", label: "nums", items: nums.map((v) => ({ value: v, state: "found" })) },
            ],
        });

        return steps;
    },
};
