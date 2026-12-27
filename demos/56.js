function parseIntervals(raw, allowEmpty = false) {
    if (typeof raw !== "string") {
        throw new Error("intervals must be a string such as '1,3; 2,6; 8,10'.");
    }
    const trimmed = raw.trim();
    if (trimmed.length === 0) {
        if (allowEmpty) return [];
        throw new Error("Please enter at least one interval (e.g. '1,3; 2,6; 8,10').");
    }
    const parts = trimmed
        .split(";")
        .map((p) => p.trim())
        .filter((p) => p.length > 0);
    if (parts.length > 16) {
        throw new Error("Please enter at most 16 intervals for clear visualization.");
    }
    return parts.map((part, idx) => {
        const nums = part
            .split(",")
            .map((x) => x.trim())
            .filter((x) => x.length > 0)
            .map((x) => Number(x));
        if (nums.length !== 2 || !nums.every((v) => Number.isInteger(v))) {
            throw new Error(`Interval #${idx + 1} must be two integers separated by a comma (e.g. 1,3).`);
        }
        if (nums[0] > nums[1]) {
            throw new Error(`Interval #${idx + 1} (${nums[0]}, ${nums[1]}) has start > end.`);
        }
        return nums;
    });
}

const fmt = (pair) => `[${pair[0]},${pair[1]}]`;

