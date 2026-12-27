function parseIntervals(raw) {
    if (typeof raw !== "string") {
        throw new Error("intervals must be a string such as '1,3; 6,9' (or empty).");
    }
    const trimmed = raw.trim();
    if (trimmed.length === 0) return [];
    const parts = trimmed
        .split(";")
        .map((p) => p.trim())
        .filter((p) => p.length > 0);
    if (parts.length > 16) {
        throw new Error("Please enter at most 16 intervals.");
    }
    const parsed = parts.map((part, idx) => {
        const nums = part
            .split(",")
            .map((x) => x.trim())
            .filter((x) => x.length > 0)
            .map((x) => Number(x));
        if (nums.length !== 2 || !nums.every((v) => Number.isInteger(v))) {
            throw new Error(`Interval #${idx + 1} must be two integers separated by a comma.`);
        }
        if (nums[0] > nums[1]) {
            throw new Error(`Interval #${idx + 1} (${nums[0]}, ${nums[1]}) has start > end.`);
        }
        return nums;
    });
    for (let i = 1; i < parsed.length; i += 1) {
        if (parsed[i][0] <= parsed[i - 1][1]) {
            throw new Error("intervals must be sorted and non-overlapping.");
        }
    }
    return parsed;
}

const fmt = (p) => `[${p[0]},${p[1]}]`;

