function validateRotatedInput(input) {
    const nums = input?.nums;
    const target = input?.target;
    if (!Array.isArray(nums) || nums.length < 1 || nums.length > 14 || !nums.every((x) => Number.isInteger(x))) {
        throw new Error("nums must contain 1 to 14 integers.");
    }
    if (new Set(nums).size !== nums.length) {
        throw new Error("nums must contain distinct integers.");
    }
    if (!Number.isInteger(target)) {
        throw new Error("target must be an integer.");
    }
    return { nums, target };
}

function makeRangeView(nums, left, right, mid, midState = "active") {
    const items = nums.map((v, idx) => ({
        value: v,
        state: idx < left || idx > right ? "muted" : idx === mid ? midState : "highlight",
    }));
    const pointers = [];
    if (left >= 0 && left < nums.length) pointers.push({ index: left, name: "left", position: "bottom", color: "#0f766e" });
    if (mid >= 0 && mid < nums.length) pointers.push({ index: mid, name: "mid", position: "top" });
    if (right >= 0 && right < nums.length && right !== left) {
        pointers.push({ index: right, name: "right", position: "bottom", color: "#b45309" });
    }
    return { type: "array", label: "nums", items, pointers };
}

const approach1 = {
    name: "Approach 1: Iterative Binary Search",
    subtitle:
        "Identifies which half (`[left..mid]` or `[mid..right]`) is sorted on each step to eliminate half the array in $O(\\log n)$ time and $O(1)$ space.",
    code: [
        "int left = 0, right = (int)nums.size() - 1;",
        "while (left <= right) {",
        "    int mid = left + (right - left) / 2;",
        "    if (nums[mid] == target) return mid;",
        "    if (nums[left] <= nums[mid]) {",
        "        if (nums[left] <= target && target < nums[mid]) right = mid - 1;",
        "        else left = mid + 1;",
        "    } else {",
        "        if (nums[mid] < target && target <= nums[right]) left = mid + 1;",
        "        else right = mid - 1;",
        "    }",
        "}",
        "return -1;",
    ],
    trace(input) {
        const { nums, target } = validateRotatedInput(input);
        const steps = [];
        let left = 0;
        let right = nums.length - 1;

        while (left <= right) {
            const mid = left + Math.floor((right - left) / 2);
            if (nums[mid] === target) {
                steps.push({
                    title: `\`nums[${mid}] == ${target}\` — Return \`${mid}\`!`,
                    note: `Found \`target = ${target}\` directly at \`mid = ${mid}\`.`,
                    activeLine: 3,
                    vars: { left, mid, right, result: mid },
                    views: [
                        {
                            type: "kv",
                            label: "Binary Search",
                            items: [
                                { label: "Range", value: `[${left}..${right}]` },
                                { label: "mid", value: mid },
                                { label: "Return", value: mid, accent: true },
                            ],
                        },
                        makeRangeView(nums, left, right, mid, "found"),
                    ],
                });
                return steps;
            }

            const leftSorted = nums[left] <= nums[mid];
            let nextLeft = left;
            let nextRight = right;
            let activeLine;
            let branchNote;

            if (leftSorted) {
                if (nums[left] <= target && target < nums[mid]) {
                    nextRight = mid - 1;
                    activeLine = 5;
                    branchNote = `Left half \`[${left}..${mid}]\` (${nums[left]}..${nums[mid]}) is sorted and contains \`${target}\` $\\to$ \`right = ${nextRight}\`.`;
                } else {
                    nextLeft = mid + 1;
                    activeLine = 6;
                    branchNote = `Left half \`[${left}..${mid}]\` is sorted and does not contain \`${target}\` $\\to$ \`left = ${nextLeft}\`.`;
                }
            } else if (nums[mid] < target && target <= nums[right]) {
                nextLeft = mid + 1;
                activeLine = 8;
                branchNote = `Right half \`[${mid}..${right}]\` (${nums[mid]}..${nums[right]}) is sorted and contains \`${target}\` $\\to$ \`left = ${nextLeft}\`.`;
            } else {
                nextRight = mid - 1;
                activeLine = 9;
                branchNote = `Right half \`[${mid}..${right}]\` is sorted and does not contain \`${target}\` $\\to$ \`right = ${nextRight}\`.`;
            }

            steps.push({
                title: `\`mid = ${mid}\` (\`nums[${mid}] = ${nums[mid]}\`): ${leftSorted ? "left half sorted" : "right half sorted"}`,
                note: branchNote,
                activeLine,
                vars: { left, mid, right, nextRange: `[${nextLeft}..${nextRight}]` },
                views: [
                    {
                        type: "kv",
                        label: "Binary Search",
                        items: [
                            { label: "Range", value: `[${left}..${right}]` },
                            { label: "mid", value: `${mid} (${nums[mid]})` },
                            { label: "Sorted Half", value: leftSorted ? `[${left}..${mid}]` : `[${mid}..${right}]`, accent: true },
                        ],
                    },
                    makeRangeView(nums, left, right, mid, "active"),
                ],
            });

            left = nextLeft;
            right = nextRight;
        }

        steps.push({
            title: `\`left (${left}) > right (${right})\` — Return \`-1\``,
            note: `\`target = ${target}\` does not exist in \`nums\`.`,
            activeLine: 12,
            vars: { left, right, result: -1 },
            views: [
                { type: "kv", label: "Final Result", items: [{ label: "Return", value: -1, accent: true }] },
                { type: "array", label: "nums", items: nums.map((v) => ({ value: v, state: "muted" })) },
            ],
        });

        return steps;
    },
};

