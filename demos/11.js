function buildBarItems(height, left, right, bestLeft, bestRight, finalMode = false) {
    return height.map((h, idx) => {
        if (finalMode) {
            const isWin = idx === bestLeft || idx === bestRight;
            return { value: h, state: isWin ? "found" : "muted" };
        }
        if (idx === left || idx === right) return { value: h, state: "active" };
        if (idx === bestLeft || idx === bestRight) return { value: h, state: "highlight" };
        if (idx < left || idx > right) return { value: h, state: "muted" };
        return { value: h, state: "default" };
    });
}

export default {
    id: 11,
    title: "11. Container With Most Water — Two-Pointer Trace",
    subtitle:
        "Starts with `left = 0` and `right = n - 1`, computing area and moving the shorter wall inward to maximize `bestArea`.",
    presets: [
        { name: "Example 1", input: { height: [1, 8, 6, 2, 5, 4, 8, 3, 7] } },
        { name: "Two Lines", input: { height: [1, 1] } },
        { name: "Symmetric", input: { height: [4, 3, 2, 1, 4] } },
    ],
    fields: [
        {
            key: "height",
            label: "height (non-negative integers)",
            type: "array",
            placeholder: "1, 8, 6, 2, 5, 4, 8, 3, 7",
        },
    ],
    code: [
        "int left = 0, right = height.size() - 1, bestArea = 0;",
        "while (left < right) {",
        "    if (height[left] < height[right]) {",
        "        bestArea = max(bestArea, height[left] * (right - left));",
        "        ++left;",
        "    } else {",
        "        bestArea = max(bestArea, height[right] * (right - left));",
        "        --right;",
        "    }",
        "}",
        "return bestArea;",
    ],
    trace(input) {
        const height = input?.height;
        if (!Array.isArray(height) || height.length < 2) {
            throw new Error("height must contain at least 2 integers.");
        }
        if (height.length > 20) {
            throw new Error("Please enter at most 20 heights.");
        }
        if (!height.every((h) => Number.isInteger(h) && h >= 0)) {
            throw new Error("All heights must be non-negative integers.");
        }

        const maxH = Math.max(1, ...height);
        const steps = [];
        let left = 0;
        let right = height.length - 1;
        let bestArea = 0;
        let bestLeft = -1;
        let bestRight = -1;
        let bestMinH = 0;
        let bestWidth = 0;

        steps.push({
            title: "Initialize `left = 0`, `right = " + right + "`, `bestArea = 0`",
            note: "Start at the widest container `[0, " + right + "]` and greedily move the shorter wall inward.",
            activeLine: 0,
            vars: { left, right, bestArea },
            views: [
                {
                    type: "kv",
                    label: "Container State",
                    items: [
                        { label: "width", value: right - left },
                        { label: "bestArea", value: 0 },
                    ],
                },
                {
                    type: "bars",
                    label: "height",
                    maxValue: maxH,
                    items: buildBarItems(height, left, right, bestLeft, bestRight),
                    pointers: [
                        { index: left, name: "left", position: "top" },
                        { index: right, name: "right", position: "bottom", color: "#0f766e" },
                    ],
                },
            ],
        });

        while (left < right) {
            const width = right - left;
            const leftIsShorter = height[left] < height[right];
            const minH = leftIsShorter ? height[left] : height[right];
            const curArea = minH * width;
            const improved = curArea > bestArea;
            if (improved) {
                bestArea = curArea;
                bestLeft = left;
                bestRight = right;
                bestMinH = minH;
                bestWidth = width;
            }

            const moveNote = leftIsShorter
                ? "`height[left] = " + height[left] + " < height[right] = " + height[right] + "`, so advance `++left` $\\to " + (left + 1) + "$."
                : "`height[right] = " + height[right] + " <= height[left] = " + height[left] + "`, so move `--right` $\\to " + (right - 1) + "$.";

            steps.push({
                title: "Check `[" + left + ", " + right + "]`: area $= " + minH + " \\times " + width + " = " + curArea + "$",
                note: (improved ? "New best `bestArea = " + bestArea + "`. " : "Keep `bestArea = " + bestArea + "`. ") + moveNote,
                activeLine: leftIsShorter ? 3 : 6,
                vars: { left, right, width, curArea, bestArea },
                views: [
                    {
                        type: "kv",
                        label: "Container State",
                        items: [
                            { label: "width", value: width },
                            { label: "minHeight", value: minH },
                            { label: "curArea", value: curArea },
                            { label: "bestArea", value: bestArea, accent: improved },
                        ],
                    },
                    {
                        type: "bars",
                        label: "height",
                        maxValue: maxH,
                        items: buildBarItems(height, left, right, bestLeft, bestRight),
                        pointers: [
                            { index: left, name: "left", position: "top" },
                            { index: right, name: "right", position: "bottom", color: "#0f766e" },
                        ],
                        overlays: minH > 0 ? [
                            {
                                from: left,
                                to: right,
                                height: minH,
                                mode: "container",
                                state: improved ? "found" : "active",
                                label: `${minH}×${width} = ${curArea}`,
                            },
                        ] : [],
                    },
                ],
            });

            if (leftIsShorter) left += 1;
            else right -= 1;
        }

        steps.push({
            title: "Return `bestArea = " + bestArea + "`",
            note: "Pointers met at index `" + left + "`. Best container is `[" + bestLeft + ", " + bestRight + "]` storing `" + bestArea + "` water.",
            activeLine: 10,
            vars: { bestLeft, bestRight, bestArea },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Best Pair", value: `[${bestLeft}, ${bestRight}]` },
                        { label: "bestArea", value: bestArea, accent: true },
                    ],
                },
                {
                    type: "bars",
                    label: "height (winning container highlighted)",
                    maxValue: maxH,
                    items: buildBarItems(height, -1, -1, bestLeft, bestRight, true),
                    pointers: bestLeft >= 0 ? [
                        { index: bestLeft, name: "bestLeft", position: "top", color: "#15803d" },
                        { index: bestRight, name: "bestRight", position: "bottom", color: "#0f766e" },
                    ] : [],
                    overlays: bestLeft >= 0 && bestMinH > 0 ? [
                        {
                            from: bestLeft,
                            to: bestRight,
                            height: bestMinH,
                            mode: "container",
                            state: "found",
                            label: `${bestMinH}×${bestWidth} = ${bestArea}`,
                        },
                    ] : [],
                },
            ],
        });

        return steps;
    },
};
