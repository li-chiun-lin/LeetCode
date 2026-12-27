function buildColorItems(nums, left, current, right, done = false) {
    return nums.map((val, idx) => {
        let state = "default";
        if (done) {
            state = "found";
        } else if (idx < left) {
            state = "found";
        } else if (idx > right) {
            state = "highlight";
        } else if (idx === current) {
            state = "active";
        } else if (idx < current) {
            state = "muted";
        }
        return { value: val, state };
    });
}

function buildPointers(nums, left, current, right) {
    const ptrs = [];
    if (left >= 0 && left < nums.length) {
        ptrs.push({ index: left, name: "left", position: "bottom", color: "#15803d" });
    }
    if (current >= 0 && current < nums.length) {
        ptrs.push({ index: current, name: "current", position: "top", color: "#2563eb" });
    }
    if (right >= 0 && right < nums.length) {
        ptrs.push({ index: right, name: "right", position: "bottom", color: "#b45309" });
    }
    return ptrs;
}

export default {
    id: 75,
    title: "75. Sort Colors — Three-Way Partitioning",
    subtitle:
        "Partitions `nums` into `0`s, `1`s, and `2`s in one $O(n)$ pass using `left`, `current`, and `right` pointers.",
    presets: [
        { name: "Example 1", input: { nums: [2, 0, 2, 1, 1, 0] } },
        { name: "Example 2", input: { nums: [2, 0, 1] } },
        { name: "All Twos First", input: { nums: [2, 2, 2, 1, 0, 0] } },
        { name: "Already Sorted", input: { nums: [0, 0, 1, 1, 2, 2] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (0, 1, or 2 separated by commas)",
            type: "array",
            placeholder: "2, 0, 2, 1, 1, 0",
        },
    ],
    code: [
        "int left = 0;",
        "int right = nums.size() - 1;",
        "int current = 0;",
        "",
        "while (current <= right) {",
        "    if (nums[current] == 0) {",
        "        swap(nums[current++], nums[left++]);",
        "    } else if (nums[current] == 2) {",
        "        swap(nums[current], nums[right--]);",
        "    } else {",
        "        ++current;",
        "    }",
        "}",
    ],
    trace(input) {
        const raw = input?.nums;
        if (!Array.isArray(raw) || raw.length === 0) {
            throw new Error("nums must contain at least 1 element.");
        }
        if (raw.length > 24) {
            throw new Error("Please enter at most 24 elements in nums for clear visualization.");
        }
        if (!raw.every((x) => x === 0 || x === 1 || x === 2)) {
            throw new Error("Every element in nums must be 0, 1, or 2.");
        }

        const nums = [...raw];
        let left = 0;
        let right = nums.length - 1;
        let current = 0;
        const steps = [];

        steps.push({
            title: "Initialize `left = 0`, `current = 0`, `right = " + right + "`",
            note: "Regions: `[0..left-1]` are `0`s (green), `[left..current-1]` are `1`s (muted), `[right+1..n-1]` are `2`s (amber).",
            activeLine: 2,
            vars: { left, current, right },
            views: [
                {
                    type: "kv",
                    label: "Pointers",
                    items: [
                        { label: "left", value: left },
                        { label: "current", value: current },
                        { label: "right", value: right },
                        { label: "Action", value: "Init" },
                    ],
                },
                {
                    type: "array",
                    label: "nums",
                    items: buildColorItems(nums, left, current, right),
                    pointers: buildPointers(nums, left, current, right),
                },
            ],
        });

        while (current <= right) {
            const val = nums[current];
            if (val === 0) {
                const prevLeft = left;
                const prevCurr = current;
                [nums[current], nums[left]] = [nums[left], nums[current]];
                current += 1;
                left += 1;
                steps.push({
                    title: "`nums[" + prevCurr + "] == 0` — Swap with `left = " + prevLeft + "`",
                    note: "Placed `0` into the front region and incremented both `left` and `current`.",
                    activeLine: 6,
                    vars: { left, current, right, swapped: `${prevCurr} <-> ${prevLeft}` },
                    views: [
                        {
                            type: "kv",
                            label: "Pointers",
                            items: [
                                { label: "left", value: left },
                                { label: "current", value: current },
                                { label: "right", value: right },
                                { label: "Action", value: `swap(${prevCurr}, ${prevLeft})`, accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "nums",
                            items: buildColorItems(nums, left, current, right),
                            pointers: buildPointers(nums, left, current, right),
                        },
                    ],
                });
            } else if (val === 2) {
                const prevRight = right;
                [nums[current], nums[right]] = [nums[right], nums[current]];
                right -= 1;
                steps.push({
                    title: "`nums[" + current + "] == 2` — Swap with `right = " + prevRight + "`",
                    note: "Placed `2` into the back region and decremented `right`. Keep `current = " + current + "` so the swapped-in value is inspected next.",
                    activeLine: 8,
                    vars: { left, current, right, swapped: `${current} <-> ${prevRight}` },
                    views: [
                        {
                            type: "kv",
                            label: "Pointers",
                            items: [
                                { label: "left", value: left },
                                { label: "current", value: current },
                                { label: "right", value: right },
                                { label: "Action", value: `swap(${current}, ${prevRight})`, accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "nums",
                            items: buildColorItems(nums, left, current, right),
                            pointers: buildPointers(nums, left, current, right),
                        },
                    ],
                });
            } else {
                const prevCurr = current;
                current += 1;
                steps.push({
                    title: "`nums[" + prevCurr + "] == 1` — Keep in Middle",
                    note: "`1` belongs in `[left..current-1]`, so simply advance `current` to `" + current + "`.",
                    activeLine: 10,
                    vars: { left, current, right },
                    views: [
                        {
                            type: "kv",
                            label: "Pointers",
                            items: [
                                { label: "left", value: left },
                                { label: "current", value: current },
                                { label: "right", value: right },
                                { label: "Action", value: "++current" },
                            ],
                        },
                        {
                            type: "array",
                            label: "nums",
                            items: buildColorItems(nums, left, current, right),
                            pointers: buildPointers(nums, left, current, right),
                        },
                    ],
                });
            }
        }

        steps.push({
            title: "Sorted in Place — Loop Ended (`current > right`)",
            note: "`nums` is now `[" + nums.join(", ") + "]` with all colors grouped in order `0`, `1`, `2`.",
            activeLine: 4,
            vars: { left, current, right, result: `[${nums.join(", ")}]` },
            views: [
                {
                    type: "kv",
                    label: "Result",
                    items: [
                        { label: "Phase", value: "Solved" },
                        { label: "nums", value: `[${nums.join(", ")}]`, accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "nums",
                    items: buildColorItems(nums, left, current, right, true),
                },
            ],
        });

        return steps;
    },
};
