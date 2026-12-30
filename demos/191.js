/**
 * Interactive bit-level visualization for LeetCode #191: Number of 1 Bits.
 * Grounded strictly in `0/191. Number of 1 Bits.md`:
 *   Approach 1: count += n & 1; n >>= 1;
 *   Approach 2: n &= n - 1; ++count;
 */

function toBin32(val) {
    return (val >>> 0).toString(2).padStart(32, "0");
}

function toHex32(val) {
    return "0x" + (val >>> 0).toString(16).toUpperCase().padStart(8, "0");
}

function chooseWidth(n) {
    if (n <= 0xff) return 8;
    if (n <= 0xffff) return 16;
    return 32;
}

function buildShiftGrids(n, lsb, width, done) {
    const bits = toBin32(n).slice(32 - width);
    const makeRow = (startPos, endPos, label) => {
        const headers = [];
        const row = [];
        const states = [];
        for (let pos = startPos; pos >= endPos; pos -= 1) {
            const idx = width - 1 - pos;
            const b = bits[idx];
            headers.push(`b${pos}`);
            row.push(b);
            if (done) {
                states.push("muted");
            } else if (pos === 0 && lsb !== null) {
                states.push(b === "1" ? "found" : "highlight");
            } else {
                states.push(b === "1" ? "active" : "default");
            }
        }
        return {
            type: "grid",
            label,
            colHeaders: headers,
            rowHeaders: ["n"],
            rows: [row],
            states: [states],
        };
    };

    if (width <= 16) {
        return [makeRow(width - 1, 0, `${width}-bit view of n`)];
    }
    return [
        makeRow(31, 16, "Upper 16 bits (b31..b16)"),
        makeRow(15, 0, "Lower 16 bits (b15..b0)"),
    ];
}

function buildKernighanGrids(prevN, nMinus1, nextN, clearedPos, width) {
    const pBits = toBin32(prevN).slice(32 - width);
    const mBits = toBin32(nMinus1).slice(32 - width);
    const xBits = toBin32(nextN).slice(32 - width);

    const makeBlock = (startPos, endPos, label) => {
        const headers = [];
        const rPrev = [];
        const rMinus = [];
        const rNext = [];
        const sPrev = [];
        const sMinus = [];
        const sNext = [];

        for (let pos = startPos; pos >= endPos; pos -= 1) {
            const idx = width - 1 - pos;
            headers.push(`b${pos}`);
            rPrev.push(pBits[idx]);
            rMinus.push(mBits[idx]);
            rNext.push(xBits[idx]);

            if (pos === clearedPos) {
                sPrev.push("removed");
                sMinus.push("highlight");
                sNext.push("removed");
            } else if (pos < clearedPos) {
                sPrev.push("muted");
                sMinus.push("highlight");
                sNext.push("muted");
            } else {
                sPrev.push(pBits[idx] === "1" ? "active" : "default");
                sMinus.push(mBits[idx] === "1" ? "active" : "default");
                sNext.push(xBits[idx] === "1" ? "found" : "default");
            }
        }

        return {
            type: "grid",
            label,
            colHeaders: headers,
            rowHeaders: ["n", "n - 1", "n & (n - 1)"],
            rows: [rPrev, rMinus, rNext],
            states: [sPrev, sMinus, sNext],
        };
    };

    if (width <= 16) {
        return [makeBlock(width - 1, 0, `Clear lowest set bit (b${clearedPos})`)];
    }
    return [
        makeBlock(31, 16, `Upper 16 bits (cleared b${clearedPos})`),
        makeBlock(15, 0, `Lower 16 bits (cleared b${clearedPos})`),
    ];
}

function lowestSetBitPos(n) {
    let pos = 0;
    let cur = n >>> 0;
    while (cur && (cur & 1) === 0) {
        cur >>>= 1;
        pos += 1;
    }
    return pos;
}

function validateUnsigned32(input) {
    const raw = input?.n;
    if (!Number.isInteger(raw) || raw < 0 || raw > 4294967295) {
        throw new Error("n must be an unsigned 32-bit integer between 0 and 4294967295.");
    }
    return raw >>> 0;
}

function traceShift(input) {
    const startN = validateUnsigned32(input);
    const width = chooseWidth(startN);
    let n = startN;
    let count = 0;
    const steps = [];

    steps.push({
        title: "Initialize `count = 0`",
        note: `Inspecting \`n = ${n}\` (\`${toHex32(n)}\`) bit by bit from right to left.`,
        vars: { n: toHex32(n), "n & 1": "-", count: 0 },
        views: [
            {
                type: "kv",
                label: "State",
                items: [
                    { label: "n", value: `${n} (${toHex32(n)})` },
                    { label: "n & 1", value: "-" },
                    { label: "count", value: "0", accent: true },
                    { label: "steps", value: "0" },
                ],
            },
            ...buildShiftGrids(n, null, width, false),
        ],
    });

    let iter = 0;
    while (n !== 0) {
        const lsb = n & 1;
        const prevN = n;
        count += lsb;
        n = n >>> 1;
        iter += 1;

        steps.push({
            title: `Iter ${iter}: ${prevN} & 1 = ${lsb} -> count = ${count}`,
            note: lsb === 1
                ? `Lowest bit is \`1\`, so \`count\` increments to \`${count}\`. Shift \`n >>= 1\` gives \`${n}\`.`
                : `Lowest bit is \`0\`, so \`count\` stays \`${count}\`. Shift \`n >>= 1\` gives \`${n}\`.`,
            vars: { n: toHex32(prevN), "n & 1": lsb, count },
            views: [
                {
                    type: "kv",
                    label: "Right-Shift Step",
                    items: [
                        { label: "prev n", value: `${prevN} (${toHex32(prevN)})` },
                        { label: "n & 1", value: `${lsb}`, accent: lsb === 1 },
                        { label: "count", value: `${count}`, accent: true },
                        { label: "next n", value: `${n}` },
                    ],
                },
                ...buildShiftGrids(prevN, lsb, width, false),
            ],
        });
    }

    steps.push({
        title: `Return count = ${count}`,
        note: `\`n\` reached \`0\` after ${iter} right-shift iteration${iter === 1 ? "" : "s"}. Hamming weight is \`${count}\`.`,
        vars: { n: 0, count },
        views: [
            {
                type: "kv",
                label: "Result",
                items: [
                    { label: "original n", value: `${startN} (${toHex32(startN)})` },
                    { label: "hamming weight", value: `${count}`, accent: true },
                    { label: "loop iterations", value: `${iter}` },
                    { label: "complexity", value: "O(b) time | O(1) space" },
                ],
            },
            ...buildShiftGrids(0, null, width, true),
        ],
    });

    Object.assign(steps.at(-1), { result: count, computationComplete: true, playbackTruncated: false });
    return steps;
}

