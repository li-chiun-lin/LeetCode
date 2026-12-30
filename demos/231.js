/**
 * Interactive bit-level visualization for LeetCode #231: Power of Two.
 * Grounded strictly in `0/231. Power of Two.md`:
 *   return n > 0 && (n & (n - 1)) == 0;
 */

function toBinFixed(val, width) {
    const bits = (val >>> 0).toString(2).padStart(32, "0");
    return bits.slice(32 - width);
}

function toHex32(val) {
    const u = val >>> 0;
    return "0x" + u.toString(16).toUpperCase().padStart(8, "0");
}

function chooseWidth(n) {
    if (n < 0 || n > 0xffff) return 32;
    if (n <= 0xff) return 8;
    return 16;
}

function lowestSetBitPos(n) {
    const u = n >>> 0;
    if (u === 0) return -1;
    let pos = 0;
    let cur = u;
    while ((cur & 1) === 0) {
        cur >>>= 1;
        pos += 1;
    }
    return pos;
}

function countBits(n) {
    let u = n >>> 0;
    let c = 0;
    while (u !== 0) {
        u &= u - 1;
        c += 1;
    }
    return c;
}

function buildBitGrid(label, n, nMinus1, andVal, width, showMask, lowPos, isPower) {
    const bN = toBinFixed(n, width);
    const bM = toBinFixed(nMinus1, width);
    const bA = toBinFixed(andVal, width);

    const makeBlock = (startPos, endPos, blockLabel) => {
        const headers = [];
        const rN = [];
        const sN = [];
        const rM = [];
        const sM = [];
        const rA = [];
        const sA = [];

        for (let pos = startPos; pos >= endPos; pos -= 1) {
            const idx = width - 1 - pos;
            headers.push(`b${pos}`);
            rN.push(bN[idx]);
            rM.push(bM[idx]);
            rA.push(bA[idx]);

            if (!showMask) {
                sN.push(bN[idx] === "1" ? "active" : "default");
                sM.push("muted");
                sA.push("muted");
            } else if (pos === lowPos) {
                sN.push("removed");
                sM.push("highlight");
                sA.push("removed");
            } else if (lowPos !== -1 && pos < lowPos) {
                sN.push("muted");
                sM.push("highlight");
                sA.push("muted");
            } else {
                sN.push(bN[idx] === "1" ? "active" : "default");
                sM.push(bM[idx] === "1" ? "active" : "default");
                sA.push(bA[idx] === "1" ? "removed" : isPower ? "found" : "default");
            }
        }

        if (!showMask) {
            return {
                type: "grid",
                label: blockLabel,
                colHeaders: headers,
                rowHeaders: ["n"],
                rows: [rN],
                states: [sN],
            };
        }

        return {
            type: "grid",
            label: blockLabel,
            colHeaders: headers,
            rowHeaders: ["n", "n - 1", "n & (n - 1)"],
            rows: [rN, rM, rA],
            states: [sN, sM, sA],
        };
    };

    if (width <= 16) {
        return [makeBlock(width - 1, 0, label)];
    }
    return [
        makeBlock(31, 16, `${label} — upper 16 bits (b31..b16)`),
        makeBlock(15, 0, `${label} — lower 16 bits (b15..b0)`),
    ];
}

