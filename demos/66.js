function buildArray(arr, states = {}) {
    return arr.map((val, idx) => ({
        value: val,
        state: states[idx] || "default",
    }));
}

export default {
    id: 66,
    title: "66. Plus One — Right-to-Left Carry Propagation",
    subtitle:
        "Allocates `result` of size `digitsSize + 1`, seeds `carry = 1`, propagates from right to left, and shifts right only if a final `carry` remains.",
    presets: [
        { name: "Example 1 ([1,2,3])", input: { digits: [1, 2, 3] } },
        { name: "Partial Carry ([1,9,9])", input: { digits: [1, 9, 9] } },
        { name: "All Nines ([9,9,9])", input: { digits: [9, 9, 9] } },
        { name: "Single Nine ([9])", input: { digits: [9] } },
    ],
    fields: [
        {
            key: "digits",
            label: "digits (comma-separated 0..9)",
            type: "array",
            placeholder: "1, 2, 3",
        },
    ],
    code: [
        "int* plusOne(int* digits, int digitsSize, int* returnSize) {",
        "    const int size = (digitsSize + 1) * sizeof(int);",
        "    int *result = malloc(size);",
        "    memset(result, 0, size);",
        "    *returnSize = digitsSize;",
        "    int carry = 1;",
        "    for (int i = digitsSize - 1; i >= 0; --i) {",
        "        result[i] += digits[i] + carry;",
        "        carry = result[i] / 10;",
        "        result[i] %= 10;",
        "    }",
        "    if (carry != 0) {",
        "        for (int j = digitsSize; j > 0; --j)",
        "            result[j] = result[j - 1];",
        "        result[0] = carry;",
        "        ++(*returnSize);",
        "    }",
        "    return result;",
        "}",
    ],
    trace(input) {
        const digits = input?.digits;
        if (!Array.isArray(digits) || digits.length < 1 || digits.length > 18) {
            throw new Error("digits must contain between 1 and 18 single digits (0 to 9).");
        }
        if (!digits.every((d) => Number.isInteger(d) && d >= 0 && d <= 9)) {
            throw new Error("Every element in digits must be an integer between 0 and 9.");
        }

        const n = digits.length;
        const result = Array(n + 1).fill(0);
        let returnSize = n;
        let carry = 1;
        const steps = [];

        steps.push({
            title: "Allocate Zero-Initialized `result` & Seed `carry = 1`",
            note: `Reserved \`${n + 1}\` slots in \`result\` (one extra slot for potential overflow) and initialized \`carry = 1\`.`,
            activeLine: 5,
            vars: { digitsSize: n, returnSize, carry },
            views: [
                {
                    type: "kv",
                    label: "Execution State",
                    items: [
                        { label: "Phase", value: "Init" },
                        { label: "digitsSize", value: n },
                        { label: "returnSize", value: returnSize },
                        { label: "carry", value: carry, accent: true },
                    ],
                },
                { type: "array", label: "digits", items: buildArray(digits) },
                {
                    type: "array",
                    label: "result (extra slot at end)",
                    items: buildArray(result, { [n]: "muted" }),
                },
            ],
        });

        for (let i = n - 1; i >= 0; i -= 1) {
            const rawSum = result[i] + digits[i] + carry;
            const prevCarry = carry;
            carry = Math.trunc(rawSum / 10);
            result[i] = rawSum % 10;

            steps.push({
                title: `Index \`i = ${i}\`: \`${digits[i]} + ${prevCarry} = ${rawSum}\` → digit \`${result[i]}\`, carry \`${carry}\``,
                note: `Stores \`${rawSum} % 10 = ${result[i]}\` into \`result[${i}]\` and propagates \`carry = ${rawSum} / 10 = ${carry}\`.`,
                activeLine: 9,
                vars: { i, "digits[i]": digits[i], rawSum, "result[i]": result[i], carry },
                views: [
                    {
                        type: "kv",
                        label: "Execution State",
                        items: [
                            { label: "i", value: i },
                            { label: "digits[i] + carry", value: `${digits[i]} + ${prevCarry} = ${rawSum}` },
                            { label: "result[i]", value: result[i], accent: true },
                            { label: "new carry", value: carry },
                        ],
                    },
                    {
                        type: "array",
                        label: "digits",
                        items: buildArray(digits, { [i]: "highlight" }),
                        pointers: [{ index: i, name: "i", position: "top", color: "#b45309" }],
                    },
                    {
                        type: "array",
                        label: "result",
                        items: buildArray(result, { [i]: "active", [n]: "muted" }),
                        pointers: [{ index: i, name: "i", position: "bottom", color: "#2563eb" }],
                    },
                ],
            });
        }

        if (carry !== 0) {
            for (let j = n; j > 0; j -= 1) {
                result[j] = result[j - 1];
            }
            steps.push({
                title: "Overflow Carry — Shift `result` Right by 1",
                note: `\`carry = ${carry}\` remains after index \`0\`, so all digits shift right into indices \`1..${n}\`.`,
                activeLine: 13,
                vars: { carry, returnSize },
                views: [
                    {
                        type: "kv",
                        label: "Execution State",
                        items: [
                            { label: "Phase", value: "Shift right" },
                            { label: "carry", value: carry, accent: true },
                            { label: "returnSize", value: returnSize },
                        ],
                    },
                    {
                        type: "array",
                        label: "result (after shift, index 0 ready)",
                        items: buildArray(result, { 0: "highlight" }),
                        pointers: [{ index: 0, name: "insert", position: "top", color: "#b45309" }],
                    },
                ],
            });

            result[0] = carry;
            returnSize += 1;
            steps.push({
                title: `Place \`result[0] = ${carry}\` and Increment \`returnSize\``,
                note: `Writes the leading carry \`${carry}\` and sets \`*returnSize = ${returnSize}\`.`,
                activeLine: 15,
                vars: { "result[0]": result[0], returnSize },
                views: [
                    {
                        type: "kv",
                        label: "Execution State",
                        items: [
                            { label: "Phase", value: "Write carry" },
                            { label: "result[0]", value: result[0], accent: true },
                            { label: "returnSize", value: returnSize },
                        ],
                    },
                    {
                        type: "array",
                        label: "result",
                        items: buildArray(result, { 0: "found" }),
                        pointers: [{ index: 0, name: "carry", position: "top", color: "#0f766e" }],
                    },
                ],
            });
        }

        const out = result.slice(0, returnSize);
        const doneStates = {};
        for (let k = 0; k < returnSize; k += 1) doneStates[k] = "found";

        steps.push({
            title: `Return \`[${out.join(", ")}]\``,
            note: `\`[${digits.join(", ")}] + 1 = [${out.join(", ")}]\` (\`returnSize = ${returnSize}\`).`,
            activeLine: 17,
            vars: { result: `[${out.join(", ")}]`, returnSize },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "Input", value: `[${digits.join(", ")}]` },
                        { label: "returnSize", value: returnSize },
                        { label: "Output", value: `[${out.join(", ")}]`, accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "Returned Array",
                    items: buildArray(out, doneStates),
                },
            ],
        });

        return steps;
    },
};
