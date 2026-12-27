function buildItems(nums, write, read, done = false) {
    return nums.map((val, idx) => {
        let state = "default";
        if (done) {
            state = idx < write ? "found" : "muted";
        } else if (idx === read) {
            state = "active";
        } else if (idx === write - 2) {
            state = "highlight";
        } else if (idx < write) {
            state = "found";
        } else if (idx < read) {
            state = "muted";
        }
        return { value: val, state };
    });
}

function buildPointers(nums, write, read) {
    const ptrs = [];
    const cmp = write - 2;
    if (cmp >= 0 && cmp < nums.length) {
        ptrs.push({ index: cmp, name: "write-2", position: "bottom", color: "#b45309" });
    }
    if (write >= 0 && write < nums.length) {
        ptrs.push({ index: write, name: "write", position: "bottom", color: "#15803d" });
    }
    if (read >= 0 && read < nums.length) {
        ptrs.push({ index: read, name: "read", position: "top", color: "#2563eb" });
    }
    return ptrs;
}

export default {
    id: 80,
    title: "80. Remove Duplicates from Sorted Array II — Fast/Slow Pointers",
    subtitle:
        "Keeps at most two copies per value by comparing `nums[read]` against `nums[write - 2]` in one $O(n)$ in-place pass.",
    presets: [
        { name: "Example 1", input: { nums: [1, 1, 1, 2, 2, 3] } },
        { name: "Example 2", input: { nums: [0, 0, 1, 1, 1, 1, 2, 3, 3] } },
        { name: "Short Array", input: { nums: [1, 1] } },
        { name: "All Identical", input: { nums: [5, 5, 5, 5, 5] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (non-decreasing integers)",
            type: "array",
            placeholder: "1, 1, 1, 2, 2, 3",
        },
    ],
    code: [
        "int write = 2;",
        "if (nums.size() <= 2)",
        "    return nums.size();",
        "for (int read = 2; read < nums.size(); ++read) {",
        "    if (nums[read] != nums[write - 2])",
        "        nums[write++] = nums[read];",
        "}",
        "return write;",
    ],
    trace(input) {
        const raw = input?.nums;
        if (!Array.isArray(raw)) {
            throw new Error("nums must be an array of integers.");
        }
        if (raw.length > 24) {
            throw new Error("Please enter at most 24 elements in nums for clear visualization.");
        }
        if (!raw.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }
        for (let i = 1; i < raw.length; i += 1) {
            if (raw[i] < raw[i - 1]) {
                throw new Error("nums must be sorted in non-decreasing order.");
            }
        }

        const nums = [...raw];
        const steps = [];

        if (nums.length <= 2) {
            steps.push({
                title: `Length ${nums.length} <= 2 — Return ${nums.length}`,
                note: "An array with at most two elements already satisfies the at-most-twice rule.",
                activeLine: 2,
                vars: { "nums.size()": nums.length, result: nums.length },
                views: [
                    {
                        type: "kv",
                        label: "Result",
                        items: [
                            { label: "Phase", value: "Solved" },
                            { label: "k (return)", value: nums.length, accent: true },
                        ],
                    },
                    {
                        type: "array",
                        label: "nums",
                        items: nums.length
                            ? nums.map((v) => ({ value: v, state: "found" }))
                            : [{ value: "(empty)", state: "muted" }],
                    },
                ],
            });
            return steps;
        }

        let write = 2;

        steps.push({
            title: "Initialize `write = 2`, `read = 2`",
            note: "The first two elements `nums[0]` and `nums[1]` are always kept. Scan from index `2` onward.",
            activeLine: 0,
            vars: { write, read: 2 },
            views: [
                {
                    type: "kv",
                    label: "Pointers",
                    items: [
                        { label: "write", value: write },
                        { label: "read", value: 2 },
                        { label: "compare", value: "nums[read] != nums[write - 2]" },
                    ],
                },
                {
                    type: "array",
                    label: "nums",
                    items: buildItems(nums, write, 2),
                    pointers: buildPointers(nums, write, 2),
                },
            ],
        });

        for (let read = 2; read < nums.length; read += 1) {
            const readVal = nums[read];
            const cmpVal = nums[write - 2];
            if (readVal !== cmpVal) {
                const prevWrite = write;
                nums[write] = readVal;
                write += 1;
                steps.push({
                    title: `Keep \`nums[${read}] = ${readVal}\` (!= \`${cmpVal}\`)`,
                    note: "`nums[" + read + "] = " + readVal + "` differs from `nums[" + (prevWrite - 2) + "] = " + cmpVal + "`, so write it to `nums[" + prevWrite + "]` and advance `write` to `" + write + "`.",
                    activeLine: 5,
                    vars: { read, write, readVal, cmpVal, action: `nums[${prevWrite}] = ${readVal}` },
                    views: [
                        {
                            type: "kv",
                            label: "Pointers",
                            items: [
                                { label: "read", value: read },
                                { label: "write", value: write },
                                { label: "Check", value: `${readVal} != ${cmpVal}` },
                                { label: "Action", value: `keep at idx ${prevWrite}`, accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "nums",
                            items: buildItems(nums, write, read),
                            pointers: buildPointers(nums, write, read),
                        },
                    ],
                });
            } else {
                steps.push({
                    title: `Skip \`nums[${read}] = ${readVal}\` (== \`${cmpVal}\`)`,
                    note: "`nums[" + read + "]` equals `nums[" + (write - 2) + "]`, meaning two copies of `" + readVal + "` are already kept.",
                    activeLine: 4,
                    vars: { read, write, readVal, cmpVal, action: "skip" },
                    views: [
                        {
                            type: "kv",
                            label: "Pointers",
                            items: [
                                { label: "read", value: read },
                                { label: "write", value: write },
                                { label: "Check", value: `${readVal} == ${cmpVal}` },
                                { label: "Action", value: "skip duplicate" },
                            ],
                        },
                        {
                            type: "array",
                            label: "nums",
                            items: buildItems(nums, write, read),
                            pointers: buildPointers(nums, write, read),
                        },
                    ],
                });
            }
        }

        steps.push({
            title: `Done — Return \`write = ${write}\``,
            note: "First `" + write + "` elements hold the valid result: `[" + nums.slice(0, write).join(", ") + "]`.",
            activeLine: 7,
            vars: { result: write, prefix: `[${nums.slice(0, write).join(", ")}]` },
            views: [
                {
                    type: "kv",
                    label: "Result",
                    items: [
                        { label: "Phase", value: "Solved" },
                        { label: "k (write)", value: write, accent: true },
                        { label: "Kept Prefix", value: `[${nums.slice(0, write).join(", ")}]` },
                    ],
                },
                {
                    type: "array",
                    label: "nums (green = kept prefix)",
                    items: buildItems(nums, write, nums.length, true),
                },
            ],
        });

        return steps;
    },
};