export default {
    id: 57,
    title: "57. Insert Interval — Single-Pass Placement",
    subtitle:
        "Fast-paths tail appends, copies intervals with `intervals[i][0] < newInterval[0]` into `result`, then inserts and merges remaining overlaps.",
    presets: [
        { name: "Example 1", input: { intervals: "1,3; 6,9", newInterval: [2, 5] } },
        { name: "Multi-Merge", input: { intervals: "1,2; 3,5; 6,7; 8,10; 12,16", newInterval: [4, 8] } },
        { name: "Fast Tail Append", input: { intervals: "1,3; 6,9", newInterval: [10, 12] } },
        { name: "Insert at Front", input: { intervals: "3,5; 8,10", newInterval: [1, 2] } },
        { name: "Empty Intervals", input: { intervals: "", newInterval: [5, 7] } },
    ],
    fields: [
        {
            key: "intervals",
            label: "intervals (sorted, non-overlapping 'a,b; ...')",
            type: "text",
            placeholder: "1,3; 6,9",
        },
        {
            key: "newInterval",
            label: "newInterval (two integers, e.g. 2, 5)",
            type: "array",
            placeholder: "2, 5",
        },
    ],
    code: [
        "vector<vector<int>> result;",
        "int n = intervals.size(), i = 0;",
        "if (intervals.size() && intervals.back()[1] < newInterval[0]) {",
        "    intervals.push_back(newInterval);",
        "    return intervals;",
        "}",
        "while (i < n && intervals[i][0] < newInterval[0])",
        "    result.push_back(intervals[i++]);",
        "if (result.empty() || result.back()[1] < newInterval[0])",
        "    result.push_back(newInterval);",
        "else",
        "    result.back()[1] = max(result.back()[1], newInterval[1]);",
        "while (i < n) {",
        "    if (result.back()[1] < intervals[i][0])",
        "        result.push_back(intervals[i]);",
        "    else",
        "        result.back()[1] = max(result.back()[1], intervals[i][1]);",
        "    ++i;",
        "}",
        "return result;",
    ],
    trace(input) {
        const intervals = parseIntervals(input?.intervals);
        const newInterval = input?.newInterval;
        if (
            !Array.isArray(newInterval) ||
            newInterval.length !== 2 ||
            !newInterval.every((v) => Number.isInteger(v))
        ) {
            throw new Error("newInterval must be exactly 2 integers (e.g. '2, 5').");
        }
        if (newInterval[0] > newInterval[1]) {
            throw new Error("newInterval start must be less than or equal to end.");
        }

        const n = intervals.length;
        const result = [];
        const steps = [];
        const makeInputItems = (activeIdx, insertedState = "default") =>
            intervals.length > 0
                ? intervals.map((p, idx) => ({
                      value: fmt(p),
                      state: idx === activeIdx ? "active" : idx < activeIdx ? "muted" : insertedState,
                  }))
                : [{ value: "(empty)", state: "muted" }];

        steps.push({
            title: `Start insert(${fmt(newInterval)}) into ${n} interval${n === 1 ? "" : "s"}`,
            note: "First check the fast path: can `newInterval` be appended strictly after `intervals.back()`?",
            activeLine: 1,
            vars: { n, i: 0, newInterval: fmt(newInterval) },
            views: [
                {
                    type: "kv",
                    label: "Insert State",
                    items: [
                        { label: "Phase", value: "Init" },
                        { label: "newInterval", value: fmt(newInterval), accent: true },
                        { label: "i", value: 0 },
                    ],
                },
                {
                    type: "array",
                    label: "intervals",
                    items: makeInputItems(0),
                },
                {
                    type: "queue",
                    label: "result",
                    frontLabel: "Start",
                    backLabel: "Back",
                    emptyText: "Empty",
                    items: [],
                },
            ],
        });

        if (n > 0 && intervals[n - 1][1] < newInterval[0]) {
            const out = [...intervals.map((p) => [p[0], p[1]]), [newInterval[0], newInterval[1]]];
            steps.push({
                title: `Fast path — append ${fmt(newInterval)} directly`,
                note: `\`intervals.back()[1] = ${intervals[n - 1][1]} < ${newInterval[0]}\`, so push \`${fmt(newInterval)}\` and return immediately.`,
                activeLine: 4,
                vars: { backEnd: intervals[n - 1][1], newStart: newInterval[0] },
                views: [
                    {
                        type: "kv",
                        label: "Final Result (Fast Path)",
                        items: [
                            { label: "Phase", value: "Fast Path" },
                            { label: "newInterval", value: fmt(newInterval), accent: true },
                            { label: "Output Count", value: out.length },
                        ],
                    },
                    {
                        type: "array",
                        label: "intervals (with appended newInterval)",
                        items: out.map((p, idx) => ({
                            value: fmt(p),
                            state: idx === out.length - 1 ? "active" : "found",
                        })),
                    },
                ],
            });
            return steps;
        }

        let i = 0;
        while (i < n && intervals[i][0] < newInterval[0]) {
            result.push([intervals[i][0], intervals[i][1]]);
            steps.push({
                title: `Copy left interval ${fmt(intervals[i])}`,
                note: `\`intervals[${i}][0] = ${intervals[i][0]} < ${newInterval[0]}\`; append to \`result\` and advance \`i\`.`,
                activeLine: 7,
                vars: { i, copied: fmt(intervals[i]), newInterval: fmt(newInterval) },
                views: [
                    {
                        type: "kv",
                        label: "Insert State",
                        items: [
                            { label: "Phase", value: "Copy Left" },
                            { label: "newInterval", value: fmt(newInterval) },
                            { label: "i", value: i + 1 },
                        ],
                    },
                    {
                        type: "array",
                        label: "intervals",
                        items: makeInputItems(i),
                        pointers: [{ index: i, name: "i", position: "top" }],
                    },
                    {
                        type: "queue",
                        label: "result",
                        frontLabel: "Start",
                        backLabel: "Back",
                        items: result.map((p, idx) => ({
                            value: fmt(p),
                            state: idx === result.length - 1 ? "highlight" : "found",
                        })),
                    },
                ],
            });
            i += 1;
        }

        if (result.length === 0 || result[result.length - 1][1] < newInterval[0]) {
            result.push([newInterval[0], newInterval[1]]);
            steps.push({
                title: `Append ${fmt(newInterval)} without overlap`,
                note: result.length === 1
                    ? "`result` is empty, so push `newInterval` directly."
                    : `\`result.back()[1] = ${result[result.length - 2][1]} < ${newInterval[0]}\`, so push \`newInterval\`.`,
                activeLine: 9,
                vars: { i, newInterval: fmt(newInterval), "result.back()": fmt(result[result.length - 1]) },
                views: [
                    {
                        type: "kv",
                        label: "Insert State",
                        items: [
                            { label: "Phase", value: "Place newInterval" },
                            { label: "newInterval", value: fmt(newInterval), accent: true },
                            { label: "i", value: i },
                        ],
                    },
                    {
                        type: "array",
                        label: "intervals",
                        items: makeInputItems(i),
                        pointers: i < n ? [{ index: i, name: "i", position: "top" }] : [],
                    },
                    {
                        type: "queue",
                        label: "result",
                        frontLabel: "Start",
                        backLabel: "Back",
                        items: result.map((p, idx) => ({
                            value: fmt(p),
                            state: idx === result.length - 1 ? "active" : "found",
                        })),
                    },
                ],
            });
        } else {
            const oldEnd = result[result.length - 1][1];
            result[result.length - 1][1] = Math.max(oldEnd, newInterval[1]);
            steps.push({
                title: `Merge ${fmt(newInterval)} into result.back() → ${fmt(result[result.length - 1])}`,
                note: `\`result.back()[1] = ${oldEnd} >= ${newInterval[0]}\`, so extend end to \`max(${oldEnd}, ${newInterval[1]}) = ${result[result.length - 1][1]}\`.`,
                activeLine: 11,
                vars: { i, newInterval: fmt(newInterval), "result.back()": fmt(result[result.length - 1]) },
                views: [
                    {
                        type: "kv",
                        label: "Insert State",
                        items: [
                            { label: "Phase", value: "Merge newInterval" },
                            { label: "newInterval", value: fmt(newInterval), accent: true },
                            { label: "i", value: i },
                        ],
                    },
                    {
                        type: "array",
                        label: "intervals",
                        items: makeInputItems(i),
                        pointers: i < n ? [{ index: i, name: "i", position: "top" }] : [],
                    },
                    {
                        type: "queue",
                        label: "result",
                        frontLabel: "Start",
                        backLabel: "Back",
                        items: result.map((p, idx) => ({
                            value: fmt(p),
                            state: idx === result.length - 1 ? "active" : "found",
                        })),
                    },
                ],
            });
        }

        while (i < n) {
            const cur = intervals[i];
            const back = result[result.length - 1];
            if (back[1] < cur[0]) {
                result.push([cur[0], cur[1]]);
                steps.push({
                    title: `Append disjoint right interval ${fmt(cur)}`,
                    note: `\`result.back()[1] = ${back[1]} < ${cur[0]}\`, so append \`${fmt(cur)}\`.`,
                    activeLine: 14,
                    vars: { i, cur: fmt(cur), "result.size()": result.length },
                    views: [
                        {
                            type: "kv",
                            label: "Insert State",
                            items: [
                                { label: "Phase", value: "Right Pass (Append)" },
                                { label: "i", value: i },
                                { label: "result.size()", value: result.length },
                            ],
                        },
                        {
                            type: "array",
                            label: "intervals",
                            items: makeInputItems(i),
                            pointers: [{ index: i, name: "i", position: "top" }],
                        },
                        {
                            type: "queue",
                            label: "result",
                            frontLabel: "Start",
                            backLabel: "Back",
                            items: result.map((p, idx) => ({
                                value: fmt(p),
                                state: idx === result.length - 1 ? "highlight" : "found",
                            })),
                        },
                    ],
                });
            } else {
                const oldEnd = back[1];
                back[1] = Math.max(oldEnd, cur[1]);
                steps.push({
                    title: `Merge overlap ${fmt(cur)} → ${fmt(back)}`,
                    note: `\`${oldEnd} >= ${cur[0]}\`, so update \`result.back()[1] = max(${oldEnd}, ${cur[1]}) = ${back[1]}\`.`,
                    activeLine: 16,
                    vars: { i, cur: fmt(cur), "result.back()": fmt(back) },
                    views: [
                        {
                            type: "kv",
                            label: "Insert State",
                            items: [
                                { label: "Phase", value: "Right Pass (Merge)" },
                                { label: "i", value: i },
                                { label: "result.back()", value: fmt(back), accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "intervals",
                            items: makeInputItems(i),
                            pointers: [{ index: i, name: "i", position: "top" }],
                        },
                        {
                            type: "queue",
                            label: "result",
                            frontLabel: "Start",
                            backLabel: "Back",
                            items: result.map((p, idx) => ({
                                value: fmt(p),
                                state: idx === result.length - 1 ? "active" : "found",
                            })),
                        },
                    ],
                });
            }
            i += 1;
        }

        steps.push({
            title: `Return ${result.length} interval${result.length === 1 ? "" : "s"}`,
            note: `Final merged list: \`${result.map(fmt).join(" ")}\`.`,
            activeLine: 19,
            vars: { "result.size()": result.length },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Output Count", value: result.length, accent: true },
                        { label: "Output", value: result.map(fmt).join(" ") },
                    ],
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
