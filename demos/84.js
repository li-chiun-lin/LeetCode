export default {
    id: 84,
    title: "84. Largest Rectangle in Histogram",
    subtitle:
        "Appends a sentinel `0` bar and maintains a monotonic non-decreasing stack `st` to evaluate each popped bar's span in $O(n)$ time.",
    presets: [
        { name: "Example 1", input: { heights: [2, 1, 5, 6, 2, 3] } },
        { name: "Example 2", input: { heights: [2, 4] } },
        { name: "Increasing", input: { heights: [1, 2, 3, 4, 5] } },
        { name: "Equal Bars", input: { heights: [3, 3, 3, 3] } },
    ],
    fields: [
        { key: "heights", label: "heights (non-negative ints, 1 to 14)", type: "array", placeholder: "2, 1, 5, 6, 2, 3" },
    ],
    code: [
        "int largestRectangleArea(vector<int>& heights) {",
        "    int maxArea = 0;",
        "    stack<int> st;",
        "    heights.push_back(0);",
        "    for (int i = 0; i < heights.size(); ++i) {",
        "        while (st.size() && heights[st.top()] > heights[i]) {",
        "            int height = heights[st.top()];",
        "            st.pop();",
        "            int width = st.size() ? i - 1 - st.top() : i;",
        "            maxArea = max(maxArea, height * width);",
        "        }",
        "        st.push(i);",
        "    }",
        "    return maxArea;",
        "}",
    ],
    trace(input) {
        const raw = input?.heights;
        if (!Array.isArray(raw) || raw.length < 1 || raw.length > 14 || !raw.every((v) => Number.isInteger(v) && v >= 0)) {
            throw new Error("heights must contain 1 to 14 non-negative integers.");
        }

        const heights = [...raw, 0];
        const maxH = Math.max(1, ...raw);
        const st = [];
        let maxArea = 0;
        let bestRange = null;
        let bestHeight = 0;
        let bestWidth = 0;
        const steps = [];

        const buildBarsView = (curIdx, activeRange = null, poppedIdx = -1, overlay = null) => ({
            type: "bars",
            label: "heights (with sentinel 0 appended)",
            maxValue: maxH,
            items: heights.map((v, idx) => {
                if (idx === poppedIdx) return { value: v, state: "highlight" };
                if (activeRange && idx >= activeRange[0] && idx <= activeRange[1]) return { value: v, state: "found" };
                if (idx === curIdx) return { value: v, state: "active" };
                if (idx === heights.length - 1) return { value: v, state: "muted" };
                return { value: v, state: "default" };
            }),
            pointers: curIdx >= 0 && curIdx < heights.length
                ? [{ index: curIdx, name: curIdx === heights.length - 1 ? "i (sentinel)" : "i", position: "top" }]
                : [],
            overlays: overlay ? [overlay] : [],
        });

        const buildStackView = (highlightTop = false) => ({
            type: "queue",
            label: "Monotonic stack `st` (bottom -> top)",
            frontLabel: "bottom",
            backLabel: "top",
            emptyText: "empty",
            items: st.map((idx, pos) => ({
                value: `${idx}:${heights[idx]}`,
                tag: pos === st.length - 1 ? "top" : undefined,
                state: highlightTop && pos === st.length - 1 ? "highlight" : "default",
            })),
        });

        steps.push({
            title: "Append sentinel `0` to `heights`",
            note: `Added trailing \`0\` at index \`${heights.length - 1}\` so every remaining positive-height bar is flushed by the loop.`,
            activeLine: 3,
            vars: { maxArea, n: raw.length },
            views: [
                {
                    type: "kv",
                    label: "State",
                    items: [
                        { label: "Original length", value: raw.length },
                        { label: "Sentinel idx", value: heights.length - 1 },
                        { label: "maxArea", value: maxArea, accent: true },
                    ],
                },
                buildBarsView(-1),
                buildStackView(),
            ],
        });

        for (let i = 0; i < heights.length; i += 1) {
            while (st.length > 0 && heights[st[st.length - 1]] > heights[i]) {
                const topIdx = st.pop();
                const height = heights[topIdx];
                const leftBound = st.length > 0 ? st[st.length - 1] : -1;
                const width = st.length > 0 ? i - 1 - leftBound : i;
                const area = height * width;
                const improved = area > maxArea;
                if (improved) {
                    maxArea = area;
                    bestRange = [leftBound + 1, i - 1];
                    bestHeight = height;
                    bestWidth = width;
                }

                const rectOverlay = height > 0 ? {
                    from: leftBound + 1,
                    to: i - 1,
                    height,
                    mode: "rect",
                    state: improved ? "found" : "active",
                    label: `${height}×${width}=${area}`,
                } : null;

                steps.push({
                    title: `Pop \`idx = ${topIdx}\` (\`height = ${height}\`): area \`${height} * ${width} = ${area}\``,
                    note: improved
                        ? `Span is \`[${leftBound + 1}, ${i - 1}]\` (width \`${width}\`). New best \`maxArea = ${maxArea}\`.`
                        : `Span is \`[${leftBound + 1}, ${i - 1}]\` (width \`${width}\`). \`maxArea\` stays \`${maxArea}\`.`,
                    activeLine: 9,
                    vars: { i, height, width, area, maxArea },
                    views: [
                        {
                            type: "kv",
                            label: "Evaluate Popped Bar",
                            items: [
                                { label: "Popped idx", value: topIdx },
                                { label: "height", value: height },
                                { label: "width", value: width },
                                { label: "area", value: area },
                                { label: "maxArea", value: maxArea, accent: true },
                            ],
                        },
                        buildBarsView(i, [leftBound + 1, i - 1], topIdx, rectOverlay),
                        buildStackView(),
                    ],
                });
            }

            st.push(i);
            steps.push({
                title: `Push index \`${i}\` (\`height = ${heights[i]}\`)`,
                note: "Stack heights remain non-decreasing from bottom to top.",
                activeLine: 11,
                vars: { i, stackSize: st.length, maxArea },
                views: [
                    {
                        type: "kv",
                        label: "Push Index",
                        items: [
                            { label: "i", value: i },
                            { label: "heights[i]", value: heights[i] },
                            { label: "maxArea", value: maxArea, accent: true },
                        ],
                    },
                    buildBarsView(i),
                    buildStackView(true),
                ],
            });
        }

        steps.push({
            title: `Return \`maxArea = ${maxArea}\``,
            note: bestRange
                ? `Largest rectangle spans original indices \`[${bestRange[0]}, ${bestRange[1]}]\` with area \`${maxArea}\`.`
                : `Maximum rectangle area is \`${maxArea}\`.`,
            activeLine: 13,
            vars: { maxArea },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "maxArea", value: maxArea, accent: true },
                        { label: "Best span", value: bestRange ? `[${bestRange[0]}, ${bestRange[1]}]` : "none" },
                    ],
                },
                buildBarsView(
                    -1,
                    bestRange,
                    -1,
                    bestRange && bestHeight > 0 ? {
                        from: bestRange[0],
                        to: bestRange[1],
                        height: bestHeight,
                        mode: "rect",
                        state: "found",
                        label: `${bestHeight}×${bestWidth}=${maxArea}`,
                    } : null
                ),
                buildStackView(),
            ],
        });

        return steps;
    },
};
