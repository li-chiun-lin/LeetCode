export default {
    id: 26,
    title: "26. Remove Duplicates from Sorted Array",
    subtitle:
        "Starts `readIdx` at `1` to compare against `nums[writeIdx]` (`writeIdx = 0`), copying each new unique value forward in-place.",
    presets: [
        { name: "Example 1", input: { nums: [1, 1, 2] } },
        { name: "Example 2", input: { nums: [0, 0, 1, 1, 1, 2, 2, 3, 3, 4] } },
        { name: "All Unique", input: { nums: [1, 2, 3, 4] } },
        { name: "All Same", input: { nums: [5, 5, 5, 5] } },
    ],
    fields: [
        { key: "nums", label: "nums (sorted integers)", type: "array", placeholder: "0, 0, 1, 1, 1, 2, 2, 3, 3, 4" },
    ],
    code: [
        "int removeDuplicates(int* nums, int numsSize) {",
        "    if (numsSize <= 1) return numsSize;",
        "    int writeIdx = 0;",
        "    for (int readIdx = 1; readIdx < numsSize; ++readIdx) {",
        "        if (nums[writeIdx] != nums[readIdx]) {",
        "            ++writeIdx;",
        "            nums[writeIdx] = nums[readIdx];",
        "        }",
        "    }",
        "    return writeIdx + 1;",
        "}",
    ],
    trace(input) {
        const raw = input?.nums;
        if (!Array.isArray(raw) || raw.length > 16 || !raw.every((x) => Number.isInteger(x))) {
            throw new Error("nums must contain 0 to 16 integers.");
        }
        for (let i = 1; i < raw.length; i += 1) {
            if (raw[i] < raw[i - 1]) {
                throw new Error("nums must be sorted in non-decreasing order.");
            }
        }

        const nums = [...raw];
        const steps = [];

        if (nums.length <= 1) {
            steps.push({
                title: `\`numsSize = ${nums.length} <= 1\` — Return \`${nums.length}\``,
                note: "An array with 0 or 1 element already has no duplicates.",
                activeLine: 1,
                vars: { numsSize: nums.length, k: nums.length },
                views: [
                    { type: "kv", label: "Result", items: [{ label: "Unique Count", value: nums.length, accent: true }] },
                    {
                        type: "array",
                        label: "nums",
                        items: nums.length === 0 ? [{ value: "∅", state: "muted" }] : [{ value: nums[0], state: "found" }],
                    },
                ],
            });
            return steps;
        }

        let writeIdx = 0;
        steps.push({
            title: "Init `writeIdx = 0` (`nums[0] = " + nums[0] + "`), scan `readIdx` from `1`",
            note: "`nums[0]` is kept as the first unique element; start comparing from `readIdx = 1`.",
            activeLine: 2,
            vars: { writeIdx, uniqueCount: 1 },
            views: [
                {
                    type: "kv",
                    label: "Pointer State",
                    items: [
                        { label: "writeIdx", value: writeIdx },
                        { label: "Unique Count", value: 1, accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "nums",
                    items: nums.map((v, idx) => ({ value: v, state: idx === 0 ? "found" : "default" })),
                    pointers: [{ index: 0, name: "writeIdx", position: "bottom", color: "#0f766e" }],
                },
            ],
        });

        for (let readIdx = 1; readIdx < nums.length; readIdx += 1) {
            if (nums[writeIdx] !== nums[readIdx]) {
                const prevWrite = writeIdx;
                writeIdx += 1;
                nums[writeIdx] = nums[readIdx];
                steps.push({
                    title: `\`nums[${prevWrite}] != nums[${readIdx}]\` (${nums[readIdx]}) $\\to$ write to \`nums[${writeIdx}]\``,
                    note: `Found new unique value \`${nums[readIdx]}\`; increment \`writeIdx\` to \`${writeIdx}\` and store it.`,
                    activeLine: 6,
                    vars: { readIdx, writeIdx, value: nums[writeIdx], uniqueCount: writeIdx + 1 },
                    views: [
                        {
                            type: "kv",
                            label: "Pointer State",
                            items: [
                                { label: "readIdx", value: readIdx },
                                { label: "writeIdx", value: writeIdx },
                                { label: "Unique Count", value: writeIdx + 1, accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "nums",
                            items: nums.map((v, idx) => ({
                                value: v,
                                state: idx === writeIdx ? "active" : idx < writeIdx ? "found" : "default",
                            })),
                            pointers: [
                                { index: readIdx, name: "readIdx", position: "top" },
                                { index: writeIdx, name: "writeIdx", position: "bottom", color: "#0f766e" },
                            ],
                        },
                    ],
                });
            } else {
                steps.push({
                    title: `\`readIdx = ${readIdx}\`: \`nums[${readIdx}] == nums[${writeIdx}]\` (${nums[readIdx]}) — Skip`,
                    note: `Value \`${nums[readIdx]}\` duplicates \`nums[${writeIdx}]\`, so advance \`readIdx\`.`,
                    activeLine: 4,
                    vars: { readIdx, writeIdx, value: nums[readIdx], uniqueCount: writeIdx + 1 },
                    views: [
                        {
                            type: "kv",
                            label: "Pointer State",
                            items: [
                                { label: "readIdx", value: readIdx },
                                { label: "writeIdx", value: writeIdx },
                                { label: "Unique Count", value: writeIdx + 1 },
                            ],
                        },
                        {
                            type: "array",
                            label: "nums",
                            items: nums.map((v, idx) => ({
                                value: v,
                                state: idx <= writeIdx ? "found" : idx === readIdx ? "highlight" : "default",
                            })),
                            pointers: [
                                { index: readIdx, name: "readIdx", position: "top" },
                                { index: writeIdx, name: "writeIdx", position: "bottom", color: "#0f766e" },
                            ],
                        },
                    ],
                });
            }
        }

        const k = writeIdx + 1;
        steps.push({
            title: `Return \`writeIdx + 1 = ${k}\` — Unique prefix: \`[${nums.slice(0, k).join(", ")}]\``,
            note: `First \`${k}\` slots hold every unique element in sorted order.`,
            activeLine: 9,
            vars: { k, prefix: `[${nums.slice(0, k).join(", ")}]` },
            views: [
                { type: "kv", label: "Final Result", items: [{ label: "k (Unique Count)", value: k, accent: true }] },
                {
                    type: "array",
                    label: `nums (green = kept [0..${k - 1}])`,
                    items: nums.map((v, idx) => ({ value: v, state: idx < k ? "found" : "muted" })),
                },
            ],
        });

        return steps;
    },
};
