export default {
    id: 27,
    title: "27. Remove Element",
    subtitle:
        "Scans `left` forward and fills any `nums[left] == val` slot by swapping in the next non-`val` element from `tail`.",
    presets: [
        { name: "Example 1", input: { nums: [3, 2, 2, 3], val: 3 } },
        { name: "Example 2", input: { nums: [0, 1, 2, 2, 3, 0, 4, 2], val: 2 } },
        { name: "All Removed", input: { nums: [4, 4, 4], val: 4 } },
        { name: "None Removed", input: { nums: [1, 2, 3], val: 5 } },
    ],
    fields: [
        { key: "nums", label: "nums (integers)", type: "array", placeholder: "0, 1, 2, 2, 3, 0, 4, 2" },
        { key: "val", label: "val (to remove)", type: "number", placeholder: "2" },
    ],
    code: [
        "int removeElement(int* nums, int numsSize, int val) {",
        "    int left, tail;",
        "    for (left = 0, tail = numsSize - 1; left <= tail; ++left) {",
        "        if (nums[left] == val) {",
        "            while (left < tail && nums[tail] == val)",
        "                --tail;",
        "            if (tail <= left)",
        "                return left;",
        "            nums[left] = nums[tail--];",
        "        }",
        "    }",
        "    return left;",
        "}",
    ],
    trace(input) {
        const raw = input?.nums;
        const val = input?.val;
        if (!Array.isArray(raw) || raw.length > 16 || !raw.every((x) => Number.isInteger(x))) {
            throw new Error("nums must contain 0 to 16 integers.");
        }
        if (!Number.isInteger(val)) {
            throw new Error("val must be an integer.");
        }

        const nums = [...raw];
        const steps = [];
        let left = 0;
        let tail = nums.length - 1;

        steps.push({
            title: `Init \`left = 0\`, \`tail = ${tail}\`, target \`val = ${val}\``,
            note: nums.length === 0 ? "Empty array: loop will terminate immediately." : "Scan `left` toward `tail`, pulling replacements from the right.",
            activeLine: 2,
            vars: { left, tail, val },
            views: [
                {
                    type: "kv",
                    label: "Pointer State",
                    items: [
                        { label: "left", value: left },
                        { label: "tail", value: tail },
                        { label: "val", value: val },
                    ],
                },
                {
                    type: "array",
                    label: "nums",
                    items: nums.length === 0
                        ? [{ value: "∅", state: "muted" }]
                        : nums.map((v) => ({ value: v, state: v === val ? "removed" : "default" })),
                    pointers: nums.length > 0
                        ? [
                            { index: left, name: "left", position: "top" },
                            { index: tail, name: "tail", position: "bottom", color: "#0f766e" },
                        ]
                        : [],
                },
            ],
        });

        let earlyReturn = false;
        for (left = 0; left <= tail; left += 1) {
            if (nums[left] === val) {
                while (left < tail && nums[tail] === val) {
                    steps.push({
                        title: `\`nums[${left}] == ${val}\` and \`nums[${tail}] == ${val}\` $\\to$ \`--tail\``,
                        note: "Skip trailing element equal to `val` before swapping.",
                        activeLine: 5,
                        vars: { left, tail, val },
                        views: [
                            {
                                type: "kv",
                                label: "Pointer State",
                                items: [
                                    { label: "left", value: left },
                                    { label: "tail", value: tail },
                                    { label: "Phase", value: "Retreat tail" },
                                ],
                            },
                            {
                                type: "array",
                                label: "nums",
                                items: nums.map((v, idx) => ({
                                    value: v,
                                    state: idx > tail ? "muted" : idx === left || idx === tail ? "removed" : idx < left ? "found" : "default",
                                })),
                                pointers: [
                                    { index: left, name: "left", position: "top" },
                                    { index: tail, name: "tail", position: "bottom", color: "#0f766e" },
                                ],
                            },
                        ],
                    });
                    tail -= 1;
                }

                if (tail <= left) {
                    steps.push({
                        title: `\`tail (${tail}) <= left (${left})\` — Early return \`${left}\``,
                        note: `Every element from index \`${left}\` to the end equals \`${val}\`.`,
                        activeLine: 7,
                        vars: { left, tail, k: left },
                        views: [
                            {
                                type: "kv",
                                label: "Final Result",
                                items: [
                                    { label: "left", value: left },
                                    { label: "tail", value: tail },
                                    { label: "Kept Count", value: left, accent: true },
                                ],
                            },
                            {
                                type: "array",
                                label: `nums (green = kept [0..${Math.max(-1, left - 1)}])`,
                                items: nums.map((v, idx) => ({ value: v, state: idx < left ? "found" : "muted" })),
                            },
                        ],
                    });
                    earlyReturn = true;
                    break;
                }

                const movedVal = nums[tail];
                nums[left] = movedVal;
                const oldTail = tail;
                tail -= 1;

                steps.push({
                    title: `Replace \`nums[${left}] = ${val}\` with \`nums[${oldTail}] = ${movedVal}\`, \`tail\` $\\to$ \`${tail}\``,
                    note: `Copied non-\`val\` element from \`tail\`; kept prefix now covers \`[0..${left}]\`.`,
                    activeLine: 8,
                    vars: { left, movedVal, tail },
                    views: [
                        {
                            type: "kv",
                            label: "Pointer State",
                            items: [
                                { label: "left", value: left },
                                { label: "tail (after --)", value: tail },
                                { label: "Moved Value", value: movedVal, accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "nums",
                            items: nums.map((v, idx) => ({
                                value: v,
                                state: idx > oldTail - 1 ? "muted" : idx === left ? "active" : idx < left ? "found" : v === val ? "removed" : "default",
                            })),
                            pointers: [
                                { index: left, name: "left", position: "top" },
                                ...(tail >= 0 ? [{ index: tail, name: "tail", position: "bottom", color: "#0f766e" }] : []),
                            ],
                        },
                    ],
                });
            } else {
                steps.push({
                    title: `\`nums[${left}] = ${nums[left]} != ${val}\` — Keep in place`,
                    note: `Advance \`left\` to check the next position.`,
                    activeLine: 3,
                    vars: { left, tail, keptSoFar: left + 1 },
                    views: [
                        {
                            type: "kv",
                            label: "Pointer State",
                            items: [
                                { label: "left", value: left },
                                { label: "tail", value: tail },
                                { label: "Kept Prefix", value: left + 1 },
                            ],
                        },
                        {
                            type: "array",
                            label: "nums",
                            items: nums.map((v, idx) => ({
                                value: v,
                                state: idx > tail ? "muted" : idx <= left ? "found" : v === val ? "removed" : "default",
                            })),
                            pointers: [
                                { index: left, name: "left", position: "top" },
                                ...(tail !== left ? [{ index: tail, name: "tail", position: "bottom", color: "#0f766e" }] : []),
                            ],
                        },
                    ],
                });
            }
        }

        if (!earlyReturn) {
            steps.push({
                title: `Loop ended (\`left = ${left} > tail = ${tail}\`) — Return \`${left}\``,
                note: `First \`${left}\` element(s): \`[${nums.slice(0, left).join(", ")}]\`.`,
                activeLine: 11,
                vars: { k: left, kept: `[${nums.slice(0, left).join(", ")}]` },
                views: [
                    {
                        type: "kv",
                        label: "Final Result",
                        items: [{ label: "k (Kept Count)", value: left, accent: true }],
                    },
                    {
                        type: "array",
                        label: `nums (green = kept [0..${Math.max(-1, left - 1)}])`,
                        items: nums.length === 0
                            ? [{ value: "∅", state: "muted" }]
                            : nums.map((v, idx) => ({ value: v, state: idx < left ? "found" : "muted" })),
                    },
                ],
            });
        }

        return steps;
    },
};
