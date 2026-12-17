const ROMAN_VAL = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };

function buildRomanItems(chars, curIdx, isSub = false, finalMode = false) {
    return chars.map((ch, idx) => {
        if (finalMode) return { value: ch, state: "found" };
        if (idx === curIdx) return { value: ch, state: isSub ? "highlight" : "active" };
        if (isSub && idx === curIdx - 1) return { value: ch, state: "highlight" };
        if (idx < curIdx) return { value: ch, state: "muted" };
        return { value: ch, state: "default" };
    });
}

export default {
    id: 13,
    title: "13. Roman to Integer — Subtractive Correction Scan",
    subtitle:
        "Guards empty input, adds `cur = toDigit(s[i])` to `total`, and subtracts `2 * prev` whenever `prev < cur`.",
    presets: [
        { name: "Simple", input: { s: "III" } },
        { name: "Mixed", input: { s: "LVIII" } },
        { name: "Subtractive", input: { s: "MCMXCIV" } },
        { name: "Empty", input: { s: "" } },
    ],
    fields: [{ key: "s", label: "s (Roman numeral)", type: "text", placeholder: "MCMXCIV" }],
    code: [
        "if (s.empty()) return 0;",
        "int prev = toDigit(s[0]), total = prev, cur = 0;",
        "for (int i = 1; i < len; ++i) {",
        "    cur = toDigit(s[i]);",
        "    total += cur;",
        "    if (prev < cur)",
        "        total = total - prev - prev;",
        "    prev = cur;",
        "}",
        "return total;",
    ],
    trace(input) {
        const raw = input?.s;
        if (typeof raw !== "string" || raw.length > 20) {
            throw new Error("s must be a string of at most 20 characters.");
        }
        const s = raw.toUpperCase();
        const chars = [...s];
        if (!chars.every((ch) => ch in ROMAN_VAL)) {
            throw new Error("s may only contain Roman characters I, V, X, L, C, D, M.");
        }

        const steps = [];
        if (chars.length === 0) {
            steps.push({
                title: "Empty input `s.empty()` — Return `0`",
                note: "Empty string guard returns `0` immediately.",
                activeLine: 0,
                vars: { total: 0 },
                views: [
                    {
                        type: "kv",
                        label: "Final Result",
                        items: [{ label: "total", value: 0, accent: true }],
                    },
                ],
            });
            return steps;
        }

        let prev = ROMAN_VAL[chars[0]];
        let total = prev;

        steps.push({
            title: "Init `prev = toDigit('" + chars[0] + "') = " + prev + "`, `total = " + total + "`",
            note: "Seed `total` with the first symbol `'" + chars[0] + "'` ($" + prev + "$).",
            activeLine: 1,
            vars: { prev, total },
            views: [
                {
                    type: "kv",
                    label: "Scan State",
                    items: [
                        { label: "prev", value: prev },
                        { label: "cur", value: "—" },
                        { label: "total", value: total, accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "s",
                    items: buildRomanItems(chars, 0),
                    pointers: [{ index: 0, name: "i = 0", position: "top" }],
                },
            ],
        });

        for (let i = 1; i < chars.length; i += 1) {
            const cur = ROMAN_VAL[chars[i]];
            total += cur;
            const isSub = prev < cur;
            if (isSub) {
                total = total - prev - prev;
            }

            const note = isSub
                ? "`prev` $= " + prev + " <$ `cur` $= " + cur + "$ (subtractive pair `'" + chars[i - 1] + chars[i] + "'`): add $" + cur + "$ then subtract $2 \\times " + prev + "$ $\\to$ `total = " + total + "`."
                : "`prev` $= " + prev + " \\ge$ `cur` $= " + cur + "$: simply add $" + cur + "$ $\\to$ `total = " + total + "`.";

            steps.push({
                title: "`i = " + i + "`: `'" + chars[i] + "'` (" + cur + ") $\\to$ `total = " + total + "`",
                note,
                activeLine: isSub ? 6 : 4,
                vars: { i, char: chars[i], prev, cur, total },
                views: [
                    {
                        type: "kv",
                        label: "Scan State",
                        items: [
                            { label: "prev", value: prev },
                            { label: "cur", value: cur },
                            { label: "Adjustment", value: isSub ? `+${cur} - 2×${prev}` : `+${cur}` },
                            { label: "total", value: total, accent: true },
                        ],
                    },
                    {
                        type: "array",
                        label: "s",
                        items: buildRomanItems(chars, i, isSub),
                        pointers: [{ index: i, name: "i", position: "top" }],
                    },
                ],
            });
            prev = cur;
        }

        steps.push({
            title: "Return `total = " + total + "`",
            note: "All characters processed; `\"" + s + "\"` evaluates to `" + total + "`.",
            activeLine: 9,
            vars: { total },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Roman", value: s },
                        { label: "total", value: total, accent: true },
                    ],
                },
                { type: "array", label: "s", items: buildRomanItems(chars, -1, false, true) },
            ],
        });

        return steps;
    },
};
