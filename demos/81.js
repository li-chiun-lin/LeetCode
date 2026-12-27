export default {
    id: 81,
    title: "81. Search in Rotated Sorted Array II",
    subtitle:
        "Binary searches rotated `nums` for `target`, shrinking `left` and `right` when duplicates mask the sorted half.",
    presets: [
        { name: "Example 1 (Found)", input: { nums: [2, 5, 6, 0, 0, 1, 2], target: 0 } },
        { name: "Example 2 (Missing)", input: { nums: [2, 5, 6, 0, 0, 1, 2], target: 3 } },
        { name: "All Duplicates", input: { nums: [1, 1, 1, 1, 2, 1, 1], target: 2 } },
    ],
    fields: [
        { key: "nums", label: "nums (rotated sorted ints, 1 to 16)", type: "array", placeholder: "2, 5, 6, 0, 0, 1, 2" },
        { key: "target", label: "target", type: "number", placeholder: "0" },
    ],
    code: [
        "bool search(vector<int>& nums, int target) {",
        "    int left = 0, right = nums.size() - 1, mid = 0;",
        "    while (left <= right) {",
        "        mid = (left + right) / 2;",
        "        if (nums[mid] == target) return true;",
        "        else if (nums[left] == nums[mid] && nums[mid] == nums[right]) {",
        "            ++left; --right;",
        "        } else if (nums[mid] > nums[right]) {",
        "            if (nums[left] <= target && target < nums[mid]) right = mid - 1;",
        "            else left = mid + 1;",
        "        } else if (nums[mid] < nums[left]) {",
        "            if (nums[mid] < target && target <= nums[right]) left = mid + 1;",
        "            else right = mid - 1;",
        "        } else {",
        "            if (target < nums[mid]) right = mid - 1;",
        "            else left = mid + 1;",
        "        }",
        "    }",
        "    return false;",
        "}",
    ],
    trace(input) {
        const nums = input?.nums;
        const target = input?.target;
        if (!Array.isArray(nums) || nums.length < 1 || nums.length > 16 || !nums.every((v) => Number.isInteger(v))) {
            throw new Error("nums must contain 1 to 16 integers.");
        }
        if (!Number.isInteger(target)) {
            throw new Error("target must be an integer.");
        }

        const steps = [];
        let left = 0;
        let right = nums.length - 1;
        let mid = 0;

        const buildPointers = (l, m, r, showMid = false) => {
            const ptrs = [];
            if (l >= 0 && l < nums.length) ptrs.push({ index: l, name: "left", position: "top" });
            if (r >= 0 && r < nums.length) ptrs.push({ index: r, name: "right", position: "bottom" });
            if (showMid && m >= 0 && m < nums.length) ptrs.push({ index: m, name: "mid", position: "top", color: "highlight" });
            return ptrs;
        };

        const buildArrayItems = (l, m, r, foundIdx = -1) =>
            nums.map((v, idx) => {
                if (idx === foundIdx) return { value: v, state: "found" };
                if (idx < l || idx > r) return { value: v, state: "muted" };
                if (idx === m) return { value: v, state: "active" };
                return { value: v, state: "default" };
            });

        steps.push({
            title: "Initialize `left`, `right`, and `mid`",
            note: `Searching for \`target = ${target}\` inside \`nums\` of length \`${nums.length}\`.`,
            activeLine: 1,
            vars: { left, right, mid, target },
            views: [
                {
                    type: "kv",
                    label: "Search State",
                    items: [
                        { label: "left", value: left },
                        { label: "right", value: right },
                        { label: "target", value: target, accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "nums",
                    items: buildArrayItems(left, -1, right),
                    pointers: buildPointers(left, mid, right, false),
                },
            ],
        });

        while (left <= right) {
            mid = Math.trunc((left + right) / 2);
            const prevLeft = left;
            const prevRight = right;

            if (nums[mid] === target) {
                steps.push({
                    title: `Found \`target = ${target}\` at \`mid = ${mid}\``,
                    note: `\`nums[${mid}] == ${target}\`, so return \`true\`.`,
                    activeLine: 4,
                    vars: { left, right, mid, target, result: true },
                    views: [
                        {
                            type: "kv",
                            label: "Match Found",
                            items: [
                                { label: "left", value: left },
                                { label: "mid", value: mid, accent: true },
                                { label: "right", value: right },
                                { label: "Result", value: "true", accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "nums",
                            items: buildArrayItems(left, mid, right, mid),
                            pointers: buildPointers(left, mid, right, true),
                        },
                    ],
                });
                return steps;
            }

            let activeLine = 6;
            let branchLabel = "";
            let note = "";

            if (nums[left] === nums[mid] && nums[mid] === nums[right]) {
                activeLine = 6;
                branchLabel = "Ambiguous duplicates";
                note = `\`nums[${left}] = nums[${mid}] = nums[${right}] = ${nums[mid]}\`; shrink both endpoints to \`left = ${left + 1}\`, \`right = ${right - 1}\`.`;
                left += 1;
                right -= 1;
            } else if (nums[mid] > nums[right]) {
                branchLabel = "Left half sorted";
                if (nums[left] <= target && target < nums[mid]) {
                    activeLine = 8;
                    note = `\`nums[${mid}] > nums[${right}]\` and \`target\` lies in \`[${nums[left]}, ${nums[mid]})\`, so set \`right = ${mid - 1}\`.`;
                    right = mid - 1;
                } else {
                    activeLine = 9;
                    note = `\`nums[${mid}] > nums[${right}]\` and \`target\` is outside the left half, so set \`left = ${mid + 1}\`.`;
                    left = mid + 1;
                }
            } else if (nums[mid] < nums[left]) {
                branchLabel = "Right half sorted";
                if (nums[mid] < target && target <= nums[right]) {
                    activeLine = 11;
                    note = `\`nums[${mid}] < nums[${left}]\` and \`target\` lies in \`(${nums[mid]}, ${nums[right]}]\`, so set \`left = ${mid + 1}\`.`;
                    left = mid + 1;
                } else {
                    activeLine = 12;
                    note = `\`nums[${mid}] < nums[${left}]\` and \`target\` is outside the right half, so set \`right = ${mid - 1}\`.`;
                    right = mid - 1;
                }
            } else {
                branchLabel = "Sorted range";
                if (target < nums[mid]) {
                    activeLine = 14;
                    note = `Range \`[${prevLeft}, ${prevRight}]\` is non-decreasing and \`${target} < ${nums[mid]}\`, so set \`right = ${mid - 1}\`.`;
                    right = mid - 1;
                } else {
                    activeLine = 15;
                    note = `Range \`[${prevLeft}, ${prevRight}]\` is non-decreasing and \`${target} > ${nums[mid]}\`, so set \`left = ${mid + 1}\`.`;
                    left = mid + 1;
                }
            }

            steps.push({
                title: `\`mid = ${mid}\` (\`nums[mid] = ${nums[mid]}\`): ${branchLabel}`,
                note,
                activeLine,
                vars: { left, right, mid, target },
                views: [
                    {
                        type: "kv",
                        label: "Step Decision",
                        items: [
                            { label: "Branch", value: branchLabel, accent: true },
                            { label: "prev [l, r]", value: `[${prevLeft}, ${prevRight}]` },
                            { label: "mid", value: mid },
                            { label: "next [l, r]", value: left <= right ? `[${left}, ${right}]` : "empty" },
                        ],
                    },
                    {
                        type: "array",
                        label: "nums",
                        items: buildArrayItems(prevLeft, mid, prevRight),
                        pointers: buildPointers(prevLeft, mid, prevRight, true),
                    },
                ],
            });
        }

        steps.push({
            title: `\`target = ${target}\` not found — return \`false\``,
            note: `Search interval became empty (\`left = ${left} > right = ${right}\`).`,
            activeLine: 18,
            vars: { left, right, target, result: false },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "left", value: left },
                        { label: "right", value: right },
                        { label: "Result", value: "false", accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "nums",
                    items: nums.map((v) => ({ value: v, state: "muted" })),
                },
            ],
        });

        return steps;
    },
};
