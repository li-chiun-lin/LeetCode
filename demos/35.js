export default {
    id: 35,
    title: "35. Search Insert Position",
    subtitle:
        "Binary-searches `[left, right]` with `mid = left + (right - left) / 2`; `left` naturally stops at the sorted insertion index.",
    presets: [
        { name: "Found (5)", input: { nums: [1, 3, 5, 6], target: 5 } },
        { name: "Insert Middle (2)", input: { nums: [1, 3, 5, 6], target: 2 } },
        { name: "Insert End (7)", input: { nums: [1, 3, 5, 6], target: 7 } },
        { name: "Insert Front (0)", input: { nums: [1, 3, 5, 6], target: 0 } },
    ],
    fields: [
        { key: "nums", label: "nums (strictly increasing integers)", type: "array", placeholder: "1, 3, 5, 6" },
        { key: "target", label: "target", type: "number", placeholder: "2" },
    ],
    code: [
        "int searchInsert(vector<int>& nums, int target) {",
        "    int left = 0, right = (int)nums.size() - 1;",
        "    while (left <= right) {",
        "        int mid = left + (right - left) / 2;",
        "        if (nums[mid] == target) return mid;",
        "        else if (nums[mid] < target) left = mid + 1;",
        "        else right = mid - 1;",
        "    }",
        "    return left;",
        "}",
    ],
    trace(input) {
        const nums = input?.nums;
        const target = input?.target;
        if (!Array.isArray(nums) || nums.length > 16 || !nums.every((x) => Number.isInteger(x))) {
            throw new Error("nums must contain 0 to 16 integers.");
        }
        for (let i = 1; i < nums.length; i += 1) {
            if (nums[i] <= nums[i - 1]) {
                throw new Error("nums must be sorted in strictly increasing order.");
            }
        }
        if (!Number.isInteger(target)) {
            throw new Error("target must be an integer.");
        }

        const steps = [];
        let left = 0;
        let right = nums.length - 1;

        while (left <= right) {
            const mid = left + Math.floor((right - left) / 2);
            if (nums[mid] === target) {
                steps.push({
                    title: `\`nums[${mid}] == ${target}\` — Return \`${mid}\``,
                    note: `Found \`target\` directly at index \`${mid}\`.`,
                    activeLine: 4,
                    vars: { left, mid, right, result: mid },
                    views: [
                        { type: "kv", label: "Match Found", items: [{ label: "Index", value: mid, accent: true }] },
                        {
                            type: "array",
                            label: "nums",
                            items: nums.map((v, idx) => ({ value: v, state: idx === mid ? "found" : "muted" })),
                            pointers: [{ index: mid, name: "mid", position: "top" }],
                        },
                    ],
                });
                return steps;
            }

            const moveLeft = nums[mid] < target;
            steps.push({
                title: moveLeft
                    ? `\`mid = ${mid}\`: \`nums[${mid}] (${nums[mid]}) < ${target}\` $\\to$ \`left = ${mid + 1}\``
                    : `\`mid = ${mid}\`: \`nums[${mid}] (${nums[mid]}) > ${target}\` $\\to$ \`right = ${mid - 1}\``,
                note: moveLeft ? "Target lies to the right of `mid`." : "Target lies to the left of `mid`.",
                activeLine: moveLeft ? 5 : 6,
                vars: { left, mid, right },
                views: [
                    {
                        type: "kv",
                        label: "Binary Search",
                        items: [
                            { label: "left", value: left },
                            { label: "mid", value: mid },
                            { label: "right", value: right },
                            { label: "target", value: target },
                        ],
                    },
                    {
                        type: "array",
                        label: "nums",
                        items: nums.map((v, idx) => ({
                            value: v,
                            state: idx === mid ? "active" : idx >= left && idx <= right ? "highlight" : "muted",
                        })),
                        pointers: [
                            { index: left, name: "left", position: "bottom", color: "#0f766e" },
                            { index: mid, name: "mid", position: "top" },
                            ...(right !== left ? [{ index: right, name: "right", position: "bottom", color: "#b45309" }] : []),
                        ],
                    },
                ],
            });

            if (moveLeft) left = mid + 1;
            else right = mid - 1;
        }

        steps.push({
            title: `Loop ended (\`left = ${left} > right = ${right}\`) — Return \`${left}\``,
            note: `\`target = ${target}\` belongs at index \`${left}\`.`,
            activeLine: 8,
            vars: { left, right, insertIndex: left },
            views: [
                { type: "kv", label: "Final Result", items: [{ label: "Insert Index", value: left, accent: true }] },
                {
                    type: "array",
                    label: "nums",
                    items: nums.length
                        ? nums.map((v, idx) => ({ value: v, state: idx === left ? "active" : "default" }))
                        : [{ value: "∅", state: "muted" }],
                    pointers: left < nums.length ? [{ index: left, name: `insert@${left}`, position: "top" }] : [],
                },
            ],
        });

        return steps;
    },
};
