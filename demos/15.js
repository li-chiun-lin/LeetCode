function buildTripletArray(nums, i, left, right, foundSet = new Set()) {
    return nums.map((v, idx) => {
        if (foundSet.has(idx)) return { value: v, state: "found" };
        if (idx === i) return { value: v, state: "highlight" };
        if (idx === left || idx === right) return { value: v, state: "active" };
        if (idx < i) return { value: v, state: "muted" };
        return { value: v, state: "default" };
    });
}

function tripletQueue(found) {
    return found.map((t, idx) => ({
        value: `[${t.join(", ")}]`,
        state: idx === found.length - 1 ? "found" : "default",
    }));
}

export default {
    id: 15,
    title: "15. 3Sum — Sort + Deduplicated Two-Pointer Trace",
    subtitle:
        "Sorts `nums`, fixes anchor `nums[i] <= 0`, and searches `(i, n)` with `left` / `right` pointers while skipping duplicates.",
    presets: [
        { name: "Example 1", input: { nums: [-1, 0, 1, 2, -1, -4] } },
        { name: "All Zero", input: { nums: [0, 0, 0, 0] } },
        { name: "No Triplet", input: { nums: [0, 1, 1] } },
    ],
    fields: [{ key: "nums", label: "nums (comma-separated integers)", type: "array", placeholder: "-1, 0, 1, 2, -1, -4" }],
    code: [
        "sort(nums.begin(), nums.end());",
        "for (int i = 0; i < nums.size() && nums[i] <= 0; ++i) {",
        "    if (i > 0 && nums[i] == nums[i - 1]) continue;",
        "    int left = i + 1, right = nums.size() - 1;",
        "    while (left < right) {",
        "        if (left > i + 1 && nums[left] == nums[left - 1]) ++left;",
        "        else if (right < nums.size() - 1 && nums[right] == nums[right + 1]) --right;",
        "        else {",
        "            int sum = nums[left] + nums[right];",
        "            if (sum < -nums[i]) ++left;",
        "            else if (sum > -nums[i]) --right;",
        "            else { result.push_back({nums[i], nums[left], nums[right]}); ++left; }",
        "        }",
        "    }",
        "}",
        "return result;",
    ],
    trace(input) {
        const raw = input?.nums;
        if (!Array.isArray(raw) || raw.length < 3 || raw.length > 16) {
            throw new Error("nums must contain 3 to 16 integers.");
        }
        if (!raw.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }

        const nums = [...raw].sort((a, b) => a - b);
        const steps = [];
        const result = [];

        steps.push({
            title: "Sort `nums` $\\to$ `[" + nums.join(", ") + "]`",
            note: "Sorting enables two-pointer search and adjacent duplicate skipping.",
            activeLine: 0,
            vars: { n: nums.length },
            views: [
                {
                    type: "kv",
                    label: "State",
                    items: [
                        { label: "Phase", value: "Sorted" },
                        { label: "Triplets Found", value: 0 },
                    ],
                },
                { type: "array", label: "nums (sorted)", items: nums },
                { type: "queue", label: "result Triplets", frontLabel: "First", backLabel: "Latest", items: [] },
            ],
        });

        for (let i = 0; i < nums.length && nums[i] <= 0; i += 1) {
            if (i > 0 && nums[i] === nums[i - 1]) {
                steps.push({
                    title: "Anchor `i = " + i + "`: skip duplicate `nums[" + i + "] = " + nums[i] + "`",
                    note: "`nums[" + i + "] == nums[" + (i - 1) + "]`, so skip to avoid duplicate triplets.",
                    activeLine: 2,
                    vars: { i, "nums[i]": nums[i] },
                    views: [
                        {
                            type: "kv",
                            label: "Anchor Skip",
                            items: [
                                { label: "i", value: i },
                                { label: "nums[i]", value: nums[i] },
                                { label: "Found", value: result.length },
                            ],
                        },
                        {
                            type: "array",
                            label: "nums (sorted)",
                            items: buildTripletArray(nums, i, -1, -1),
                            pointers: [{ index: i, name: "i (skip)", position: "top", color: "#b45309" }],
                        },
                        { type: "queue", label: "result Triplets", frontLabel: "First", backLabel: "Latest", items: tripletQueue(result) },
                    ],
                });
                continue;
            }

            let left = i + 1;
            let right = nums.length - 1;
            const target = -nums[i];

            steps.push({
                title: "Anchor `i = " + i + "` (`nums[i] = " + nums[i] + "`), target `-nums[i] = " + target + "`",
                note: "Initialize two pointers `left = " + left + "`, `right = " + right + "`.",
                activeLine: 3,
                vars: { i, left, right, target },
                views: [
                    {
                        type: "kv",
                        label: "Two-Pointer Search",
                        items: [
                            { label: "i (nums[i])", value: `${i} (${nums[i]})` },
                            { label: "Need sum", value: target, accent: true },
                            { label: "Found", value: result.length },
                        ],
                    },
                    {
                        type: "array",
                        label: "nums (sorted)",
                        items: buildTripletArray(nums, i, left, right),
                        pointers: [
                            { index: i, name: "i", position: "top", color: "#b45309" },
                            ...(left < nums.length ? [{ index: left, name: "left", position: "top" }] : []),
                            ...(right > i ? [{ index: right, name: "right", position: "bottom", color: "#0f766e" }] : []),
                        ],
                    },
                    { type: "queue", label: "result Triplets", frontLabel: "First", backLabel: "Latest", items: tripletQueue(result) },
                ],
            });

            while (left < right) {
                if (left > i + 1 && nums[left] === nums[left - 1]) {
                    left += 1;
                    steps.push({
                        title: "Skip duplicate `left` $\\to$ `" + left + "`",
                        note: "`nums[left] == nums[left - 1]`, advance `++left` to avoid repeating the same pair.",
                        activeLine: 5,
                        vars: { i, left, right },
                        views: [
                            {
                                type: "kv",
                                label: "Two-Pointer Search",
                                items: [
                                    { label: "Need sum", value: target },
                                    { label: "Action", value: "Skip dup left" },
                                    { label: "Found", value: result.length },
                                ],
                            },
                            {
                                type: "array",
                                label: "nums (sorted)",
                                items: buildTripletArray(nums, i, left, right),
                                pointers: [
                                    { index: i, name: "i", position: "top", color: "#b45309" },
                                    { index: left, name: "left", position: "top" },
                                    { index: right, name: "right", position: "bottom", color: "#0f766e" },
                                ],
                            },
                            { type: "queue", label: "result Triplets", frontLabel: "First", backLabel: "Latest", items: tripletQueue(result) },
                        ],
                    });
                } else if (right < nums.length - 1 && nums[right] === nums[right + 1]) {
                    right -= 1;
                    steps.push({
                        title: "Skip duplicate `right` $\\to$ `" + right + "`",
                        note: "`nums[right] == nums[right + 1]`, move `--right` to avoid repeating the same pair.",
                        activeLine: 6,
                        vars: { i, left, right },
                        views: [
                            {
                                type: "kv",
                                label: "Two-Pointer Search",
                                items: [
                                    { label: "Need sum", value: target },
                                    { label: "Action", value: "Skip dup right" },
                                    { label: "Found", value: result.length },
                                ],
                            },
                            {
                                type: "array",
                                label: "nums (sorted)",
                                items: buildTripletArray(nums, i, left, right),
                                pointers: [
                                    { index: i, name: "i", position: "top", color: "#b45309" },
                                    { index: left, name: "left", position: "top" },
                                    { index: right, name: "right", position: "bottom", color: "#0f766e" },
                                ],
                            },
                            { type: "queue", label: "result Triplets", frontLabel: "First", backLabel: "Latest", items: tripletQueue(result) },
                        ],
                    });
                } else {
                    const sum = nums[left] + nums[right];
                    if (sum < target) {
                        steps.push({
                            title: "`sum = " + sum + " < " + target + "` — Advance `++left`",
                            note: "`nums[" + left + "] + nums[" + right + "] = " + sum + " < -nums[" + i + "]`, so move `left` rightwards.",
                            activeLine: 9,
                            vars: { i, left, right, sum, target },
                            views: [
                                {
                                    type: "kv",
                                    label: "Two-Pointer Search",
                                    items: [
                                        { label: "Need sum", value: target },
                                        { label: "sum", value: sum },
                                        { label: "Action", value: "++left" },
                                    ],
                                },
                                {
                                    type: "array",
                                    label: "nums (sorted)",
                                    items: buildTripletArray(nums, i, left, right),
                                    pointers: [
                                        { index: i, name: "i", position: "top", color: "#b45309" },
                                        { index: left, name: "left", position: "top" },
                                        { index: right, name: "right", position: "bottom", color: "#0f766e" },
                                    ],
                                },
                                { type: "queue", label: "result Triplets", frontLabel: "First", backLabel: "Latest", items: tripletQueue(result) },
                            ],
                        });
                        left += 1;
                    } else if (sum > target) {
                        steps.push({
                            title: "`sum = " + sum + " > " + target + "` — Move `--right`",
                            note: "`nums[" + left + "] + nums[" + right + "] = " + sum + " > -nums[" + i + "]`, so move `right` leftwards.",
                            activeLine: 10,
                            vars: { i, left, right, sum, target },
                            views: [
                                {
                                    type: "kv",
                                    label: "Two-Pointer Search",
                                    items: [
                                        { label: "Need sum", value: target },
                                        { label: "sum", value: sum },
                                        { label: "Action", value: "--right" },
                                    ],
                                },
                                {
                                    type: "array",
                                    label: "nums (sorted)",
                                    items: buildTripletArray(nums, i, left, right),
                                    pointers: [
                                        { index: i, name: "i", position: "top", color: "#b45309" },
                                        { index: left, name: "left", position: "top" },
                                        { index: right, name: "right", position: "bottom", color: "#0f766e" },
                                    ],
                                },
                                { type: "queue", label: "result Triplets", frontLabel: "First", backLabel: "Latest", items: tripletQueue(result) },
                            ],
                        });
                        right -= 1;
                    } else {
                        const triplet = [nums[i], nums[left], nums[right]];
                        result.push(triplet);
                        steps.push({
                            title: "Triplet Found — `[" + triplet.join(", ") + "]`",
                            note: "`nums[" + i + "] + nums[" + left + "] + nums[" + right + "] = 0`. Record triplet and advance `++left`.",
                            activeLine: 11,
                            vars: { i, left, right, count: result.length },
                            views: [
                                {
                                    type: "kv",
                                    label: "Triplet Found",
                                    items: [
                                        { label: "Triplet", value: `[${triplet.join(", ")}]`, accent: true },
                                        { label: "Found Count", value: result.length },
                                    ],
                                },
                                {
                                    type: "array",
                                    label: "nums (sorted)",
                                    items: buildTripletArray(nums, i, left, right, new Set([i, left, right])),
                                    pointers: [
                                        { index: i, name: "i", position: "top", color: "#15803d" },
                                        { index: left, name: "left", position: "top", color: "#15803d" },
                                        { index: right, name: "right", position: "bottom", color: "#0f766e" },
                                    ],
                                },
                                { type: "queue", label: "result Triplets", frontLabel: "First", backLabel: "Latest", items: tripletQueue(result) },
                            ],
                        });
                        left += 1;
                    }
                }
            }
        }

        steps.push({
            title: "Return `result` (`" + result.length + "` unique triplets)",
            note: "Search complete.",
            activeLine: 15,
            vars: { count: result.length },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [{ label: "Unique Triplets", value: result.length, accent: true }],
                },
                { type: "queue", label: "result Triplets", frontLabel: "First", backLabel: "Latest", items: tripletQueue(result), emptyText: "None" },
            ],
        });

        return steps;
    },
};