export default {
    id: 56,
    title: "56. Merge Intervals — Sort & Sweep",
    subtitle:
        "Sorts `intervals` ascending, tracks the active range `[start, end]`, and flushes `{start, end}` into `result` whenever `intervals[i][0] > end`.",
    presets: [
        { name: "Example 1", input: { intervals: "1,3; 2,6; 8,10; 15,18" } },
        { name: "Unsorted Input", input: { intervals: "8,10; 1,3; 15,18; 2,6" } },
        { name: "Touching Endpoints", input: { intervals: "1,4; 4,5" } },
        { name: "Nested Intervals", input: { intervals: "1,10; 2,3; 4,8; 11,12" } },
    ],
    fields: [
        {
            key: "intervals",
            label: "intervals (pairs 'a,b' separated by ';')",
            type: "text",
            placeholder: "1,3; 2,6; 8,10; 15,18",
        },
    ],
    code: [
        "vector<vector<int>> merge(vector<vector<int>>& intervals) {",
        "    vector<vector<int>> result;",
        "    sort(intervals.begin(), intervals.end());",
        "    int start = intervals[0][0], end = intervals[0][1];",
        "    for (int i = 1; i < intervals.size(); ++i) {",
        "        if (intervals[i][0] <= end) {",
        "            end = max(end, intervals[i][1]);",
        "        } else {",
        "            result.push_back({start, end});",
        "            start = intervals[i][0];",
        "            end = intervals[i][1];",
        "        }",
        "    }",
        "    result.push_back({start, end});",
        "    return result;",
        "}",
    ],
    trace(input) {
        const rawIntervals = parseIntervals(input?.intervals, false);
        const steps = [];

        steps.push({
            title: "Input intervals before sorting",
            note: `Received \`${rawIntervals.length}\` interval${rawIntervals.length === 1 ? "" : "s"}. Next step sorts by start, then end.`,
            activeLine: 2,
            vars: { n: rawIntervals.length },
            views: [
                {
                    type: "kv",
                    label: "Merge State",
                    items: [
                        { label: "Phase", value: "Unsorted" },
                        { label: "Count", value: rawIntervals.length },
                    ],
                },
                {
                    type: "array",
                    label: "intervals (unsorted)",
                    items: rawIntervals.map((p) => ({ value: fmt(p), state: "default" })),
                },
            ],
        });

        const intervals = rawIntervals.map((p) => [p[0], p[1]]);
        intervals.sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]));

        let start = intervals[0][0];
        let end = intervals[0][1];
        const result = [];

        steps.push({
            title: `Sorted — initialize active [${start}, ${end}]`,
            note: `After sorting, seed \`start = ${start}\` and \`end = ${end}\` from \`intervals[0]\`.`,
            activeLine: 3,
            vars: { start, end, i: 0, "result.size()": 0 },
            views: [
                {
                    type: "kv",
                    label: "Merge State",
                    items: [
                        { label: "Active [start, end]", value: fmt([start, end]), accent: true },
                        { label: "result.size()", value: 0 },
                    ],
                },
                {
                    type: "array",
                    label: "intervals (sorted)",
                    items: intervals.map((p, idx) => ({ value: fmt(p), state: idx === 0 ? "active" : "default" })),
                    pointers: [{ index: 0, name: "init", position: "top" }],
                },
                {
                    type: "queue",
                    label: "result",
                    frontLabel: "Start",
                    backLabel: "End",
                    emptyText: "Empty",
                    items: [],
                },
            ],
        });

        for (let i = 1; i < intervals.length; i += 1) {
            const cur = intervals[i];
            if (cur[0] <= end) {
                const prevEnd = end;
                end = Math.max(end, cur[1]);
                steps.push({
                    title: `Overlap at i = ${i}: merge ${fmt(cur)} into [${start}, ${end}]`,
                    note: `\`${cur[0]} <= ${prevEnd}\`, so extend \`end = max(${prevEnd}, ${cur[1]}) = ${end}\`.`,
                    activeLine: 6,
                    vars: { i, cur: fmt(cur), start, end },
                    views: [
                        {
                            type: "kv",
                            label: "Merge State",
                            items: [
                                { label: "Action", value: "Extend Overlap" },
                                { label: "Active [start, end]", value: fmt([start, end]), accent: true },
                                { label: "result.size()", value: result.length },
                            ],
                        },
                        {
                            type: "array",
                            label: "intervals (sorted)",
                            items: intervals.map((p, idx) => ({
                                value: fmt(p),
                                state: idx === i ? "active" : idx < i ? "muted" : "default",
                            })),
                            pointers: [{ index: i, name: "i", position: "top" }],
                        },
                        {
                            type: "queue",
                            label: "result",
                            frontLabel: "Start",
                            backLabel: "End",
                            emptyText: "Empty",
                            items: result.map((p) => ({ value: fmt(p), state: "found" })),
                        },
                    ],
                });
            } else {
                const flushed = [start, end];
                result.push(flushed);
                start = cur[0];
                end = cur[1];
                steps.push({
                    title: `Disjoint at i = ${i}: flush ${fmt(flushed)}, reset to ${fmt(cur)}`,
                    note: `\`${cur[0]} > ${flushed[1]}\`, so push \`${fmt(flushed)}\` into \`result\` and start a new active range \`${fmt(cur)}\`.`,
                    activeLine: 8,
                    vars: { i, flushed: fmt(flushed), start, end },
                    views: [
                        {
                            type: "kv",
                            label: "Merge State",
                            items: [
                                { label: "Action", value: "Flush & Reset" },
                                { label: "Active [start, end]", value: fmt([start, end]), accent: true },
                                { label: "result.size()", value: result.length },
                            ],
                        },
                        {
                            type: "array",
                            label: "intervals (sorted)",
                            items: intervals.map((p, idx) => ({
                                value: fmt(p),
                                state: idx === i ? "active" : idx < i ? "muted" : "default",
                            })),
                            pointers: [{ index: i, name: "i", position: "top" }],
                        },
                        {
                            type: "queue",
                            label: "result",
                            frontLabel: "Start",
                            backLabel: "End",
                            items: result.map((p, idx) => ({
                                value: fmt(p),
                                state: idx === result.length - 1 ? "highlight" : "found",
                            })),
                        },
                    ],
                });
            }
        }

        result.push([start, end]);
        steps.push({
            title: `Flush final interval ${fmt([start, end])} & return`,
            note: `Loop finished; append remaining active interval \`${fmt([start, end])}\` to produce \`${result.length}\` merged interval${result.length === 1 ? "" : "s"}.`,
            activeLine: 13,
            vars: { "result.size()": result.length },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Merged Count", value: result.length, accent: true },
                        { label: "Output", value: result.map(fmt).join(" ") },
                    ],
                },
                {
                    type: "array",
                    label: "intervals (sorted)",
                    items: intervals.map((p) => ({ value: fmt(p), state: "muted" })),
                },
                {
                    type: "array",
                    label: "result",
                    items: result.map((p) => ({ value: fmt(p), state: "found" })),
                },
            ],
        });

        return steps;
    },
};
