function charItems(str, states = {}) {
    return [...str].map((ch, idx) => ({
        value: ch,
        state: states[idx] || "default",
    }));
}

function rangeStates(start, end, state, base = {}) {
    const out = { ...base };
    for (let i = start; i <= end; i += 1) {
        out[i] = state;
    }
    return out;
}

export default {
    id: 65,
    title: "65. Valid Number — Exponent Split & Grammar Checks",
    subtitle:
        "Splits `s` around a single `'e'`/`'E'` at `expIdx`, then validates the mantissa with `isDecimal` or `isInteger` and the exponent with `isInteger`.",
    presets: [
        { name: "Exponent Decimal", input: { s: "53.5e93" } },
        { name: "Leading Dot", input: { s: "-.1E+4" } },
        { name: "Trailing Dot", input: { s: "3." } },
        { name: "Decimal Exponent (Invalid)", input: { s: "99e2.5" } },
        { name: "Bare Dot (Invalid)", input: { s: "." } },
        { name: "Double Sign (Invalid)", input: { s: "--6" } },
    ],
    fields: [
        { key: "s", label: "s (string, 1 to 24 chars)", type: "text", placeholder: "53.5e93" },
    ],
    code: [
        "bool isNumber(char *s) {",
        "    int expIdx = -1, len = strlen(s);",
        "    for (int i = 0; i < len; ++i) {",
        "        if (s[i] == 'e' || s[i] == 'E') {",
        "            if (expIdx != -1) return false;",
        "            expIdx = i;",
        "        }",
        "    }",
        "    if (expIdx == 0 || expIdx == len - 1) return false;",
        "    if (expIdx == -1) return isDecimal(s) || isInteger(s);",
        "    char *expPart = s + expIdx + 1;",
        "    s[expIdx] = 0;",
        "    return (isDecimal(s) || isInteger(s)) && isInteger(expPart);",
        "}",
    ],
    trace(input) {
        const s = String(input?.s ?? "");
        if (s.length < 1 || s.length > 24) {
            throw new Error("s must contain between 1 and 24 characters.");
        }

        const steps = [];
        const len = s.length;
        let expIdx = -1;

        function checkInteger(sub, label, offset) {
            let i = 0;
            if (sub[i] === "+" || sub[i] === "-") i += 1;
            if (i >= sub.length) {
                steps.push({
                    title: `\`isInteger("${sub}")\` → \`false\``,
                    note: `${label} is empty after optional sign.`,
                    activeLine: expIdx === -1 ? 9 : 12,
                    vars: { part: label, substr: sub, valid: false },
                    views: [
                        {
                            type: "kv",
                            label: "Helper Check: isInteger",
                            items: [
                                { label: "Part", value: label },
                                { label: "Substring", value: `"${sub}"` },
                                { label: "Result", value: "false", accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "s",
                            items: charItems(s, rangeStates(offset, offset + sub.length - 1, "removed")),
                        },
                    ],
                });
                return false;
            }
            for (; i < sub.length; i += 1) {
                const ch = sub[i];
                if (ch < "0" || ch > "9") {
                    steps.push({
                        title: `\`isInteger("${sub}")\` → \`false\``,
                        note: `Invalid non-digit character \`'${ch}'\` at index \`${offset + i}\` in ${label}.`,
                        activeLine: expIdx === -1 ? 9 : 12,
                        vars: { part: label, badChar: ch, index: offset + i, valid: false },
                        views: [
                            {
                                type: "kv",
                                label: "Helper Check: isInteger",
                                items: [
                                    { label: "Part", value: label },
                                    { label: "Bad char", value: `'${ch}'` },
                                    { label: "Result", value: "false", accent: true },
                                ],
                            },
                            {
                                type: "array",
                                label: "s",
                                items: charItems(s, {
                                    ...rangeStates(offset, offset + sub.length - 1, "muted"),
                                    [offset + i]: "removed",
                                }),
                                pointers: [{ index: offset + i, name: "fail", position: "bottom", color: "#dc2626" }],
                            },
                        ],
                    });
                    return false;
                }
            }
            steps.push({
                title: `\`isInteger("${sub}")\` → \`true\``,
                note: `${label} matches \`[+-]?[0-9]+\`.`,
                activeLine: expIdx === -1 ? 9 : 12,
                vars: { part: label, substr: sub, valid: true },
                views: [
                    {
                        type: "kv",
                        label: "Helper Check: isInteger",
                        items: [
                            { label: "Part", value: label },
                            { label: "Substring", value: `"${sub}"` },
                            { label: "Result", value: "true", accent: true },
                        ],
                    },
                    {
                        type: "array",
                        label: "s",
                        items: charItems(s, rangeStates(offset, offset + sub.length - 1, "found")),
                    },
                ],
            });
            return true;
        }

        function checkDecimal(sub, label, offset) {
            let i = 0;
            if (sub[i] === "+" || sub[i] === "-") i += 1;
            let hasDot = false;
            let hasLeftDigit = false;
            let hasRightDigit = false;

            for (; i < sub.length; i += 1) {
                const ch = sub[i];
                if (ch === ".") {
                    if (hasDot) {
                        steps.push({
                            title: `\`isDecimal("${sub}")\` → \`false\` (duplicate dot)`,
                            note: `Second \`'.'\` encountered at index \`${offset + i}\`.`,
                            activeLine: expIdx === -1 ? 9 : 12,
                            vars: { part: label, hasDot, hasLeftDigit, hasRightDigit, valid: false },
                            views: [
                                {
                                    type: "kv",
                                    label: "Helper Check: isDecimal",
                                    items: [
                                        { label: "hasDot", value: "true" },
                                        { label: "hasLeftDigit", value: String(hasLeftDigit) },
                                        { label: "hasRightDigit", value: String(hasRightDigit) },
                                        { label: "Result", value: "false", accent: true },
                                    ],
                                },
                                {
                                    type: "array",
                                    label: "s",
                                    items: charItems(s, {
                                        ...rangeStates(offset, offset + sub.length - 1, "muted"),
                                        [offset + i]: "removed",
                                    }),
                                    pointers: [{ index: offset + i, name: "2nd '.'", position: "bottom", color: "#dc2626" }],
                                },
                            ],
                        });
                        return false;
                    }
                    hasDot = true;
                } else if (ch < "0" || ch > "9") {
                    steps.push({
                        title: `\`isDecimal("${sub}")\` → \`false\` (invalid char)`,
                        note: `Unexpected character \`'${ch}'\` at index \`${offset + i}\`.`,
                        activeLine: expIdx === -1 ? 9 : 12,
                        vars: { part: label, badChar: ch, hasDot, hasLeftDigit, hasRightDigit, valid: false },
                        views: [
                            {
                                type: "kv",
                                label: "Helper Check: isDecimal",
                                items: [
                                    { label: "Bad char", value: `'${ch}'` },
                                    { label: "hasDot", value: String(hasDot) },
                                    { label: "Result", value: "false", accent: true },
                                ],
                            },
                            {
                                type: "array",
                                label: "s",
                                items: charItems(s, {
                                    ...rangeStates(offset, offset + sub.length - 1, "muted"),
                                    [offset + i]: "removed",
                                }),
                                pointers: [{ index: offset + i, name: "fail", position: "bottom", color: "#dc2626" }],
                            },
                        ],
                    });
                    return false;
                } else if (hasDot) {
                    hasRightDigit = true;
                } else {
                    hasLeftDigit = true;
                }
            }

            const ok = (hasLeftDigit && hasDot) || (!hasLeftDigit && hasDot && hasRightDigit);
            steps.push({
                title: `\`isDecimal("${sub}")\` → \`${ok}\``,
                note: ok
                    ? `Flags: \`hasDot=${hasDot}\`, \`hasLeftDigit=${hasLeftDigit}\`, \`hasRightDigit=${hasRightDigit}\`.`
                    : `Missing required dot or digit: \`hasDot=${hasDot}\`, \`hasLeftDigit=${hasLeftDigit}\`, \`hasRightDigit=${hasRightDigit}\`.`,
                activeLine: expIdx === -1 ? 9 : 12,
                vars: { part: label, hasDot, hasLeftDigit, hasRightDigit, valid: ok },
                views: [
                    {
                        type: "kv",
                        label: "Helper Check: isDecimal",
                        items: [
                            { label: "hasDot", value: String(hasDot) },
                            { label: "hasLeftDigit", value: String(hasLeftDigit) },
                            { label: "hasRightDigit", value: String(hasRightDigit) },
                            { label: "Result", value: String(ok), accent: true },
                        ],
                    },
                    {
                        type: "array",
                        label: "s",
                        items: charItems(s, rangeStates(offset, offset + sub.length - 1, ok ? "found" : "removed")),
                    },
                ],
            });
            return ok;
        }

        steps.push({
            title: "Scan for Exponent Marker (`'e'` or `'E'`)",
            note: `Scanning \`"${s}"\` (length \`${len}\`) with \`expIdx = -1\`.`,
            activeLine: 1,
            vars: { expIdx: -1, len },
            views: [
                {
                    type: "kv",
                    label: "Execution State",
                    items: [
                        { label: "Phase", value: "Scan" },
                        { label: "expIdx", value: -1 },
                        { label: "len", value: len },
                    ],
                },
                { type: "array", label: "s", items: charItems(s) },
            ],
        });

        for (let i = 0; i < len; i += 1) {
            if (s[i] === "e" || s[i] === "E") {
                if (expIdx !== -1) {
                    steps.push({
                        title: `Reject — Duplicate Exponent at Index \`${i}\``,
                        note: `Already found exponent marker at \`expIdx = ${expIdx}\`. Second \`'${s[i]}'\` is invalid.`,
                        activeLine: 4,
                        vars: { expIdx, i, result: false },
                        views: [
                            {
                                type: "kv",
                                label: "Final Result",
                                items: [
                                    { label: "1st expIdx", value: expIdx },
                                    { label: "2nd expIdx", value: i },
                                    { label: "Valid?", value: "false", accent: true },
                                ],
                            },
                            {
                                type: "array",
                                label: "s",
                                items: charItems(s, { [expIdx]: "highlight", [i]: "removed" }),
                                pointers: [
                                    { index: expIdx, name: "expIdx", position: "top", color: "#b45309" },
                                    { index: i, name: "dup", position: "bottom", color: "#dc2626" },
                                ],
                            },
                        ],
                    });
                    return steps;
                }
                expIdx = i;
                steps.push({
                    title: `Found Exponent Marker \`'${s[i]}'\` at \`expIdx = ${i}\``,
                    note: `Recorded \`expIdx = ${i}\`. Continuing scan to ensure no second exponent appears.`,
                    activeLine: 5,
                    vars: { i, expIdx, char: s[i] },
                    views: [
                        {
                            type: "kv",
                            label: "Execution State",
                            items: [
                                { label: "Phase", value: "Found 'e'/'E'" },
                                { label: "expIdx", value: expIdx, accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "s",
                            items: charItems(s, { [expIdx]: "active" }),
                            pointers: [{ index: expIdx, name: "expIdx", position: "top", color: "#2563eb" }],
                        },
                    ],
                });
            }
        }

        if (expIdx === 0 || expIdx === len - 1) {
            steps.push({
                title: "Reject — Exponent at Boundary",
                note: `\`expIdx = ${expIdx}\` leaves either the mantissa or the exponent empty.`,
                activeLine: 8,
                vars: { expIdx, len, result: false },
                views: [
                    {
                        type: "kv",
                        label: "Final Result",
                        items: [
                            { label: "expIdx", value: expIdx },
                            { label: "len", value: len },
                            { label: "Valid?", value: "false", accent: true },
                        ],
                    },
                    {
                        type: "array",
                        label: "s",
                        items: charItems(s, { [expIdx]: "removed" }),
                        pointers: [{ index: expIdx, name: "expIdx", position: "top", color: "#dc2626" }],
                    },
                ],
            });
            return steps;
        }

        if (expIdx === -1) {
            const decOk = checkDecimal(s, "mantissa", 0);
            const result = decOk ? true : checkInteger(s, "mantissa", 0);
            steps.push({
                title: `Final Answer: \`${result}\``,
                note: `No exponent present; \`isDecimal(s) || isInteger(s)\` evaluated to \`${result}\`.`,
                activeLine: 9,
                vars: { expIdx, result },
                views: [
                    {
                        type: "kv",
                        label: "Final Result",
                        items: [
                            { label: "s", value: `"${s}"` },
                            { label: "Valid?", value: String(result), accent: true },
                        ],
                    },
                    {
                        type: "array",
                        label: "s",
                        items: charItems(s, rangeStates(0, len - 1, result ? "found" : "removed")),
                    },
                ],
            });
            return steps;
        }

        const mantissa = s.slice(0, expIdx);
        const expPart = s.slice(expIdx + 1);
        steps.push({
            title: `Split at \`expIdx = ${expIdx}\``,
            note: `Replaces \`s[${expIdx}]\` with \`'\\0'\` so mantissa is \`"${mantissa}"\` and \`expPart\` is \`"${expPart}"\`.`,
            activeLine: 11,
            vars: { mantissa, expPart, expIdx },
            views: [
                {
                    type: "kv",
                    label: "Execution State",
                    items: [
                        { label: "mantissa", value: `"${mantissa}"` },
                        { label: "expPart", value: `"${expPart}"` },
                        { label: "s[expIdx]", value: "'\\0'" },
                    ],
                },
                {
                    type: "array",
                    label: "s (split in place)",
                    items: charItems(s, {
                        ...rangeStates(0, expIdx - 1, "active"),
                        [expIdx]: "muted",
                        ...rangeStates(expIdx + 1, len - 1, "highlight"),
                    }),
                    pointers: [
                        { index: expIdx, name: "\\0", position: "top", color: "#64748b" },
                        { index: expIdx + 1, name: "expPart", position: "bottom", color: "#b45309" },
                    ],
                },
            ],
        });

        const mantissaOk = checkDecimal(mantissa, "mantissa", 0) || checkInteger(mantissa, "mantissa", 0);
        const expOk = mantissaOk ? checkInteger(expPart, "expPart", expIdx + 1) : false;
        const result = mantissaOk && expOk;

        steps.push({
            title: `Final Answer: \`${result}\``,
            note: `Mantissa valid: \`${mantissaOk}\`; exponent valid: \`${mantissaOk ? expOk : "skipped (short-circuit)"}\`.`,
            activeLine: 12,
            vars: { mantissaOk, expOk, result },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "mantissa", value: `"${mantissa}" (${mantissaOk})` },
                        { label: "expPart", value: `"${expPart}" (${mantissaOk ? expOk : "skipped"})` },
                        { label: "Valid?", value: String(result), accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "s",
                    items: charItems(s, {
                        ...rangeStates(0, expIdx - 1, mantissaOk ? "found" : "removed"),
                        [expIdx]: "muted",
                        ...rangeStates(expIdx + 1, len - 1, !mantissaOk ? "muted" : expOk ? "found" : "removed"),
                    }),
                },
            ],
        });

        return steps;
    },
};