const approach2 = {
    name: "Approach 2: Recursive Divide and Conquer",
    subtitle:
        "Recursively splits `[left, right]` at `mid` (`searchHalf`), returning immediately if `nums[mid] == target` or when the left recursive branch succeeds.",
    code: [
        "int searchHalf(vector<int> &nums, int left, int right, int target) {",
        "    int mid = (right - left) / 2 + left;",
        "    if (nums[mid] == target) return mid;",
        "    if (left == right) return -1;",
        "    int leftResult = searchHalf(nums, left, mid, target);",
        "    if (leftResult != -1) return leftResult;",
        "    return searchHalf(nums, mid + 1, right, target);",
        "}",
    ],
    trace(input) {
        const { nums, target } = validateRotatedInput(input);
        const steps = [];
        const callStack = [];

        function stackQueue() {
            return callStack.map((f, idx) => ({
                value: f,
                tag: idx === callStack.length - 1 ? "top" : undefined,
                state: idx === callStack.length - 1 ? "active" : "default",
            }));
        }

        function searchHalf(left, right) {
            const mid = Math.floor((right - left) / 2) + left;
            callStack.push(`[${left}..${right}]`);

            if (nums[mid] === target) {
                steps.push({
                    title: `Range \`[${left}..${right}]\`: \`nums[${mid}] == ${target}\` — Return \`${mid}\`!`,
                    note: `Found \`target = ${target}\` at \`mid = ${mid}\`.`,
                    activeLine: 2,
                    vars: { left, mid, right, result: mid },
                    views: [
                        {
                            type: "kv",
                            label: "Search State",
                            items: [
                                { label: "Range", value: `[${left}..${right}]` },
                                { label: "mid", value: mid },
                                { label: "Return", value: mid, accent: true },
                            ],
                        },
                        makeRangeView(nums, left, right, mid, "found"),
                        { type: "queue", label: "Call Stack", frontLabel: "Root", backLabel: "Current", items: stackQueue() },
                    ],
                });
                callStack.pop();
                return mid;
            }

            if (left === right) {
                steps.push({
                    title: `Single cell \`[${left}..${right}]\`: \`nums[${mid}] = ${nums[mid]} != ${target}\` — Return \`-1\``,
                    note: "Subrange collapsed to 1 element with no match.",
                    activeLine: 3,
                    vars: { left, right, result: -1 },
                    views: [
                        {
                            type: "kv",
                            label: "Search State",
                            items: [{ label: "Range", value: `[${left}..${right}]` }, { label: "Return", value: -1 }],
                        },
                        makeRangeView(nums, left, right, mid, "removed"),
                        { type: "queue", label: "Call Stack", frontLabel: "Root", backLabel: "Current", items: stackQueue() },
                    ],
                });
                callStack.pop();
                return -1;
            }

            steps.push({
                title: `Range \`[${left}..${right}]\`: \`nums[${mid}] = ${nums[mid]} != ${target}\` $\\to$ try left \`[${left}..${mid}]\``,
                note: "Recurse on left half first (`searchHalf(nums, left, mid, target)`).",
                activeLine: 4,
                vars: { left, mid, right },
                views: [
                    {
                        type: "kv",
                        label: "Search State",
                        items: [
                            { label: "Range", value: `[${left}..${right}]` },
                            { label: "mid", value: mid },
                            { label: "nums[mid]", value: nums[mid] },
                        ],
                    },
                    makeRangeView(nums, left, right, mid, "active"),
                    { type: "queue", label: "Call Stack", frontLabel: "Root", backLabel: "Current", items: stackQueue() },
                ],
            });

            const leftResult = searchHalf(left, mid);
            if (leftResult !== -1) {
                callStack.pop();
                return leftResult;
            }

            steps.push({
                title: `Range \`[${left}..${right}]\`: \`leftResult == -1\` $\\to$ try right \`[${mid + 1}..${right}]\``,
                note: "Left half returned `-1`; recurse on right half (`[mid + 1..right]`).",
                activeLine: 6,
                vars: { left, mid, right, leftResult: -1 },
                views: [
                    {
                        type: "kv",
                        label: "Search State",
                        items: [
                            { label: "Range", value: `[${left}..${right}]` },
                            { label: "leftResult", value: -1 },
                            { label: "Next", value: `[${mid + 1}..${right}]`, accent: true },
                        ],
                    },
                    makeRangeView(nums, left, right, mid, "muted"),
                    { type: "queue", label: "Call Stack", frontLabel: "Root", backLabel: "Current", items: stackQueue() },
                ],
            });

            const rightResult = searchHalf(mid + 1, right);
            callStack.pop();
            return rightResult;
        }

        const ans = searchHalf(0, nums.length - 1);

        steps.push({
            title: `Done — Return \`${ans}\``,
            note: ans !== -1 ? `Target \`${target}\` located at index \`${ans}\`.` : `Target \`${target}\` is not in \`nums\`.`,
            activeLine: ans !== -1 ? 5 : 6,
            vars: { result: ans },
            views: [
                { type: "kv", label: "Final Result", items: [{ label: "Return", value: ans, accent: true }] },
                { type: "array", label: "nums", items: nums.map((v, idx) => ({ value: v, state: idx === ans ? "found" : "muted" })) },
            ],
        });

        return steps;
    },
};

export default {
    id: 33,
    title: "33. Search in Rotated Sorted Array",
    presets: [
        { name: "Example 1 (Found)", input: { nums: [4, 5, 6, 7, 0, 1, 2], target: 0 } },
        { name: "Example 2 (Missing)", input: { nums: [4, 5, 6, 7, 0, 1, 2], target: 3 } },
        { name: "Right Half", input: { nums: [5, 1, 3], target: 3 } },
        { name: "Single Element", input: { nums: [1], target: 0 } },
    ],
    fields: [
        { key: "nums", label: "nums (distinct rotated integers)", type: "array", placeholder: "4, 5, 6, 7, 0, 1, 2" },
        { key: "target", label: "target", type: "number", placeholder: "0" },
    ],
    approaches: [approach1, approach2],
};