function traceKernighan(input) {
    const startN = validateUnsigned32(input);
    const width = chooseWidth(startN);
    let n = startN;
    let count = 0;
    const steps = [];

    steps.push({
        title: "Initialize `count = 0`",
        note: `Starting with \`n = ${n}\` (\`${toHex32(n)}\`). Each iteration clears only the lowest set \`1\`-bit via \`n &= n - 1\`.`,
        vars: { n: toHex32(n), count: 0 },
        views: [
            {
                type: "kv",
                label: "State",
                items: [
                    { label: "n", value: `${n} (${toHex32(n)})` },
                    { label: "count", value: "0", accent: true },
                    { label: "trick", value: "n &= n - 1" },
                    { label: "iterations", value: "0" },
                ],
            },
            ...buildShiftGrids(n, null, width, false),
        ],
    });

    while (n !== 0) {
        const prevN = n;
        const nMinus1 = (n - 1) >>> 0;
        const clearedPos = lowestSetBitPos(prevN);
        n = (prevN & nMinus1) >>> 0;
        count += 1;

        steps.push({
            title: `Iter ${count}: clear bit b${clearedPos} -> n = ${n}`,
            note: `\`${prevN} & (${prevN} - 1) = ${prevN} & ${nMinus1} = ${n}\`. Incremented \`count\` to \`${count}\`.`,
            vars: { prevN: toHex32(prevN), "n - 1": toHex32(nMinus1), n: toHex32(n), count },
            views: [
                {
                    type: "kv",
                    label: "Brian Kernighan Step",
                    items: [
                        { label: "cleared bit", value: `b${clearedPos}`, accent: true },
                        { label: "n & (n - 1)", value: `${n} (${toHex32(n)})` },
                        { label: "count", value: `${count}`, accent: true },
                        { label: "remaining", value: n === 0 ? "done" : "nonzero" },
                    ],
                },
                ...buildKernighanGrids(prevN, nMinus1, n, clearedPos, width),
            ],
        });
    }

    steps.push({
        title: `Return count = ${count}`,
        note: `\`n\` reached \`0\` in just ${count} iteration${count === 1 ? "" : "s"} — exactly one per set \`1\`-bit!`,
        vars: { n: 0, count },
        views: [
            {
                type: "kv",
                label: "Result",
                items: [
                    { label: "original n", value: `${startN} (${toHex32(startN)})` },
                    { label: "hamming weight", value: `${count}`, accent: true },
                    { label: "loop iterations", value: `${count}` },
                    { label: "complexity", value: "O(k) time | O(1) space" },
                ],
            },
            ...buildShiftGrids(0, null, width, true),
        ],
    });

    Object.assign(steps.at(-1), { result: count, computationComplete: true, playbackTruncated: false });
    return steps;
}

export default {
    id: 191,
    title: "191. Number of 1 Bits",
    subtitle: "Compare right-shift bit inspection (`n & 1; n >>= 1`) with Brian Kernighan's trick (`n &= n - 1`).",
    presets: [
        { name: "Example 1 (n = 11)", input: { n: 11 } },
        { name: "Power of 2 (n = 128)", input: { n: 128 } },
        { name: "Sparse (2 ones)", input: { n: 2147483649 } },
        { name: "Dense (31 ones)", input: { n: 4294967293 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (unsigned 32-bit integer, 0..4294967295)",
            type: "number",
            min: 0,
            max: 4294967295,
            placeholder: "11",
        },
    ],
    randomInput() {
        const sparse = Math.random() < 0.45;
        if (sparse) {
            let n = 0;
            const k = 1 + Math.floor(Math.random() * 4);
            for (let i = 0; i < k; i += 1) {
                n = (n | (1 << Math.floor(Math.random() * 16))) >>> 0;
            }
            return { n };
        }
        return { n: Math.floor(Math.random() * 65535) };
    },
    approaches: [
        {
            name: "Approach 1: Right-Shift Inspection",
            subtitle: "Tests `n & 1` and shifts `n >>= 1` until `n` becomes zero.",
            code: [
                "int count = 0;",
                "",
                "while (n) {",
                "    count += n & 1;",
                "    n >>= 1;",
                "}",
                "",
                "return count;",
            ],
            trace: traceShift,
        },
        {
            name: "Approach 2: Brian Kernighan (n &= n - 1)",
            subtitle: "Clears the lowest set `1`-bit each iteration, running only once per `1`-bit.",
            code: [
                "int count = 0;",
                "",
                "while (n) {",
                "    n &= n - 1;",
                "    ++count;",
                "}",
                "",
                "return count;",
            ],
            trace: traceKernighan,
        },
    ],
};
