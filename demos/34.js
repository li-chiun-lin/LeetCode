function validateRangeInput(input) {
    const nums = input?.nums;
    const target = input?.target;
    if (!Array.isArray(nums) || nums.length > 14 || !nums.every((x) => Number.isInteger(x))) {
        throw new Error("nums must contain 0 to 14 integers.");
    }
    for (let i = 1; i < nums.length; i += 1) {
        if (nums[i] < nums[i - 1]) {
            throw new Error("nums must be sorted in non-decreasing order.");
        }
    }
    if (!Number.isInteger(target)) {
        throw new Error("target must be an integer.");
    }
    return { nums, target };
}

const approach1 = {
    name: "Approach 1: Binary Search + Linear Expansion",
    subtitle:
        "Binary-searches for any index with `nums[mid] == target`, then expands `firstPos` left and `lastPos` right.",
    code: [
        "int left = 0, right = nums.size() - 1, mid = 0;",
        "int firstPos = -1, lastPos = -1;",
        "while (left <= right) {",
        "    if (left == right) {",
        "        if (target == nums[left]) firstPos = lastPos = left;",
        "        break;",
        "    }",
        "    mid = (right - left) / 2 + left;",
        "    if (target < nums[mid]) right = mid - 1;",
        "    else if (target > nums[mid]) left = mid + 1;",
        "    else {",
        "        firstPos = mid; lastPos = mid;",
        "        while (firstPos >= left && nums[firstPos] == target) --firstPos;",
        "        ++firstPos;",
        "        while (lastPos <= right && nums[lastPos] == target) ++lastPos;",
        "        --lastPos;",
        "        break;",
        "    }",
        "}",
        "return {firstPos, lastPos};",
    ],
    trace(input) {
        const { nums, target } = validateRangeInput(input);
        const steps = [];
        let left = 0;
        let right = nums.length - 1;
        let firstPos = -1;
        let lastPos = -1;

        function viewArr(mid = -1, state = "active") {
            if (nums.length === 0) return [{ value: "∅", state: "muted" }];
            return nums.map((v, idx) => ({
                value: v,
                state: idx === mid ? state : idx >= left && idx <= right ? "default" : "muted",
            }));
        }

        while (left <= right) {
            if (left === right) {
                if (nums[left] === target) {
                    firstPos = lastPos = left;
                }
                steps.push({
                    title: `\`left == right == ${left}\`: ${firstPos !== -1 ? `matched \`${target}\`!` : `\`${nums[left]} != ${target}\``}`,
                    note: firstPos !== -1 ? `Set \`firstPos = lastPos = ${left}\` and break.` : "Single remaining element does not match; return `[-1, -1]`.",
                    activeLine: 4,
                    vars: { left, right, firstPos, lastPos },
                    views: [
                        {
                            type: "kv",
                            label: "Binary Search",
                            items: [
                                { label: "left / right", value: left },
                                { label: "Result", value: `[${firstPos}, ${lastPos}]`, accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "nums",
                            items: viewArr(left, firstPos !== -1 ? "found" : "removed"),
                            pointers: [{ index: left, name: "left=right", position: "top" }],
                        },
                    ],
                });
                break;
            }

            const mid = Math.floor((right - left) / 2) + left;
            if (target < nums[mid]) {
                steps.push({
                    title: `\`mid = ${mid}\`: \`target (${target}) < nums[${mid}] (${nums[mid]})\` $\\to$ \`right = ${mid - 1}\``,
                    note: "Discard right half including `mid`.",
                    activeLine: 8,
                    vars: { left, mid, right, nextRight: mid - 1 },
                    views: [
                        {
                            type: "kv",
                            label: "Binary Search",
                            items: [
                                { label: "Range", value: `[${left}..${right}]` },
                                { label: "mid", value: `${mid} (${nums[mid]})` },
                            ],
                        },
                        {
                            type: "array",
                            label: "nums",
                            items: viewArr(mid, "highlight"),
                            pointers: [
                                { index: left, name: "left", position: "bottom", color: "#0f766e" },
                                { index: mid, name: "mid", position: "top" },
                                { index: right, name: "right", position: "bottom", color: "#b45309" },
                            ],
                        },
                    ],
                });
                right = mid - 1;
            } else if (target > nums[mid]) {
                steps.push({
                    title: `\`mid = ${mid}\`: \`target (${target}) > nums[${mid}] (${nums[mid]})\` $\\to$ \`left = ${mid + 1}\``,
                    note: "Discard left half including `mid`.",
                    activeLine: 9,
                    vars: { left, mid, right, nextLeft: mid + 1 },
                    views: [
                        {
                            type: "kv",
                            label: "Binary Search",
                            items: [
                                { label: "Range", value: `[${left}..${right}]` },
                                { label: "mid", value: `${mid} (${nums[mid]})` },
                            ],
                        },
                        {
                            type: "array",
                            label: "nums",
                            items: viewArr(mid, "highlight"),
                            pointers: [
                                { index: left, name: "left", position: "bottom", color: "#0f766e" },
                                { index: mid, name: "mid", position: "top" },
                                { index: right, name: "right", position: "bottom", color: "#b45309" },
                            ],
                        },
                    ],
                });
                left = mid + 1;
            } else {
                firstPos = mid;
                lastPos = mid;
                while (firstPos >= left && nums[firstPos] === target) firstPos -= 1;
                firstPos += 1;
                while (lastPos <= right && nums[lastPos] === target) lastPos += 1;
                lastPos -= 1;

                steps.push({
                    title: `Hit \`nums[${mid}] == ${target}\` $\\to$ expand to \`[${firstPos}, ${lastPos}]\``,
                    note: `Scanned outward from \`mid = ${mid}\` within \`[${left}..${right}]\`.`,
                    activeLine: 15,
                    vars: { mid, firstPos, lastPos },
                    views: [
                        {
                            type: "kv",
                            label: "Linear Expansion",
                            items: [
                                { label: "Hit mid", value: mid },
                                { label: "firstPos", value: firstPos, accent: true },
                                { label: "lastPos", value: lastPos, accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "nums (green = target span)",
                            items: nums.map((v, idx) => ({
                                value: v,
                                state: idx >= firstPos && idx <= lastPos ? "found" : "muted",
                            })),
                            pointers: [
                                { index: firstPos, name: "firstPos", position: "top" },
                                { index: lastPos, name: "lastPos", position: "bottom", color: "#0f766e" },
                            ],
                        },
                    ],
                });
                break;
            }
        }

        steps.push({
            title: `Return \`[${firstPos}, ${lastPos}]\``,
            note: firstPos === -1 ? `\`${target}\` does not appear in \`nums\`.` : `Range of \`${target}\` is \`[${firstPos}, ${lastPos}]\`.`,
            activeLine: 19,
            vars: { firstPos, lastPos },
            views: [
                { type: "kv", label: "Final Result", items: [{ label: "Return", value: `[${firstPos}, ${lastPos}]`, accent: true }] },
                {
                    type: "array",
                    label: "nums",
                    items: nums.length === 0
                        ? [{ value: "∅", state: "muted" }]
                        : nums.map((v, idx) => ({ value: v, state: idx >= firstPos && idx <= lastPos && firstPos !== -1 ? "found" : "default" })),
                },
            ],
        });

        return steps;
    },
};

const approach2 = {
    name: "Approach 2: lower_bound and upper_bound",
    subtitle:
        "Runs two binary searches: `lowerIt` (first $\\ge$ `target`) for `firstPos` and `upperIt` (first $>$ `target`) to locate `lastPos` in $O(\\log n)$.",
    code: [
        "auto lowerIt = lower_bound(begin(nums), end(nums), target);",
        "auto upperIt = upper_bound(begin(nums), end(nums), target);",
        "int firstPos = -1, lastPos = -1;",
        "if (lowerIt != end(nums) && *lowerIt == target)",
        "    firstPos = lowerIt - begin(nums);",
        "if (upperIt != end(nums)) {",
        "    int upperIdx = upperIt - begin(nums);",
        "    if (upperIdx > 0 && nums[upperIdx - 1] == target)",
        "        lastPos = upperIdx - 1;",
        "} else if (nums.size() && nums.back() == target) {",
        "    lastPos = nums.size() - 1;",
        "}",
        "return {firstPos, lastPos};",
    ],
    trace(input) {
        const { nums, target } = validateRangeInput(input);
        const steps = [];

        let lo = 0;
        let hi = nums.length;
        while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (nums[mid] < target) lo = mid + 1;
            else hi = mid;
        }
        const lbIdx = lo;

        lo = 0;
        hi = nums.length;
        while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (nums[mid] <= target) lo = mid + 1;
            else hi = mid;
        }
        const ubIdx = lo;

        const firstPos = lbIdx < nums.length && nums[lbIdx] === target ? lbIdx : -1;
        let lastPos = -1;
        if (ubIdx < nums.length) {
            if (ubIdx > 0 && nums[ubIdx - 1] === target) lastPos = ubIdx - 1;
        } else if (nums.length > 0 && nums[nums.length - 1] === target) {
            lastPos = nums.length - 1;
        }

        steps.push({
            title: `\`lower_bound\` = index \`${lbIdx}\`${lbIdx === nums.length ? " (end)" : ` (\`${nums[lbIdx]}\`)`}`,
            note: firstPos !== -1
                ? `\`*lowerIt == ${target}\` $\\to$ set \`firstPos = ${firstPos}\`.`
                : "`lowerIt` is at `end` or points to a value `!= target`, so `firstPos = -1`.",
            activeLine: firstPos !== -1 ? 4 : 3,
            vars: { lbIdx, firstPos, target },
            views: [
                {
                    type: "kv",
                    label: "lower_bound Pass",
                    items: [
                        { label: "lowerIt index", value: lbIdx === nums.length ? "end()" : lbIdx },
                        { label: "firstPos", value: firstPos, accent: firstPos !== -1 },
                    ],
                },
                {
                    type: "array",
                    label: "nums",
                    items: nums.length === 0
                        ? [{ value: "∅", state: "muted" }]
                        : nums.map((v, idx) => ({ value: v, state: idx === firstPos ? "found" : idx === lbIdx ? "removed" : "default" })),
                    pointers: lbIdx < nums.length ? [{ index: lbIdx, name: "lowerIt", position: "top" }] : [],
                },
            ],
        });

        steps.push({
            title: `\`upper_bound\` = index \`${ubIdx}\`${ubIdx === nums.length ? " (end)" : ` (\`${nums[ubIdx]}\`)`}`,
            note: lastPos !== -1
                ? `Preceding index \`${lastPos}\` equals \`${target}\` $\\to$ set \`lastPos = ${lastPos}\`.`
                : "Element before `upperIt` does not equal `target`, so `lastPos = -1`.",
            activeLine: ubIdx < nums.length ? 8 : 10,
            vars: { ubIdx, lastPos },
            views: [
                {
                    type: "kv",
                    label: "upper_bound Pass",
                    items: [
                        { label: "upperIt index", value: ubIdx === nums.length ? "end()" : ubIdx },
                        { label: "lastPos", value: lastPos, accent: lastPos !== -1 },
                    ],
                },
                {
                    type: "array",
                    label: "nums",
                    items: nums.length === 0
                        ? [{ value: "∅", state: "muted" }]
                        : nums.map((v, idx) => ({
                            value: v,
                            state: idx >= firstPos && idx <= lastPos && firstPos !== -1 ? "found" : idx === ubIdx ? "highlight" : "default",
                        })),
                    pointers: [
                        ...(firstPos !== -1 ? [{ index: firstPos, name: "firstPos", position: "bottom", color: "#0f766e" }] : []),
                        ...(lastPos !== -1 ? [{ index: lastPos, name: "lastPos", position: "top" }] : []),
                    ],
                },
            ],
        });

        steps.push({
            title: `Return \`[${firstPos}, ${lastPos}]\``,
            note: "Both boundaries found in strictly $O(\\log n)$ time.",
            activeLine: 12,
            vars: { firstPos, lastPos },
            views: [
                { type: "kv", label: "Final Result", items: [{ label: "Return", value: `[${firstPos}, ${lastPos}]`, accent: true }] },
                {
                    type: "array",
                    label: "nums",
                    items: nums.length === 0
                        ? [{ value: "∅", state: "muted" }]
                        : nums.map((v, idx) => ({ value: v, state: idx >= firstPos && idx <= lastPos && firstPos !== -1 ? "found" : "default" })),
                },
            ],
        });

        return steps;
    },
};

export default {
    id: 34,
    title: "34. Find First and Last Position of Element in Sorted Array",
    presets: [
        { name: "Example 1", input: { nums: [5, 7, 7, 8, 8, 10], target: 8 } },
        { name: "Missing Target", input: { nums: [5, 7, 7, 8, 8, 10], target: 6 } },
        { name: "All Duplicates", input: { nums: [2, 2, 2, 2], target: 2 } },
        { name: "Empty Array", input: { nums: [], target: 0 } },
    ],
    fields: [
        { key: "nums", label: "nums (sorted integers)", type: "array", placeholder: "5, 7, 7, 8, 8, 10" },
        { key: "target", label: "target", type: "number", placeholder: "8" },
    ],
    approaches: [approach1, approach2],
};
