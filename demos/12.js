const RULES = [
    { val: 1000, sym: "M" },
    { val: 900, sym: "CM" },
    { val: 500, sym: "D" },
    { val: 400, sym: "CD" },
    { val: 100, sym: "C" },
    { val: 90, sym: "XC" },
    { val: 50, sym: "L" },
    { val: 40, sym: "XL" },
    { val: 10, sym: "X" },
    { val: 9, sym: "IX" },
    { val: 5, sym: "V" },
    { val: 4, sym: "IV" },
    { val: 1, sym: "I" },
];

function ruleEntries(activeVal = null) {
    return RULES.map((r) => ({
        key: String(r.val),
        value: r.sym,
        state: r.val === activeVal ? "active" : "default",
    }));
}

export default {
    id: 12,
    title: "12. Integer to Roman — Lookup Table Subtraction",
    subtitle:
        "Iterates descending `values` / `symbols` lookup tables, subtracting `values[i]` and appending `symbols[i]` into `result`.",
    presets: [
        { name: "Example 1", input: { num: 3 } },
        { name: "Subtractive", input: { num: 58 } },
        { name: "Classic", input: { num: 1994 } },
        { name: "Max (3999)", input: { num: 3999 } },
    ],
    fields: [{ key: "num", label: "num (1–3999)", type: "number", min: 1, max: 3999, placeholder: "1994" }],
    code: [
        "const int values[] = {1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1};",
        "const char *symbols[] = {\"M\", \"CM\", \"D\", \"CD\", \"C\", \"XC\", \"L\", \"XL\", \"X\", \"IX\", \"V\", \"IV\", \"I\"};",
        "char *result = calloc(16, sizeof(char)); int pos = 0;",
        "for (int i = 0; i < 13 && num > 0; ++i) {",
        "    while (num >= values[i]) {",
        "        num -= values[i];",
        "        for (int k = 0; symbols[i][k] != '\\0'; ++k) result[pos++] = symbols[i][k];",
        "    }",
        "}",
        "return result;",
    ],
    trace(input) {
        let num = input?.num;
        if (!Number.isInteger(num) || num < 1 || num > 3999) {
            throw new Error("num must be an integer between 1 and 3999.");
        }

        const steps = [];
        const tokens = [];

        steps.push({
            title: "Initialize `result` buffer, `pos = 0`, `num = " + num + "`",
            note: "Scan the `values` / `symbols` lookup tables from `1000` (`M`) down to `1` (`I`).",
            activeLine: 2,
            vars: { num, pos: 0 },
            views: [
                {
                    type: "kv",
                    label: "Conversion State",
                    items: [
                        { label: "Remaining num", value: num },
                        { label: "Output result", value: "\"\"" },
                    ],
                },
                { type: "map", label: "values / symbols", entries: ruleEntries() },
                { type: "queue", label: "result Buffer", frontLabel: "Start", backLabel: "pos", items: [] },
            ],
        });

        for (let i = 0; i < RULES.length && num > 0; i += 1) {
            const rule = RULES[i];
            while (num >= rule.val) {
                const prev = num;
                num -= rule.val;
                tokens.push(rule.sym);
                steps.push({
                    title: "`i = " + i + "`: `num >= values[" + i + "]` (`" + rule.val + "`) — Append `\"" + rule.sym + "\"`",
                    note: "`num` $= " + prev + " - " + rule.val + " = " + num + "$, `result` becomes `\"" + tokens.join("") + "\"`.",
                    activeLine: 6,
                    vars: { i, "values[i]": rule.val, "symbols[i]": rule.sym, num, pos: tokens.join("").length },
                    views: [
                        {
                            type: "kv",
                            label: "Conversion State",
                            items: [
                                { label: "Remaining num", value: num },
                                { label: "Matched Rule", value: `${rule.val} → ${rule.sym}`, accent: true },
                                { label: "Output result", value: `"${tokens.join("")}"` },
                            ],
                        },
                        { type: "map", label: "values / symbols", entries: ruleEntries(rule.val) },
                        {
                            type: "queue",
                            label: "result Buffer",
                            frontLabel: "Start",
                            backLabel: "pos",
                            items: tokens.map((t, idx) => ({
                                value: t,
                                state: idx === tokens.length - 1 ? "found" : "default",
                            })),
                        },
                    ],
                });
            }
        }

        const out = tokens.join("");
        steps.push({
            title: "Return `result = \"" + out + "\"`",
            note: "`num == 0`; final Roman numeral is `\"" + out + "\"`.",
            activeLine: 9,
            vars: { result: out },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Remaining num", value: 0 },
                        { label: "Output result", value: `"${out}"`, accent: true },
                    ],
                },
                {
                    type: "queue",
                    label: "result Buffer",
                    frontLabel: "Start",
                    backLabel: "End",
                    items: tokens.map((t) => ({ value: t, state: "found" })),
                },
            ],
        });

        return steps;
    },
};
