/**
 * Interactive bit-level visualization for LeetCode #201: Bitwise AND of Numbers Range.
 * Grounded strictly in `0/201. Bitwise AND of Numbers Range.md`:
 *   while (right > left) {
 *       right &= right - 1;
 *   }
 *   return right;
 */

function toBin32(val) {
    return (val >>> 0).toString(2).padStart(32, "0");
}

function chooseWidth(left, right) {
    const mx = Math.max(left, right);
    if (mx <= 0xff) return 8;
    if (mx <= 0xffff) return 16;
    return 32;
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

function commonPrefixLen(a, b, width) {
    const sa = toBin32(a).slice(32 - width);
    const sb = toBin32(b).slice(32 - width);
    let len = 0;
    while (len < width && sa[len] === sb[len]) {
        len += 1;
    }
    return len;
}

function buildCompareGrid(left, right, width, done) {
    const lBits = toBin32(left).slice(32 - width);
    const rBits = toBin32(right).slice(32 - width);
    const prefix = commonPrefixLen(left, right, width);

    const makeBlock = (startPos, endPos, label) => {
        const headers = [];
        const lRow = [];
        const rRow = [];
        const lStates = [];
        const rStates = [];

        for (let pos = startPos; pos >= endPos; pos -= 1) {
            const idx = width - 1 - pos;
            headers.push(`b${pos}`);
            lRow.push(lBits[idx]);
            rRow.push(rBits[idx]);

            const inPrefix = idx < prefix;
            if (done) {
                lStates.push(inPrefix && lBits[idx] === "1" ? "found" : "muted");
                rStates.push(inPrefix && rBits[idx] === "1" ? "found" : rBits[idx] === "0" ? "muted" : "highlight");
            } else if (inPrefix) {
                lStates.push(lBits[idx] === "1" ? "found" : "default");
                rStates.push(rBits[idx] === "1" ? "found" : "default");
            } else {
                lStates.push(lBits[idx] === "1" ? "active" : "default");
                rStates.push(rBits[idx] === "1" ? "highlight" : "default");
            }
        }

        return {
            type: "grid",
            label,
            colHeaders: headers,
            rowHeaders: ["left", "right"],
            rows: [lRow, rRow],
            states: [lStates, rStates],
        };
    };

    if (width <= 16) {
        return [makeBlock(width - 1, 0, `${width}-bit comparison (common prefix: ${prefix} bits)`)];
    }
    return [
        makeBlock(31, 16, `Upper 16 bits (b31..b16)`),
        makeBlock(15, 0, `Lower 16 bits (b15..b0)`),
    ];
}

function buildKernighanGrid(left, prevRight, rightMinus1, nextRight, clearedPos, width) {
    const lBits = toBin32(left).slice(32 - width);
    const pBits = toBin32(prevRight).slice(32 - width);
    const mBits = toBin32(rightMinus1).slice(32 - width);
    const nBits = toBin32(nextRight).slice(32 - width);

    const makeBlock = (startPos, endPos, label) => {
        const headers = [];
        const rLeft = [];
        const rPrev = [];
        const rMinus = [];
        const rNext = [];
        const sLeft = [];
        const sPrev = [];
        const sMinus = [];
        const sNext = [];

        for (let pos = startPos; pos >= endPos; pos -= 1) {
            const idx = width - 1 - pos;
            headers.push(`b${pos}`);
            rLeft.push(lBits[idx]);
            rPrev.push(pBits[idx]);
            rMinus.push(mBits[idx]);
            rNext.push(nBits[idx]);

            if (pos === clearedPos) {
                sLeft.push(lBits[idx] === "1" ? "active" : "default");
                sPrev.push("removed");
                sMinus.push("highlight");
                sNext.push("removed");
            } else if (pos < clearedPos) {
                sLeft.push("muted");
                sPrev.push("muted");
                sMinus.push("highlight");
                sNext.push("muted");
            } else {
                sLeft.push(lBits[idx] === "1" ? "active" : "default");
                sPrev.push(pBits[idx] === "1" ? "active" : "default");
                sMinus.push(mBits[idx] === "1" ? "active" : "default");
                sNext.push(nBits[idx] === "1" ? "found" : "default");
            }
        }

        return {
            type: "grid",
            label,
            colHeaders: headers,
            rowHeaders: ["left", "right", "right - 1", "new right"],
            rows: [rLeft, rPrev, rMinus, rNext],
            states: [sLeft, sPrev, sMinus, sNext],
        };
    };

    if (width <= 16) {
        return [makeBlock(width - 1, 0, `Clear lowest set bit of right (b${clearedPos})`)];
    }
    return [
        makeBlock(31, 16, `Upper 16 bits (cleared b${clearedPos})`),
        makeBlock(15, 0, `Lower 16 bits (cleared b${clearedPos})`),
    ];
}

function validateInput(input) {
    const left = input?.left;
    const right = input?.right;
    if (!Number.isInteger(left) || left < 0 || left > 2147483647) {
        throw new Error("left must be an integer between 0 and 2147483647.");
    }
    if (!Number.isInteger(right) || right < 0 || right > 2147483647) {
        throw new Error("right must be an integer between 0 and 2147483647.");
    }
    if (left > right) {
        throw new Error("left must be less than or equal to right.");
    }
    return { left, right };
}

export default {
    id: 201,
    title: "201. Bitwise AND of Numbers Range",
    subtitle: "Repeatedly clears the lowest set bit of `right` (`right &= right - 1`) until `right <= left`, isolating the common binary prefix.",
    presets: [
        { name: "Example 1 ([5, 7])", input: { left: 5, right: 7 } },
        { name: "Wide Gap ([1, 2147483647])", input: { left: 1, right: 2147483647 } },
        { name: "Shared Prefix ([26, 30])", input: { left: 26, right: 30 } },
        { name: "Single Value ([42, 42])", input: { left: 42, right: 42 } },
    ],
    fields: [
        {
            key: "left",
            label: "left (0..2147483647)",
            type: "number",
            min: 0,
            max: 2147483647,
            placeholder: "5",
        },
        {
            key: "right",
            label: "right (left..2147483647)",
            type: "number",
            min: 0,
            max: 2147483647,
            placeholder: "7",
        },
    ],
    randomInput() {
        const mode = Math.random();
        if (mode < 0.6) {
            const prefix = Math.floor(Math.random() * 16) << 4;
            const a = prefix + Math.floor(Math.random() * 15);
            const b = a + Math.floor(Math.random() * (16 - (a - prefix)));
            return { left: a, right: b };
        }
        const a = Math.floor(Math.random() * 200);
        const b = a + Math.floor(Math.random() * 55);
        return { left: a, right: b };
    },
    code: [
        "int rangeBitwiseAnd(int left, int right) {",
        "    while (right > left) {",
        "        right &= right - 1;",
        "    }",
        "",
        "    return right;",
        "}",
    ],
    trace(input) {
        const { left, startRight } = (() => {
            const v = validateInput(input);
            return { left: v.left, startRight: v.right };
        })();
        const width = chooseWidth(left, startRight);
        let right = startRight;
        const steps = [];

        const fmtBin = (v) => toBin32(v).slice(32 - width);

        steps.push({
            title: `Start: left = ${left}, right = ${right}`,
            note: right > left
                ? `Since \`right > left\` (${right} > ${left}), enter the loop and clear the lowest \`1\`-bit of \`right\`.`
                : `Since \`right <= left\` (${right} <= ${left}), the loop terminates immediately.`,
            vars: { left, right, "right > left": right > left, iter: 0 },
            views: [
                {
                    type: "kv",
                    label: "Range State",
                    items: [
                        { label: "left", value: `${left} (${fmtBin(left)})` },
                        { label: "right", value: `${right} (${fmtBin(right)})`, accent: true },
                        { label: "right > left", value: String(right > left) },
                        { label: "iterations", value: "0" },
                    ],
                },
                ...buildCompareGrid(left, right, width, right <= left),
            ],
        });

        let iter = 0;
        while (right > left) {
            const prevRight = right;
            const rightMinus1 = prevRight - 1;
            const clearedPos = lowestSetBitPos(prevRight);
            right = prevRight & rightMinus1;
            iter += 1;

            steps.push({
                title: `Iter ${iter}: clear b${clearedPos} -> right = ${right}`,
                note: `\`${prevRight} & ${rightMinus1} = ${right}\`. ${right > left ? `Still \`${right} > ${left}\`, continue loop.` : `Now \`${right} <= ${left}\`, exit loop!`}`,
                vars: {
                    left,
                    prevRight,
                    "right - 1": rightMinus1,
                    right,
                    clearedBit: `b${clearedPos}`,
                    "right > left": right > left,
                },
                views: [
                    {
                        type: "kv",
                        label: `Iteration ${iter} — Clear Lowest Set Bit`,
                        items: [
                            { label: "left", value: `${left}` },
                            { label: "cleared bit", value: `b${clearedPos}`, accent: true },
                            { label: "new right", value: `${right} (${fmtBin(right)})`, accent: true },
                            { label: "right > left", value: String(right > left) },
                        ],
                    },
                    ...buildKernighanGrid(left, prevRight, rightMinus1, right, clearedPos, width),
                ],
            });
        }

        steps.push({
            title: `Return ${right}`,
            note: `After ${iter} iteration${iter === 1 ? "" : "s"}, \`right = ${right}\` holds the exact common binary prefix of \`[${left}, ${startRight}]\`.`,
            vars: { left, initialRight: startRight, result: right, iterations: iter },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "range", value: `[${left}, ${startRight}]` },
                        { label: "return right", value: `${right} (${fmtBin(right)})`, accent: true },
                        { label: "iterations", value: `${iter}` },
                        { label: "complexity", value: "O(log right) time | O(1) space" },
                    ],
                },
                ...buildCompareGrid(left, right, width, true),
            ],
        });

        Object.assign(steps[steps.length - 1], { result: right, computationComplete: true });
        return steps;
    },
};
