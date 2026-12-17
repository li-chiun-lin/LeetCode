const INT_MAX = 2147483647;
const INT_MIN = -2147483648;

function buildAtoiChars(chars, statesByIdx, curIdx) {
    return chars.map((ch, idx) => ({
        value: ch === " " ? "␣" : ch,
        state: statesByIdx[idx] || (idx === curIdx ? "active" : "default"),
    }));
}

export default {
    id: 8,
    title: "8. String to Integer (atoi) — State-Machine Scan",
    subtitle:
        "Scans `s` left to right tracking `sign`, `reading`, and `value`, clamping early on 32-bit overflow (`INT_MAX` / `INT_MIN`).",
    presets: [
        { name: "Spaces & Sign", input: { s: "   -42" } },
        { name: "Trailing Words", input: { s: "4193 with words" } },
        { name: "Clamp INT_MIN", input: { s: "-91283472332" } },
        { name: "Invalid Prefix", input: { s: "words and 987" } },
    ],
    fields: [{ key: "s", label: "s (string)", type: "text", placeholder: "   -42" }],
    code: [
        "int len = strlen(s), sign = 1, value = 0; bool reading = false;",
        "for (int i = 0; i < len; ++i) {",
        "    if (s[i] >= '0' && s[i] <= '9') {",
        "        if (value > (INT_MAX - (s[i] - '0')) / 10)",
        "            return sign == 1 ? INT_MAX : INT_MIN;",
        "        value = (value * 10) + (s[i] - '0');",
        "        reading = true;",
        "    } else if (s[i] == '-') {",
        "        if (reading) return value * sign;",
        "        sign = -1; reading = true;",
        "    } else if (s[i] == '+') {",
        "        if (reading) return value * sign;",
        "        reading = true;",
        "    } else if (s[i] == ' ') {",
        "        if (reading) return value * sign;",
        "    } else return value * sign;",
        "}",
        "return value * sign;",
    ],
    trace(input) {
        const s = input?.s;
        if (typeof s !== "string") {
            throw new Error("s must be a string.");
        }
        if (s.length > 30) {
            throw new Error("Please enter at most 30 characters for s.");
        }

        const chars = [...s];
        const charStates = {};
        const steps = [];
        let sign = 1;
        let value = 0;
        let reading = false;

        steps.push({
            title: "Initialize `sign = 1`, `value = 0`, `reading = false`",
            note: "Scan characters left to right (`' '` shown as `␣`).",
            activeLine: 0,
            vars: { sign, value, reading: String(reading) },
            views: [
                {
                    type: "kv",
                    label: "Parser State",
                    items: [
                        { label: "sign", value: 1 },
                        { label: "reading", value: "false" },
                        { label: "value", value: 0 },
                    ],
                },
                {
                    type: "array",
                    label: "s",
                    items: buildAtoiChars(chars, charStates, -1),
                },
            ],
        });

        for (let i = 0; i < chars.length; i += 1) {
            const ch = chars[i];
            if (ch >= "0" && ch <= "9") {
                const d = Number(ch);
                const threshold = Math.floor((INT_MAX - d) / 10);
                if (value > threshold) {
                    charStates[i] = "removed";
                    const clamped = sign === 1 ? INT_MAX : INT_MIN;
                    steps.push({
                        title: "Overflow at `s[" + i + "] = '" + ch + "'` — Clamp to `" + clamped + "`",
                        note: "`value = " + value + " > (INT_MAX - " + d + ") / 10 = " + threshold + "`. Clamp and return `" + clamped + "`.",
                        activeLine: 4,
                        vars: { i, digit: d, value, threshold, result: clamped },
                        views: [
                            {
                                type: "kv",
                                label: "Overflow Clamped",
                                items: [
                                    { label: "sign", value: sign },
                                    { label: "value", value },
                                    { label: "Result", value: clamped, accent: true },
                                ],
                            },
                            {
                                type: "array",
                                label: "s",
                                items: buildAtoiChars(chars, charStates, i),
                                pointers: [{ index: i, name: "i", position: "top" }],
                            },
                        ],
                    });
                    return steps;
                }

                value = value * 10 + d;
                reading = true;
                charStates[i] = "found";
                steps.push({
                    title: "`i = " + i + "`: Digit `'" + ch + "'` $\\to$ `value = " + value + "`",
                    note: "Append digit $" + d + "$: `value = " + value + "`, set `reading = true`.",
                    activeLine: 5,
                    vars: { i, digit: d, value, sign, reading: "true" },
                    views: [
                        {
                            type: "kv",
                            label: "Parser State",
                            items: [
                                { label: "sign", value: sign },
                                { label: "reading", value: "true" },
                                { label: "value", value, accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "s",
                            items: buildAtoiChars(chars, charStates, i),
                            pointers: [{ index: i, name: "i", position: "top" }],
                        },
                    ],
                });
            } else if (ch === "-") {
                if (reading) {
                    charStates[i] = "removed";
                    const res = value * sign;
                    steps.push({
                        title: "`i = " + i + "`: Unexpected `'-'` while `reading = true` — Return `" + res + "`",
                        note: "Sign after reading started stops parsing and returns `value * sign = " + res + "`.",
                        activeLine: 8,
                        vars: { i, sign, value, result: res },
                        views: [
                            {
                                type: "kv",
                                label: "Stopped",
                                items: [
                                    { label: "sign", value: sign },
                                    { label: "value", value },
                                    { label: "Result", value: res, accent: true },
                                ],
                            },
                            {
                                type: "array",
                                label: "s",
                                items: buildAtoiChars(chars, charStates, i),
                                pointers: [{ index: i, name: "i", position: "top" }],
                            },
                        ],
                    });
                    return steps;
                }
                sign = -1;
                reading = true;
                charStates[i] = "highlight";
                steps.push({
                    title: "`i = " + i + "`: Read `'-'` — Set `sign = -1`, `reading = true`",
                    note: "Leading minus sign sets `sign = -1` and begins reading.",
                    activeLine: 9,
                    vars: { i, sign, value, reading: "true" },
                    views: [
                        {
                            type: "kv",
                            label: "Parser State",
                            items: [
                                { label: "sign", value: -1, accent: true },
                                { label: "reading", value: "true" },
                                { label: "value", value },
                            ],
                        },
                        {
                            type: "array",
                            label: "s",
                            items: buildAtoiChars(chars, charStates, i),
                            pointers: [{ index: i, name: "i", position: "top" }],
                        },
                    ],
                });
            } else if (ch === "+") {
                if (reading) {
                    charStates[i] = "removed";
                    const res = value * sign;
                    steps.push({
                        title: "`i = " + i + "`: Unexpected `'+'` while `reading = true` — Return `" + res + "`",
                        note: "Sign after reading started stops parsing and returns `" + res + "`.",
                        activeLine: 11,
                        vars: { i, sign, value, result: res },
                        views: [
                            {
                                type: "kv",
                                label: "Stopped",
                                items: [
                                    { label: "sign", value: sign },
                                    { label: "value", value },
                                    { label: "Result", value: res, accent: true },
                                ],
                            },
                            {
                                type: "array",
                                label: "s",
                                items: buildAtoiChars(chars, charStates, i),
                                pointers: [{ index: i, name: "i", position: "top" }],
                            },
                        ],
                    });
                    return steps;
                }
                reading = true;
                charStates[i] = "highlight";
                steps.push({
                    title: "`i = " + i + "`: Read `'+'` — Set `reading = true`",
                    note: "Leading plus sign keeps `sign = 1` and begins reading.",
                    activeLine: 12,
                    vars: { i, sign, value, reading: "true" },
                    views: [
                        {
                            type: "kv",
                            label: "Parser State",
                            items: [
                                { label: "sign", value: 1 },
                                { label: "reading", value: "true", accent: true },
                                { label: "value", value },
                            ],
                        },
                        {
                            type: "array",
                            label: "s",
                            items: buildAtoiChars(chars, charStates, i),
                            pointers: [{ index: i, name: "i", position: "top" }],
                        },
                    ],
                });
            } else if (ch === " ") {
                if (reading) {
                    charStates[i] = "removed";
                    const res = value * sign;
                    steps.push({
                        title: "`i = " + i + "`: Space after reading — Stop & return `" + res + "`",
                        note: "Whitespace encountered after `reading = true` ends parsing.",
                        activeLine: 14,
                        vars: { i, sign, value, result: res },
                        views: [
                            {
                                type: "kv",
                                label: "Stopped",
                                items: [
                                    { label: "sign", value: sign },
                                    { label: "value", value },
                                    { label: "Result", value: res, accent: true },
                                ],
                            },
                            {
                                type: "array",
                                label: "s",
                                items: buildAtoiChars(chars, charStates, i),
                                pointers: [{ index: i, name: "i", position: "top" }],
                            },
                        ],
                    });
                    return steps;
                }
                charStates[i] = "muted";
                steps.push({
                    title: "`i = " + i + "`: Ignore leading space `␣`",
                    note: "Since `reading` is still `false`, skip leading `' '`.",
                    activeLine: 13,
                    vars: { i, sign, value, reading: "false" },
                    views: [
                        {
                            type: "kv",
                            label: "Parser State",
                            items: [
                                { label: "sign", value: sign },
                                { label: "reading", value: "false" },
                                { label: "value", value },
                            ],
                        },
                        {
                            type: "array",
                            label: "s",
                            items: buildAtoiChars(chars, charStates, i),
                            pointers: [{ index: i, name: "i", position: "top" }],
                        },
                    ],
                });
            } else {
                charStates[i] = "removed";
                const res = value * sign;
                steps.push({
                    title: "`i = " + i + "`: Non-digit `'" + ch + "'` — Return `" + res + "`",
                    note: "Stop scanning at non-digit character `'" + ch + "'` and return `value * sign = " + res + "`.",
                    activeLine: 15,
                    vars: { i, char: ch, sign, value, result: res },
                    views: [
                        {
                            type: "kv",
                            label: "Stopped",
                            items: [
                                { label: "sign", value: sign },
                                { label: "value", value },
                                { label: "Result", value: res, accent: true },
                            ],
                        },
                        {
                            type: "array",
                            label: "s",
                            items: buildAtoiChars(chars, charStates, i),
                            pointers: [{ index: i, name: "i", position: "top" }],
                        },
                    ],
                });
                return steps;
            }
        }

        const result = value * sign;
        steps.push({
            title: "End of string — Return `value * sign = " + result + "`",
            note: "Finished scanning `s`; return $" + value + " \\times " + sign + " = " + result + "$.",
            activeLine: 17,
            vars: { sign, value, result },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "sign", value: sign },
                        { label: "value", value },
                        { label: "Result", value: result, accent: true },
                    ],
                },
                { type: "array", label: "s", items: buildAtoiChars(chars, charStates, -1) },
            ],
        });

        return steps;
    },
};
