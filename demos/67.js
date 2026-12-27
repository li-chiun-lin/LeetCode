function strItems(str, states = {}) {
    return [...str].map((ch, idx) => ({
        value: ch,
        state: states[idx] || "default",
    }));
}

export default {
    id: 67,
    title: "67. Add Binary — Two-Pointer Bitwise Addition",
    subtitle:
        "Adds `a[i]` and `b[j]` from right to left across three `while` loops, tracks `carry` and `bitSum`, and reverses `result` at the end.",
    presets: [
        { name: "Example 1 (11 + 1)", input: { a: "11", b: "1" } },
        { name: "Example 2 (1010 + 1011)", input: { a: "1010", b: "1011" } },
        { name: "Carry Chain (1111 + 1)", input: { a: "1111", b: "1" } },
        { name: "Unequal Length", input: { a: "100", b: "101010" } },
    ],
    fields: [
        { key: "a", label: "a (binary string)", type: "text", placeholder: "1010" },
        { key: "b", label: "b (binary string)", type: "text", placeholder: "1011" },
    ],
    code: [
        "string addBinary(string a, string b) {",
        "    int carry = 0, bitSum = 0;",
        "    int i = a.size() - 1, j = b.size() - 1;",
        "    string result = \"\";",
        "    while (i >= 0 && j >= 0) {",
        "        bitSum = a[i--] - '0' + b[j--] - '0' + carry;",
        "        carry = bitSum / 2; bitSum %= 2;",
        "        result.push_back(bitSum + '0');",
        "    }",
        "    while (i >= 0) {",
        "        bitSum = a[i--] - '0' + carry;",
        "        carry = bitSum / 2; bitSum %= 2;",
        "        result.push_back(bitSum + '0');",
        "    }",
        "    while (j >= 0) {",
        "        bitSum = b[j--] - '0' + carry;",
        "        carry = bitSum / 2; bitSum %= 2;",
        "        result.push_back(bitSum + '0');",
        "    }",
        "    if (carry) result.push_back(carry + '0');",
        "    reverse(result.begin(), result.end());",
        "    return result;",
        "}",
    ],
    trace(input) {
        const a = String(input?.a ?? "").trim();
        const b = String(input?.b ?? "").trim();

        if (!a || !/^[01]+$/.test(a) || a.length > 20) {
            throw new Error("a must be a non-empty binary string (only '0' and '1', max length 20).");
        }
        if (!b || !/^[01]+$/.test(b) || b.length > 20) {
            throw new Error("b must be a non-empty binary string (only '0' and '1', max length 20).");
        }

        const steps = [];
        let carry = 0;
        let bitSum = 0;
        let i = a.length - 1;
        let j = b.length - 1;
        let result = "";

        steps.push({
            title: "Initialize Pointers `i`, `j` at Ends of `a` and `b`",
            note: `\`i = ${i}\`, \`j = ${j}\`, \`carry = 0\`. Bits will be pushed least-significant first and reversed at the end.`,
            activeLine: 2,
            vars: { i, j, carry, result: "\"\"" },
            views: [
                {
                    type: "kv",
                    label: "Execution State",
                    items: [
                        { label: "Phase", value: "Init" },
                        { label: "i", value: i },
                        { label: "j", value: j },
                        { label: "carry", value: carry },
                    ],
                },
                {
                    type: "array",
                    label: "a",
                    items: strItems(a, { [i]: "active" }),
                    pointers: [{ index: i, name: "i", position: "top", color: "#2563eb" }],
                },
                {
                    type: "array",
                    label: "b",
                    items: strItems(b, { [j]: "active" }),
                    pointers: [{ index: j, name: "j", position: "top", color: "#0f766e" }],
                },
            ],
        });

        function recordBit(phase, activeLine, curI, curJ, expr, prevCarry, outBit) {
            const resStates = {};
            if (result.length > 0) resStates[result.length - 1] = "active";
            steps.push({
                title: `${phase}: \`${expr} = ${outBit + carry * 2}\` → push \`'${outBit}'\`, carry \`${carry}\``,
                note: `Computed \`bitSum = ${outBit + carry * 2}\`, pushed \`'${outBit}'\` to \`result\`, updated \`carry = ${carry}\`.`,
                activeLine,
                vars: { i: curI - 1, j: curJ - 1, bitSum: outBit, carry, result },
                views: [
                    {
                        type: "kv",
                        label: "Execution State",
                        items: [
                            { label: "Loop", value: phase },
                            { label: "Sum", value: expr },
                            { label: "Pushed bit", value: outBit, accent: true },
                            { label: "carry", value: carry },
                        ],
                    },
                    {
                        type: "array",
                        label: "a",
                        items: strItems(a, curI >= 0 ? { [curI]: "active" } : {}),
                        pointers: curI >= 0 ? [{ index: curI, name: "i", position: "top", color: "#2563eb" }] : [],
                    },
                    {
                        type: "array",
                        label: "b",
                        items: strItems(b, curJ >= 0 ? { [curJ]: "active" } : {}),
                        pointers: curJ >= 0 ? [{ index: curJ, name: "j", position: "top", color: "#0f766e" }] : [],
                    },
                    {
                        type: "array",
                        label: "result (reversed order while building)",
                        items: strItems(result, resStates),
                    },
                ],
            });
        }

        while (i >= 0 && j >= 0) {
            const curI = i;
            const curJ = j;
            const ba = Number(a[i]);
            const bb = Number(b[j]);
            const prevCarry = carry;
            bitSum = ba + bb + carry;
            carry = Math.trunc(bitSum / 2);
            const outBit = bitSum % 2;
            result += String(outBit);
            i -= 1;
            j -= 1;
            recordBit("Both", 7, curI, curJ, `${ba} + ${bb} + ${prevCarry}`, prevCarry, outBit);
        }

        while (i >= 0) {
            const curI = i;
            const ba = Number(a[i]);
            const prevCarry = carry;
            bitSum = ba + carry;
            carry = Math.trunc(bitSum / 2);
            const outBit = bitSum % 2;
            result += String(outBit);
            i -= 1;
            recordBit("Drain a", 12, curI, -1, `${ba} + ${prevCarry}`, prevCarry, outBit);
        }

        while (j >= 0) {
            const curJ = j;
            const bb = Number(b[j]);
            const prevCarry = carry;
            bitSum = bb + carry;
            carry = Math.trunc(bitSum / 2);
            const outBit = bitSum % 2;
            result += String(outBit);
            j -= 1;
            recordBit("Drain b", 17, -1, curJ, `${bb} + ${prevCarry}`, prevCarry, outBit);
        }

        if (carry) {
            result += String(carry);
            steps.push({
                title: `Push Final Carry \`'${carry}'\``,
                note: `Both strings exhausted with \`carry = ${carry}\`, so append \`'${carry}'\` as the most significant bit.`,
                activeLine: 19,
                vars: { carry, result },
                views: [
                    {
                        type: "kv",
                        label: "Execution State",
                        items: [
                            { label: "Phase", value: "Final carry" },
                            { label: "carry", value: carry, accent: true },
                            { label: "result (before reverse)", value: result },
                        ],
                    },
                    {
                        type: "array",
                        label: "result (before reverse)",
                        items: strItems(result, { [result.length - 1]: "highlight" }),
                    },
                ],
            });
        }

        const reversed = [...result].reverse().join("");
        const doneStates = {};
        for (let k = 0; k < reversed.length; k += 1) doneStates[k] = "found";

        steps.push({
            title: `Reverse and Return \`"${reversed}"\``,
            note: `Reversing \`"${result}"\` produces \`"${reversed}"\`.`,
            activeLine: 20,
            vars: { beforeReverse: result, result: reversed },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "a + b", value: `${a} + ${b}` },
                        { label: "Before reverse", value: result },
                        { label: "Output", value: reversed, accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "Final Binary Sum",
                    items: strItems(reversed, doneStates),
                },
            ],
        });

        return steps;
    },
};