export default {
    id: 231,
    title: "231. Power of Two",
    subtitle: "Checks `n > 0` and `(n & (n - 1)) == 0` in $O(1)$ time to confirm exactly one set bit.",
    presets: [
        { name: "Example 1 (n = 1)", input: { n: 1 } },
        { name: "Example 2 (n = 16)", input: { n: 16 } },
        { name: "Example 3 (n = 3)", input: { n: 3 } },
        { name: "Zero / Negative (n = 0)", input: { n: 0 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (32-bit signed integer)",
            type: "number",
            min: -2147483648,
            max: 2147483647,
            placeholder: "16",
        },
    ],
    code: [
        "bool isPowerOfTwo(int n) {",
        "    return n > 0 && (n & (n - 1)) == 0;",
        "}",
    ],
    randomInput() {
        const roll = Math.random();
        if (roll < 0.45) {
            const exp = Math.floor(Math.random() * 16);
            return { n: 1 << exp };
        }
        if (roll < 0.6) {
            return { n: -Math.floor(Math.random() * 32) };
        }
        return { n: 3 + Math.floor(Math.random() * 200) };
    },
    trace(input) {
        const n = input?.n;
        if (!Number.isInteger(n) || n < -2147483648 || n > 2147483647) {
            throw new Error("n must be a 32-bit signed integer.");
        }

        const width = chooseWidth(n);
        const positive = n > 0;
        const nMinus1 = (n - 1) | 0;
        const andVal = (n & nMinus1) | 0;
        const lowPos = lowestSetBitPos(n);
        const setBits = countBits(n);
        const ans = positive && andVal === 0;
        const steps = [];

        steps.push({
            title: `Check n = ${n} (${toHex32(n)})`,
            note: `A power of two must satisfy both \`n > 0\` and \`(n & (n - 1)) == 0\`. Binary form currently has \`${setBits}\` set bit${setBits === 1 ? "" : "s"}.`,
            vars: { n, "n > 0": "-", "n & (n - 1)": "-", result: "-" },
            views: [
                {
                    type: "kv",
                    label: "Input Overview",
                    items: [
                        { label: "n", value: `${n}` },
                        { label: "hex (32-bit)", value: toHex32(n) },
                        { label: "set bits (popcount)", value: `${setBits}` },
                        { label: "complexity", value: "O(1) time | O(1) space" },
                    ],
                },
                ...buildBitGrid(`${width}-bit representation of n`, n, nMinus1, andVal, width, false, lowPos, false),
            ],
        });

        steps.push({
            title: `Evaluate n > 0 -> ${positive}`,
            note: positive
                ? `\`${n} > 0\` is \`true\`. Proceed to evaluate the bitwise mask \`(n & (n - 1)) == 0\`.`
                : `\`${n} > 0\` is \`false\`. Short-circuit \`&&\` immediately and return \`false\` without subtracting 1.`,
            vars: { n, "n > 0": positive, "n & (n - 1)": positive ? "next" : "skipped", result: positive ? "-" : false },
            views: [
                {
                    type: "kv",
                    label: "Positivity Guard",
                    items: [
                        { label: "condition", value: "n > 0" },
                        { label: "value", value: `${positive}`, accent: positive },
                        { label: "short-circuit?", value: positive ? "no — check bits" : "yes — return false" },
                        { label: "set bits", value: `${setBits}` },
                    ],
                },
                ...buildBitGrid(`${width}-bit representation of n`, n, nMinus1, andVal, width, false, lowPos, false),
            ],
        });

        if (!positive) {
            steps.push({
                title: "Return false",
                note: `Zero and negative integers cannot be expressed as \`2^x\` for any integer \`x\`.`,
                vars: { n, "n > 0": false, result: false },
                views: [
                    {
                        type: "kv",
                        label: "Result",
                        items: [
                            { label: "n", value: `${n}` },
                            { label: "n > 0", value: "false" },
                            { label: "return", value: "false", accent: true },
                            { label: "reason", value: "non-positive" },
                        ],
                    },
                    ...buildBitGrid(`Non-positive input (${width}-bit two's complement)`, n, nMinus1, andVal, width, false, lowPos, false),
                ],
            });
            Object.assign(steps.at(-1), { result: false, computationComplete: true });
            return steps;
        }

        steps.push({
            title: `Compute n & (n - 1) = ${n} & ${nMinus1} = ${andVal}`,
            note: `Subtracting 1 flips the lowest set bit (\`b${lowPos}\`) to \`0\` and all bits below it to \`1\`. AND-ing removes \`b${lowPos}\`.`,
            vars: { n, "n - 1": nMinus1, "n & (n - 1)": andVal, result: ans },
            views: [
                {
                    type: "kv",
                    label: "Clear Lowest Set Bit",
                    items: [
                        { label: "n", value: `${n}` },
                        { label: "n - 1", value: `${nMinus1}` },
                        { label: "cleared bit", value: `b${lowPos}`, accent: true },
                        { label: "n & (n - 1)", value: `${andVal}`, accent: andVal === 0 },
                    ],
                },
                ...buildBitGrid(`Bitwise AND clears lowest set bit (b${lowPos})`, n, nMinus1, andVal, width, true, lowPos, ans),
            ],
        });

        steps.push({
            title: `Return ${ans}`,
            note: ans
                ? `\`n & (n - 1) == 0\`, confirming \`n = ${n} = 2^${lowPos}\` has exactly one set bit.`
                : `\`n & (n - 1) = ${andVal} != 0\`, so \`n = ${n}\` has \`${setBits}\` set bits and is not a power of two.`,
            vars: { n, "n > 0": true, "n & (n - 1)": andVal, result: ans },
            views: [
                {
                    type: "kv",
                    label: "Result",
                    items: [
                        { label: "n", value: `${n}` },
                        { label: "n & (n - 1) == 0", value: `${andVal === 0}`, accent: ans },
                        { label: "return", value: `${ans}`, accent: true },
                        { label: "explanation", value: ans ? `2^${lowPos} (1 set bit)` : `${setBits} set bits` },
                    ],
                },
                ...buildBitGrid(ans ? "Exact power of two" : "Multiple set bits remain", n, nMinus1, andVal, width, true, lowPos, ans),
            ],
        });

        Object.assign(steps.at(-1), { result: ans, computationComplete: true });
        return steps;
    },
};
