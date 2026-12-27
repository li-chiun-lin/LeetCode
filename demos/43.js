function validateDigits(raw, name) {
    const s = String(raw ?? "").trim();
    if (!s || s.length > 6 || /[^0-9]/.test(s)) {
        throw new Error(`${name} must be a non-negative integer string of 1 to 6 digits.`);
    }
    return s;
}

export default {
    id: 43,
    title: "43. Multiply Strings",
    subtitle:
        "Reverses both numbers so index `i1 + i2` corresponds to $10^{i1 + i2}$, accumulates partial products with `carry`, trims zeros, and reverses back.",
    presets: [
        { name: "Example 1 (2 × 3)", input: { num1: "2", num2: "3" } },
        { name: "Example 2 (123 × 456)", input: { num1: "123", num2: "456" } },
        { name: "Carry Chain (99 × 99)", input: { num1: "99", num2: "99" } },
        { name: "Zero Product", input: { num1: "9133", num2: "0" } },
    ],
    fields: [
        { key: "num1", label: "num1 (1 to 6 digits)", type: "text", placeholder: "123" },
        { key: "num2", label: "num2 (1 to 6 digits)", type: "text", placeholder: "456" },
    ],
    code: [
        "string multiply(string num1, string num2) {",
        "    if (num1.size() < num2.size()) return multiply(num2, num1);",
        "    int len1 = num1.size(), len2 = num2.size();",
        "    reverse(num1.begin(), num1.end());",
        "    reverse(num2.begin(), num2.end());",
        "    string product(len1 + len2 + 1, 0);",
        "    for (int i2 = 0; i2 < len2; ++i2) {",
        "        int digit2 = num2[i2] - '0', carry = 0;",
        "        for (int i1 = 0; i1 < len1; ++i1) {",
        "            product[i1 + i2] += (num1[i1] - '0') * digit2 + carry;",
        "            carry = product[i1 + i2] / 10;",
        "            product[i1 + i2] %= 10;",
        "        }",
        "        if (carry) product[len1 + i2] = carry;",
        "    }",
        "    while (product.size() > 1 && product.back() == 0) product.resize(product.size() - 1);",
        "    for (int i = 0; i < product.size(); ++i) product[i] += '0';",
        "    reverse(product.begin(), product.end());",
        "    return product;",
        "}",
    ],
    trace(input) {
        let num1 = validateDigits(input?.num1, "num1");
        let num2 = validateDigits(input?.num2, "num2");
        if (num1.length < num2.length) {
            [num1, num2] = [num2, num1];
        }

        const r1 = [...num1].reverse().map(Number);
        const r2 = [...num2].reverse().map(Number);
        const len1 = r1.length;
        const len2 = r2.length;
        const product = new Array(len1 + len2 + 1).fill(0);
        const steps = [];

        steps.push({
            title: `Reversed operands: \`num1 = [${r1.join(",")}]\`, \`num2 = [${r2.join(",")}]\``,
            note: `Index \`0\` is the ones place; allocated \`product\` of length \`${product.length}\`.`,
            activeLine: 5,
            vars: { len1, len2, productLen: product.length },
            views: [
                { type: "kv", label: "Setup", items: [{ label: "num1 (rev)", value: r1.join("") }, { label: "num2 (rev)", value: r2.join("") }] },
                { type: "array", label: "Reversed num1", items: r1.map((d) => ({ value: d, state: "default" })) },
                { type: "array", label: "Reversed num2", items: r2.map((d) => ({ value: d, state: "default" })) },
                { type: "array", label: "product (LSB -> MSB)", items: product.map((d) => ({ value: d, state: "muted" })) },
            ],
        });

        for (let i2 = 0; i2 < len2; i2 += 1) {
            const digit2 = r2[i2];
            let carry = 0;

            for (let i1 = 0; i1 < len1; i1 += 1) {
                const pos = i1 + i2;
                const prevVal = product[pos];
                const rawSum = prevVal + r1[i1] * digit2 + carry;
                carry = Math.floor(rawSum / 10);
                product[pos] = rawSum % 10;

                steps.push({
                    title: `\`${r1[i1]} × ${digit2}\` at \`product[${pos}]\`: sum \`${rawSum}\` $\\to$ digit \`${product[pos]}\`, \`carry = ${carry}\``,
                    note: `Updated index \`${pos}\` (\`i1=${i1} + i2=${i2}\`).`,
                    activeLine: 11,
                    vars: { i2, digit2, i1, pos, carry, digit: product[pos] },
                    views: [
                        {
                            type: "kv",
                            label: "Partial Product",
                            items: [
                                { label: "i1, i2", value: `${i1}, ${i2}` },
                                { label: "digit2", value: digit2 },
                                { label: "carry", value: carry, accent: carry > 0 },
                            ],
                        },
                        {
                            type: "array",
                            label: "Reversed num1",
                            items: r1.map((d, idx) => ({ value: d, state: idx === i1 ? "active" : "default" })),
                            pointers: [{ index: i1, name: "i1", position: "top" }],
                        },
                        {
                            type: "array",
                            label: "Reversed num2",
                            items: r2.map((d, idx) => ({ value: d, state: idx === i2 ? "active" : "default" })),
                            pointers: [{ index: i2, name: "i2", position: "top" }],
                        },
                        {
                            type: "array",
                            label: "product (LSB -> MSB)",
                            items: product.map((d, idx) => ({ value: d, state: idx === pos ? "found" : d !== 0 ? "highlight" : "muted" })),
                            pointers: [{ index: pos, name: "i1+i2", position: "top" }],
                        },
                    ],
                });
            }

            if (carry > 0) {
                product[len1 + i2] = carry;
                steps.push({
                    title: `Store leftover \`carry = ${carry}\` at \`product[${len1 + i2}]\``,
                    note: `Finished inner pass for \`i2 = ${i2}\`.`,
                    activeLine: 13,
                    vars: { i2, carry, pos: len1 + i2 },
                    views: [
                        { type: "kv", label: "Leftover Carry", items: [{ label: "carry", value: carry, accent: true }, { label: "slot", value: len1 + i2 }] },
                        {
                            type: "array",
                            label: "product (LSB -> MSB)",
                            items: product.map((d, idx) => ({ value: d, state: idx === len1 + i2 ? "active" : d !== 0 ? "highlight" : "muted" })),
                            pointers: [{ index: len1 + i2, name: "len1+i2", position: "top" }],
                        },
                    ],
                });
            }
        }

        while (product.length > 1 && product[product.length - 1] === 0) {
            product.pop();
        }
        const finalStr = [...product].reverse().join("");

        steps.push({
            title: `Trim zeros & reverse $\\to$ Return \`"${finalStr}"\``,
            note: `Final result of \`"${num1}" × "${num2}"\`.`,
            activeLine: 18,
            vars: { result: finalStr },
            views: [
                { type: "kv", label: "Final Result", items: [{ label: "Product", value: finalStr, accent: true }] },
                { type: "array", label: "Final digits (MSB -> LSB)", items: [...finalStr].map((c) => ({ value: c, state: "found" })) },
            ],
        });

        return steps;
    },
};
