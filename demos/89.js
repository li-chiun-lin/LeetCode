export default {
    id: 89,
    title: "89. Gray Code",
    subtitle:
        "Builds the $n$-bit reflected binary Gray code recursively by doubling `prev` and mirroring with `highBit = 1 << (n - 1)`.",
    presets: [
        { name: "n = 2", input: { n: 2 } },
        { name: "n = 3", input: { n: 3 } },
        { name: "n = 4", input: { n: 4 } },
        { name: "n = 1", input: { n: 1 } },
    ],
    fields: [
        { key: "n", label: "n (number of bits, 1 to 5)", type: "number", placeholder: "3" },
    ],
    code: [
        "vector<int> grayCode(int n) {",
        "    if (n == 1)",
        "        return {0, 1};",
        "    vector<int> prev = grayCode(n - 1);",
        "    int size = prev.size();",
        "    prev.resize(size + size);",
        "    unsigned int highBit = 1 << (n - 1);",
        "    for (int i = 0, j = prev.size() - 1; i < j; ++i, --j)",
        "        prev[j] = prev[i] | highBit;",
        "    return prev;",
        "}",
    ],
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < 1 || n > 5) {
            throw new Error("n must be an integer between 1 and 5.");
        }

        const steps = [];
        const fmtBin = (val, bits) => val.toString(2).padStart(bits, "0");

        function build(curN) {
            if (curN === 1) {
                const base = [0, 1];
                steps.push({
                    title: "Base case `n = 1`: return `{0, 1}`",
                    note: "Binary codes `0` and `1` differ by exactly 1 bit.",
                    activeLine: 2,
                    vars: { n: curN, size: 2 },
                    views: [
                        {
                            type: "kv",
                            label: "Recursion Level",
                            items: [
                                { label: "Current n", value: curN, accent: true },
                                { label: "Sequence length", value: 2 },
                            ],
                        },
                        {
                            type: "array",
                            label: "Gray code (decimal)",
                            items: base.map((v) => ({ value: v, state: "found" })),
                        },
                        {
                            type: "array",
                            label: "Gray code (binary)",
                            items: base.map((v) => ({ value: fmtBin(v, curN), state: "found" })),
                        },
                    ],
                });
                return base;
            }

            const prev = build(curN - 1);
            const size = prev.length;
            const highBit = 1 << (curN - 1);
            const seq = [...prev, ...new Array(size).fill(0)];

            steps.push({
                title: `Level \`n = ${curN}\`: resize to \`${size * 2}\`, \`highBit = ${highBit}\` (\`${fmtBin(highBit, curN)}\`)`,
                note: `Keep the first \`${size}\` entries unchanged and mirror them into indices \`${size}..${size * 2 - 1}\` with bit \`${curN - 1}\` set.`,
                activeLine: 6,
                vars: { n: curN, size, highBit },
                views: [
                    {
                        type: "kv",
                        label: "Prepare Reflection",
                        items: [
                            { label: "Current n", value: curN, accent: true },
                            { label: "prev size", value: size },
                            { label: "highBit", value: `${highBit} (${fmtBin(highBit, curN)})` },
                        ],
                    },
                    {
                        type: "array",
                        label: "seq (decimal)",
                        items: seq.map((v, idx) => ({ value: idx < size ? v : "?", state: idx < size ? "highlight" : "muted" })),
                    },
                    {
                        type: "array",
                        label: "seq (binary)",
                        items: seq.map((v, idx) => ({ value: idx < size ? fmtBin(v, curN) : "—", state: idx < size ? "highlight" : "muted" })),
                    },
                ],
            });

            for (let i = 0, j = seq.length - 1; i < j; i += 1, j -= 1) {
                seq[j] = seq[i] | highBit;
                if (curN <= 4) {
                    steps.push({
                        title: `Mirror \`seq[${j}] = seq[${i}] | ${highBit} = ${seq[j]}\` (\`${fmtBin(seq[j], curN)}\`)`,
                        note: `Pairs index \`${i}\` (\`${fmtBin(seq[i], curN)}\`) with index \`${j}\` (\`${fmtBin(seq[j], curN)}\`).`,
                        activeLine: 8,
                        vars: { n: curN, i, j, val: seq[j] },
                        views: [
                            {
                                type: "kv",
                                label: "Mirror Step",
                                items: [
                                    { label: "i -> j", value: `${i} -> ${j}` },
                                    { label: "seq[i]", value: `${seq[i]} (${fmtBin(seq[i], curN)})` },
                                    { label: "seq[j]", value: `${seq[j]} (${fmtBin(seq[j], curN)})`, accent: true },
                                ],
                            },
                            {
                                type: "array",
                                label: "seq (decimal)",
                                items: seq.map((v, idx) => ({
                                    value: idx < size || idx >= j ? v : "?",
                                    state: idx === i ? "active" : idx === j ? "found" : idx < size || idx > j ? "default" : "muted",
                                })),
                                pointers: [
                                    { index: i, name: "i", position: "top" },
                                    { index: j, name: "j", position: "bottom", color: "highlight" },
                                ],
                            },
                            {
                                type: "array",
                                label: "seq (binary)",
                                items: seq.map((v, idx) => ({
                                    value: idx < size || idx >= j ? fmtBin(v, curN) : "—",
                                    state: idx === i ? "active" : idx === j ? "found" : idx < size || idx > j ? "default" : "muted",
                                })),
                            },
                        ],
                    });
                }
            }

            if (curN > 4) {
                steps.push({
                    title: `Completed reflection for \`n = ${curN}\` (\`${seq.length}\` codes)`,
                    note: `All \`${size}\` mirrored values generated with \`highBit = ${highBit}\` set.`,
                    activeLine: 9,
                    vars: { n: curN, size: seq.length },
                    views: [
                        {
                            type: "kv",
                            label: "Level Complete",
                            items: [
                                { label: "Current n", value: curN, accent: true },
                                { label: "Length", value: seq.length },
                                { label: "highBit", value: `${highBit} (${fmtBin(highBit, curN)})` },
                            ],
                        },
                        {
                            type: "array",
                            label: "seq (decimal)",
                            items: seq.map((v, idx) => ({ value: v, state: idx >= size ? "found" : "highlight" })),
                        },
                    ],
                });
            }

            return seq;
        }

        const result = build(n);
        steps.push({
            title: `Return ${n}-bit Gray code (\`${result.length}\` values)`,
            note: `Every adjacent pair (including wrap-around \`${result[result.length - 1]}\` and \`${result[0]}\`) differs by exactly 1 bit.`,
            activeLine: 9,
            vars: { n, count: result.length },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "n", value: n },
                        { label: "Count", value: result.length, accent: true },
                    ],
                },
                {
                    type: "array",
                    label: "Gray code (decimal)",
                    items: result.map((v) => ({ value: v, state: "found" })),
                },
                {
                    type: "array",
                    label: "Gray code (binary)",
                    items: result.map((v) => ({ value: fmtBin(v, n), state: "found" })),
                },
            ],
        });

        return steps;
    },
};
