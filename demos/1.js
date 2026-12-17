function mapEntries(indexMap, highlightKey = null, highlightState = "active") {
    return [...indexMap.entries()].map(([k, v]) => ({
        key: String(k),
        value: `idx ${v}`,
        state: k === highlightKey ? highlightState : "default",
    }));
}

function buildArrayItems(nums, statesByIndex = {}) {
    return nums.map((val, idx) => ({
        value: val,
        state: statesByIndex[idx] || "default",
    }));
}

export default {
    id: 1,
    title: "1. Two Sum — Single-Pass Hash Map Trace",
    subtitle:
        "Checks `indexMap` for `complement = target - nums[i]` before inserting `nums[i]` $\\to i$, solving in one $O(n)$ pass.",
    presets: [
        { name: "Example 1", input: { nums: [2, 7, 11, 15], target: 9 } },
        { name: "Target in Middle", input: { nums: [3, 2, 4], target: 6 } },
        { name: "Duplicate Values", input: { nums: [3, 3], target: 6 } },
        { name: "No Solution", input: { nums: [1, 2, 3], target: 10 } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (comma-separated integers)",
            type: "array",
            placeholder: "2, 7, 11, 15",
        },
        {
            key: "target",
            label: "target",
            type: "number",
            placeholder: "9",
        },
    ],
    code: [
        "unordered_map<int, int> indexMap;",
        "",
        "for (int i = 0; i < nums.size(); ++i) {",
        "    int complement = target - nums[i];",
        "    if (indexMap.count(complement))",
        "        return {indexMap[complement], i};",
        "    indexMap[nums[i]] = i;",
        "}",
        "",
        "return {};",
    ],
    trace(input) {
        const nums = input?.nums;
        const target = input?.target;

        if (!Array.isArray(nums) || nums.length < 2) {
            throw new Error("nums must contain at least 2 integers.");
        }
        if (nums.length > 30) {
            throw new Error("Please enter at most 30 elements in nums for clear visualization.");
        }
        if (!nums.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }
        if (!Number.isInteger(target)) {
            throw new Error("target must be an integer.");
        }

        const steps = [];
        const indexMap = new Map();

        steps.push({
            title: "Initialize empty `unordered_map<int, int> indexMap`",
            note: "Single-pass strategy: for each index `i`, check if `complement = target - nums[i]` was seen earlier, then insert `indexMap[nums[i]] = i`.",
            activeLine: 0,
            vars: { n: nums.length, target },
            views: [
                {
                    type: "kv",
                    label: "Execution State",
                    items: [
                        { label: "Phase", value: "Init" },
                        { label: "target", value: target },
                        { label: "indexMap.size()", value: 0 },
                    ],
                },
                { type: "array", label: "nums", items: buildArrayItems(nums) },
                { type: "map", label: "indexMap", entries: [], emptyText: "Empty map" },
            ],
        });

        for (let i = 0; i < nums.length; i += 1) {
            const val = nums[i];
            const complement = target - val;

            if (indexMap.has(complement)) {
                const partner = indexMap.get(complement);
                steps.push({
                    title: "Match Found — Return `{" + partner + ", " + i + "}`",
                    note: "`complement = " + target + " - " + val + " = " + complement + "` is already in `indexMap` at index `" + partner + "`, so `nums[" + partner + "] + nums[" + i + "]` $= " + nums[partner] + " + " + val + " = " + target + "$.",
                    activeLine: 5,
                    vars: { i, "nums[i]": val, complement, "indexMap[complement]": partner },
                    views: [
                        {
                            type: "kv",
                            label: "Execution State",
                            items: [
                                { label: "Phase", value: "Solved" },
                                { label: "complement", value: complement },
                                { label: "indexMap[complement]", value: `idx ${partner}` },
                                { label: "Result", value: `{${partner}, ${i}}`, accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "nums",
                            items: buildArrayItems(nums, { [partner]: "found", [i]: "found" }),
                            pointers: [
                                { index: partner, name: "partner", position: "bottom", color: "#0f766e" },
                                { index: i, name: "i", position: "top", color: "#15803d" },
                            ],
                        },
                        {
                            type: "map",
                            label: "indexMap",
                            entries: mapEntries(indexMap, complement, "found"),
                        },
                    ],
                });
                return steps;
            }

            const prev = indexMap.get(val);
            indexMap.set(val, i);
            const note =
                prev === undefined
                    ? "`complement = " + target + " - " + val + " = " + complement + "` is not in `indexMap`, so store `indexMap[" + val + "] = " + i + "`."
                    : "`complement = " + complement + "` is not in `indexMap`; update `indexMap[" + val + "] = " + i + "` (was `" + prev + "`).";

            steps.push({
                title: "`i = " + i + "`: Miss `" + complement + "` — Insert `indexMap[" + val + "] = " + i + "`",
                note,
                activeLine: 6,
                vars: { i, "nums[i]": val, complement, "indexMap.size()": indexMap.size },
                views: [
                    {
                        type: "kv",
                        label: "Execution State",
                        items: [
                            { label: "Phase", value: "Lookup & Insert" },
                            { label: "target", value: target },
                            { label: "complement", value: `${complement} (miss)` },
                            { label: "Inserted", value: `${val} → idx ${i}`, accent: true },
                        ],
                    },
                    {
                        type: "array",
                        label: "nums",
                        items: buildArrayItems(nums, { [i]: "active" }),
                        pointers: [{ index: i, name: "i", position: "top" }],
                    },
                    {
                        type: "map",
                        label: "indexMap",
                        entries: mapEntries(indexMap, val, "active"),
                    },
                ],
            });
        }

        const mutedStates = Object.fromEntries(nums.map((_, idx) => [idx, "muted"]));
        steps.push({
            title: "No Pair Found — Return `{}`",
            note: "Checked all $" + nums.length + "$ elements; no two distinct indices sum to $" + target + "$.",
            activeLine: 9,
            vars: { target, result: "{}" },
            views: [
                {
                    type: "kv",
                    label: "Execution State",
                    items: [
                        { label: "Phase", value: "Finished" },
                        { label: "target", value: target },
                        { label: "Result", value: "{}", accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "nums",
                    items: buildArrayItems(nums, mutedStates),
                },
                {
                    type: "map",
                    label: "indexMap",
                    entries: mapEntries(indexMap),
                },
            ],
        });

        return steps;
    },
};
