const MAX_TRACE_STEPS = 120;

export default {
    id: 55,
    title: "55. Jump Game — Frontier Expansion",
    subtitle:
        "Repeatedly scans `1..prevFurthest` from `cur = 0` to expand `furthest` until reaching `n - 1` or stalling (`furthest == prevFurthest`).",
    presets: [
        { name: "Reachable", input: { nums: [2, 3, 1, 1, 4] } },
        { name: "Blocked at 0", input: { nums: [3, 2, 1, 0, 4] } },
        { name: "Slow O(n²) Case", input: { nums: [1, 1, 1, 1, 1] } },
        { name: "Single Element", input: { nums: [0] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (non-negative integers)",
            type: "array",
            placeholder: "2, 3, 1, 1, 4",
        },
    ],
    code: [
        "bool canJump(vector<int>& nums) {",
        "    if (nums.size() == 1) return true;",
        "    int n = nums.size();",
        "    int cur = 0;",
        "    int furthest = nums[cur];",
        "    while (cur + furthest < n - 1) {",
        "        int prevFurthest = furthest;",
        "        for (int i = 1; i <= prevFurthest && cur + i < n; ++i) {",
        "            int reach = cur + i + nums[cur + i];",
        "            furthest = max(furthest, reach);",
        "        }",
        "        if (furthest == prevFurthest) return false;",
        "    }",
        "    return true;",
        "}",
    ],
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length === 0) {
            throw new Error("nums must contain at least 1 non-negative integer.");
        }
        if (nums.length > 20) {
            throw new Error("Please enter at most 20 elements in nums.");
        }
        if (!nums.every((x) => Number.isInteger(x) && x >= 0)) {
            throw new Error("All elements in nums must be non-negative integers.");
        }

        const n = nums.length;
        const steps = [];
        let truncated = false;

        const pushStep = (step) => {
            if (steps.length >= MAX_TRACE_STEPS) {
                truncated = true;
                return;
            }
            steps.push(step);
        };

        const buildItems = (furthest, activeIdx = -1, stalled = false) =>
            nums.map((v, idx) => {
                if (idx === activeIdx) return { value: v, state: stalled ? "removed" : "active" };
                if (idx <= furthest) return { value: v, state: idx === n - 1 ? "found" : "highlight" };
                return { value: v, state: "muted" };
            });

        if (n === 1) {
            steps.push({
                title: "Single element — return true",
                note: "`nums.size() == 1`, so index `0` is already the last index.",
                activeLine: 1,
                vars: { n: 1, result: true },
                views: [
                    {
                        type: "kv",
                        label: "Result",
                        items: [
                            { label: "n", value: 1 },
                            { label: "canJump", value: "true", accent: true },
                        ],
                    },
                    { type: "array", label: "nums", items: [{ value: nums[0], state: "found" }] },
                ],
            });
            return steps;
        }

        const cur = 0;
        let furthest = nums[cur];
        let scans = 0;

        pushStep({
            title: `Initialize cur = 0, furthest = ${furthest}`,
            note: `From index \`0\`, we can initially jump up to index \`${Math.min(furthest, n - 1)}\`.`,
            activeLine: 4,
            vars: { cur, furthest, target: n - 1 },
            views: [
                {
                    type: "kv",
                    label: "Jump State",
                    items: [
                        { label: "cur", value: cur },
                        { label: "furthest", value: furthest },
                        { label: "Target Index", value: n - 1 },
                    ],
                },
                {
                    type: "array",
                    label: "nums",
                    items: buildItems(furthest, 0),
                    pointers: [
                        { index: 0, name: "cur", position: "top" },
                        { index: Math.min(furthest, n - 1), name: "furthest", position: "bottom", color: "#0f766e" },
                    ],
                },
            ],
        });

        let result = true;
        let round = 0;

        while (cur + furthest < n - 1) {
            round += 1;
            const prevFurthest = furthest;

            pushStep({
                title: `Round ${round}: snapshot prevFurthest = ${prevFurthest}`,
                note: `\`${cur + furthest} < ${n - 1}\`; scan \`i = 1..${Math.min(prevFurthest, n - 1)}\` to see if we can extend reach.`,
                activeLine: 6,
                vars: { round, prevFurthest, furthest, target: n - 1 },
                views: [
                    {
                        type: "kv",
                        label: "Jump State",
                        items: [
                            { label: "Round", value: round },
                            { label: "prevFurthest", value: prevFurthest },
                            { label: "furthest", value: furthest },
                            { label: "Target Index", value: n - 1 },
                        ],
                    },
                    {
                        type: "array",
                        label: "nums",
                        items: buildItems(furthest),
                        pointers: [
                            { index: Math.min(furthest, n - 1), name: "furthest", position: "bottom", color: "#0f766e" },
                        ],
                    },
                ],
            });

            for (let i = 1; i <= prevFurthest && cur + i < n; i += 1) {
                scans += 1;
                const reach = cur + i + nums[cur + i];
                const improved = reach > furthest;
                if (improved) furthest = reach;

                pushStep({
                    title: `Check i = ${i}: reach = ${i} + ${nums[i]} = ${reach}${improved ? " (new furthest!)" : ""}`,
                    note: improved
                        ? `Updated \`furthest\` to \`${furthest}\`.`
                        : `\`reach = ${reach}\` does not beat \`furthest = ${furthest}\`.`,
                    activeLine: improved ? 9 : 8,
                    vars: { round, i, "nums[i]": nums[i], reach, prevFurthest, furthest },
                    views: [
                        {
                            type: "kv",
                            label: "Jump State",
                            items: [
                                { label: "Round", value: round },
                                { label: "i", value: i },
                                { label: "reach", value: reach },
                                { label: "furthest", value: furthest, accent: improved },
                            ],
                        },
                        {
                            type: "array",
                            label: "nums",
                            items: buildItems(furthest, cur + i),
                            pointers: [
                                { index: cur + i, name: "i", position: "top" },
                                { index: Math.min(furthest, n - 1), name: "furthest", position: "bottom", color: "#0f766e" },
                            ],
                        },
                    ],
                });
            }

            if (furthest === prevFurthest) {
                result = false;
                break;
            }
        }

        steps.push({
            title: result
                ? `Return true — reached last index ${n - 1}`
                : `Return false — stalled at index ${furthest}`,
            note: truncated
                ? `Trace capped at ${MAX_TRACE_STEPS} steps; full scan completed in \`${scans}\` checks across \`${round}\` round(s) and returned \`${result}\`.`
                : result
                  ? `\`furthest = ${furthest} >= ${n - 1}\` after \`${scans}\` inner-loop checks in \`${round}\` round(s).`
                  : `\`furthest == prevFurthest == ${furthest}\`; cannot escape the frontier.`,
            activeLine: result ? 13 : 11,
            vars: { furthest, target: n - 1, scans, result },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "canJump", value: String(result), accent: true },
                        { label: "furthest", value: furthest },
                        { label: "Rounds", value: round },
                        { label: "Inner Checks", value: scans },
                    ],
                },
                {
                    type: "array",
                    label: "nums",
                    items: buildItems(furthest, result ? -1 : Math.min(furthest, n - 1), !result),
                    pointers: [
                        { index: Math.min(furthest, n - 1), name: "furthest", position: "bottom", color: result ? "#0f766e" : "#dc2626" },
                    ],
                },
            ],
        });

        return steps;
    },
};
