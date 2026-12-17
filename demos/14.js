function buildCharGrid(strs, activeCol, activeRow = -1, stateKind = "active", prefixLen = 0, finalMode = false) {
    const maxLen = Math.max(1, ...strs.map((s) => s.length));
    const colHeaders = Array.from({ length: maxLen }, (_, c) => String(c));
    const rowHeaders = strs.map((_, r) => `strs[${r}]`);
    const rows = strs.map((s) => Array.from({ length: maxLen }, (_, c) => (c < s.length ? s[c] : "·")));
    const states = strs.map((s, r) =>
        Array.from({ length: maxLen }, (_, c) => {
            if (finalMode) {
                return c < prefixLen ? "found" : "muted";
            }
            if (c < prefixLen) return "found";
            if (c === activeCol && r === activeRow) return stateKind;
            if (c === activeCol && r === 0) return "highlight";
            return "default";
        })
    );
    return { rowHeaders, colHeaders, rows, states };
}

export default {
    id: 14,
    title: "14. Longest Common Prefix — Vertical Column Scan",
    subtitle:
        "Allocates `prefix` dynamically (`strlen(strs[0]) + 1`) and checks column `col` across `strs[1..strsSize - 1]`.",
    presets: [
        { name: "Example 1", input: { strs: ["flower", "flow", "flight"] } },
        { name: "No Common", input: { strs: ["dog", "racecar", "car"] } },
        { name: "Full Match", input: { strs: ["ab", "a"] } },
    ],
    fields: [
        {
            key: "strs",
            label: "strs (comma-separated strings)",
            type: "array",
            placeholder: "flower, flow, flight",
        },
    ],
    code: [
        "if (strs == NULL || strsSize == 0) return calloc(1, sizeof(char));",
        "char *prefix = calloc(strlen(strs[0]) + 1, sizeof(char));",
        "int col = 0;",
        "while (true) {",
        "    char ch = strs[0][col];",
        "    if (ch == '\\0') return prefix;",
        "    for (int i = 1; i < strsSize; ++i) {",
        "        if (strs[i][col] == '\\0' || strs[i][col] != ch)",
        "            return prefix;",
        "    }",
        "    prefix[col++] = ch;",
        "}",
    ],
    trace(input) {
        const raw = input?.strs;
        if (!Array.isArray(raw) || raw.length === 0) {
            throw new Error("strs must contain at least 1 string.");
        }
        if (raw.length > 8) {
            throw new Error("Please enter at most 8 strings.");
        }
        const strs = raw.map((x) => String(x));
        if (strs.some((s) => s.length > 20)) {
            throw new Error("Please keep each string at most 20 characters.");
        }

        const steps = [];
        let prefix = "";
        let col = 0;

        steps.push({
            title: "Allocate `prefix` (`" + (strs[0].length + 1) + "` bytes), `col = 0`",
            note: "Compare character column `col` across all `" + strs.length + "` strings.",
            activeLine: 2,
            vars: { col, strsSize: strs.length, prefix: "\"\"" },
            views: [
                {
                    type: "kv",
                    label: "Scan State",
                    items: [
                        { label: "Column col", value: 0 },
                        { label: "Target ch", value: "—" },
                        { label: "prefix", value: "\"\"" },
                    ],
                },
                { type: "grid", label: "Strings Grid", ...buildCharGrid(strs, -1) },
            ],
        });

        while (true) {
            if (col >= strs[0].length) {
                steps.push({
                    title: "`strs[0][" + col + "] == '\\0'` — Return `\"" + prefix + "\"`",
                    note: "Reached end of `strs[0]` at column `" + col + "`. Longest common prefix is `\"" + prefix + "\"`.",
                    activeLine: 5,
                    vars: { col, prefix },
                    views: [
                        {
                            type: "kv",
                            label: "Final Result",
                            items: [
                                { label: "Column col", value: col },
                                { label: "prefix", value: `"${prefix}"`, accent: true },
                            ],
                        },
                        { type: "grid", label: "Strings Grid", ...buildCharGrid(strs, -1, -1, "default", prefix.length, true) },
                    ],
                });
                return steps;
            }

            const ch = strs[0][col];
            for (let i = 1; i < strs.length; i += 1) {
                if (col >= strs[i].length || strs[i][col] !== ch) {
                    const reason =
                        col >= strs[i].length
                            ? "`strs[" + i + "][" + col + "] == '\\0'` (string ended)"
                            : "`strs[" + i + "][" + col + "] = '" + strs[i][col] + "' != '" + ch + "'`";
                    steps.push({
                        title: "Stop at `col = " + col + "`, `strs[" + i + "]` — Return `\"" + prefix + "\"`",
                        note: reason + ". Return `prefix = \"" + prefix + "\"`.",
                        activeLine: 8,
                        vars: { col, i, ch, prefix },
                        views: [
                            {
                                type: "kv",
                                label: "Mismatch Found",
                                items: [
                                    { label: "Column col", value: col },
                                    { label: "Target ch", value: `'${ch}'` },
                                    { label: "prefix", value: `"${prefix}"`, accent: true },
                                ],
                            },
                            { type: "grid", label: "Strings Grid", ...buildCharGrid(strs, col, i, "removed", prefix.length) },
                        ],
                    });
                    return steps;
                }
            }

            prefix += ch;
            steps.push({
                title: "Column `" + col + "` matches `'" + ch + "'` — `prefix` $\\to$ `\"" + prefix + "\"`",
                note: "All strings have `'" + ch + "'` at column `" + col + "`. Append `'" + ch + "'` and advance `col` $\\to " + (col + 1) + "$.",
                activeLine: 10,
                vars: { col, ch, prefix },
                views: [
                    {
                        type: "kv",
                        label: "Column Matched",
                        items: [
                            { label: "Column col", value: col },
                            { label: "Target ch", value: `'${ch}'` },
                            { label: "prefix", value: `"${prefix}"`, accent: true },
                        ],
                    },
                    { type: "grid", label: "Strings Grid", ...buildCharGrid(strs, col, -1, "found", prefix.length) },
                ],
            });
            col += 1;
        }
    },
};
