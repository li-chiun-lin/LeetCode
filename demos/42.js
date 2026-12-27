export default {
    id: 42,
    title: "42. Trapping Rain Water",
    subtitle:
        "Builds prefix `leftMax` and suffix `rightMax` arrays, then sums `min(leftMax[i], rightMax[i]) - height[i]` across interior bars.",
    presets: [
        { name: "Example 1", input: { height: [0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1] } },
        { name: "Example 2", input: { height: [4, 2, 0, 3, 2, 5] } },
        { name: "Simple Basin", input: { height: [2, 0, 2] } },
        { name: "Monotonic", input: { height: [3, 2, 1] } },
    ],
    fields: [
        { key: "height", label: "height (non-negative ints, 1 to 16)", type: "array", placeholder: "0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1" },
    ],
    code: [
        "int trap(vector<int>& height) {",
        "    int n = height.size(), totalWater = 0;",
        "    vector<int> leftMax(n), rightMax(n);",
        "    leftMax[0] = height[0];",
        "    for (int i = 1; i < n; ++i)",
        "        leftMax[i] = max(height[i], leftMax[i - 1]);",
        "    rightMax[n - 1] = height[n - 1];",
        "    for (int i = n - 2; i >= 0; --i)",
        "        rightMax[i] = max(height[i], rightMax[i + 1]);",
        "    for (int i = 1; i < n - 1; ++i)",
        "        totalWater += min(leftMax[i], rightMax[i]) - height[i];",
        "    return totalWater;",
        "}",
    ],
    trace(input) {
        const raw = input?.height;
        if (!Array.isArray(raw) || raw.length < 1 || raw.length > 16 || !raw.every((x) => Number.isInteger(x) && x >= 0)) {
            throw new Error("height must contain 1 to 16 non-negative integers.");
        }

        const height = [...raw];
        const n = height.length;
        const maxH = Math.max(1, ...height);
        const leftMax = new Array(n).fill(0);
        const rightMax = new Array(n).fill(0);
        const steps = [];

        leftMax[0] = height[0];
        for (let i = 1; i < n; i += 1) leftMax[i] = Math.max(height[i], leftMax[i - 1]);

        steps.push({
            title: "Pass 1: computed prefix `leftMax`",
            note: "Each `leftMax[i]` stores the tallest bar at or to the left of `i`.",
            activeLine: 5,
            vars: { n },
            views: [
                { type: "kv", label: "Pass 1 / 3", items: [{ label: "Phase", value: "Prefix leftMax", accent: true }] },
                {
                    type: "bars",
                    label: "height (elevation)",
                    maxValue: maxH,
                    items: height.map((v) => ({ value: v, state: "default" })),
                },
                { type: "array", label: "leftMax", items: leftMax.map((v) => ({ value: v, state: "highlight" })) },
            ],
        });

        rightMax[n - 1] = height[n - 1];
        for (let i = n - 2; i >= 0; i -= 1) rightMax[i] = Math.max(height[i], rightMax[i + 1]);

        steps.push({
            title: "Pass 2: computed suffix `rightMax`",
            note: "Each `rightMax[i]` stores the tallest bar at or to the right of `i`.",
            activeLine: 8,
            vars: { n },
            views: [
                { type: "kv", label: "Pass 2 / 3", items: [{ label: "Phase", value: "Suffix rightMax", accent: true }] },
                {
                    type: "bars",
                    label: "height (elevation)",
                    maxValue: maxH,
                    items: height.map((v) => ({ value: v, state: "default" })),
                },
                { type: "array", label: "leftMax", items: leftMax.map((v) => ({ value: v, state: "highlight" })) },
                { type: "array", label: "rightMax", items: rightMax.map((v) => ({ value: v, state: "active" })) },
            ],
        });

        let totalWater = 0;
        const trapped = new Array(n).fill(0);
        for (let i = 1; i < n - 1; i += 1) {
            const water = Math.min(leftMax[i], rightMax[i]) - height[i];
            trapped[i] = water;
            totalWater += water;

            steps.push({
                title: `\`i = ${i}\`: \`min(${leftMax[i]}, ${rightMax[i]}) - ${height[i]} = ${water}\` (\`totalWater = ${totalWater}\`)`,
                note: water > 0
                    ? `Traps \`${water}\` unit(s) of water above bar \`i = ${i}\`.`
                    : "Bar reaches its bounding wall height, so 0 water trapped here.",
                activeLine: 10,
                vars: { i, water, totalWater },
                views: [
                    {
                        type: "kv",
                        label: "Pass 3 / 3: Accumulate Water",
                        items: [
                            { label: "i", value: i },
                            { label: "min(left, right)", value: Math.min(leftMax[i], rightMax[i]) },
                            { label: "Added", value: water },
                            { label: "totalWater", value: totalWater, accent: true },
                        ],
                    },
                    {
                        type: "bars",
                        label: "height + trapped water",
                        maxValue: maxH,
                        items: height.map((v, idx) => ({
                            value: v,
                            water: trapped[idx],
                            state: idx === i ? "active" : trapped[idx] > 0 ? "highlight" : "default",
                        })),
                        pointers: [{ index: i, name: "i", position: "top" }],
                    },
                ],
            });
        }

        steps.push({
            title: `Return \`totalWater = ${totalWater}\``,
            note: `Total trapped rain water across all bars is \`${totalWater}\`.`,
            activeLine: 11,
            vars: { totalWater },
            views: [
                { type: "kv", label: "Final Result", items: [{ label: "totalWater", value: totalWater, accent: true }] },
                {
                    type: "bars",
                    label: "filled water basin",
                    maxValue: maxH,
                    items: height.map((v, idx) => ({
                        value: v,
                        water: trapped[idx],
                        state: trapped[idx] > 0 ? "found" : "default",
                    })),
                },
            ],
        });

        return steps;
    },
};
