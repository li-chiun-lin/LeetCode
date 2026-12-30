/**
 * Interactive bit-level visualization for LeetCode #190: Reverse Bits.
 * Grounded strictly in `0/190. Reverse Bits.md`:
 *   - uint32_t reversed = 0;
 *   - for (int bit = 0; bit < 32; ++bit) {
 *       reversed <<= 1;
 *       reversed |= (n & 1);
 *       n >>= 1;
 *     }
 *   - return reversed;
 */

function toBin32(val) {
    return (val >>> 0).toString(2).padStart(32, "0");
}

function toHex32(val) {
    return "0x" + (val >>> 0).toString(16).toUpperCase().padStart(8, "0");
}

function buildHalfGrid(label, nBits, revBits, startBit, endBit, activeRevCount, phase) {
    const colHeaders = [];
    const nRow = [];
    const revRow = [];
    const nStates = [];
    const revStates = [];

    for (let pos = startBit; pos >= endBit; pos -= 1) {
        const idx = 31 - pos;
        colHeaders.push(`b${pos}`);
        const nb = nBits[idx];
        const rb = revBits[idx];
        nRow.push(nb);
        revRow.push(rb);

        if (phase === "step" && pos === 0) {
            nStates.push(nb === "1" ? "highlight" : "active");
        } else if (phase === "done") {
            nStates.push("muted");
        } else {
            nStates.push(nb === "1" ? "active" : "default");
        }

        if (phase === "done") {
            revStates.push(rb === "1" ? "found" : "default");
        } else if (phase === "step" && pos === 0) {
            revStates.push("highlight");
        } else if (pos < activeRevCount) {
            revStates.push(rb === "1" ? "found" : "active");
        } else {
            revStates.push("muted");
        }
    }

    return {
        type: "grid",
        label,
        colHeaders,
        rowHeaders: ["n", "reversed"],
        rows: [nRow, revRow],
        states: [nStates, revStates],
    };
}

export default {
    id: 190,
    title: "190. Reverse Bits — 32-Bit Shift Loop",
    subtitle:
        "Repeatedly extracts the least significant bit `n & 1`, shifts `reversed` left, merges it with `|=`, and shifts `n` right for all 32 bits.",
    presets: [
        { name: "Example 1", input: { n: 43261596 } },
        { name: "Example 2", input: { n: 4294967293 } },
        { name: "High Bit Only", input: { n: 2147483648 } },
        { name: "Alternating 0x55555555", input: { n: 1431655765 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (unsigned 32-bit integer, 0..4294967295)",
            type: "number",
            min: 0,
            max: 4294967295,
            placeholder: "43261596",
        },
    ],
    code: [
        "uint32_t reversed = 0;",
        "",
        "for (int bit = 0; bit < 32; ++bit) {",
        "    reversed <<= 1;",
        "    reversed |= (n & 1);",
        "    n >>= 1;",
        "}",
        "",
        "return reversed;",
    ],
    randomInput() {
        const hi = Math.floor(Math.random() * 65536);
        const lo = Math.floor(Math.random() * 65536);
        return { n: ((hi << 16) | lo) >>> 0 };
    },
    trace(input) {
        const raw = input?.n;
        if (!Number.isInteger(raw) || raw < 0 || raw > 4294967295) {
            throw new Error("n must be an unsigned 32-bit integer between 0 and 4294967295.");
        }

        let n = raw >>> 0;
        let reversed = 0;
        const steps = [];

        const initNBits = toBin32(n);
        const initRevBits = toBin32(0);

        steps.push({
            title: "Initialize `reversed = 0`",
            note: `Starting with \`n = ${n}\` (\`${toHex32(n)}\`). Loop runs 32 times to mirror every bit from LSB to MSB.`,
            vars: { bit: "-", "n & 1": "-", n: toHex32(n), reversed: toHex32(0) },
            views: [
                {
                    type: "kv",
                    label: "Registers",
                    items: [
                        { label: "bit", value: "0 / 32" },
                        { label: "n & 1", value: "-" },
                        { label: "n (dec / hex)", value: `${n} (${toHex32(n)})` },
                        { label: "reversed", value: `0 (${toHex32(0)})`, accent: true },
                    ],
                },
                buildHalfGrid("Upper 16 bits (b31..b16)", initNBits, initRevBits, 31, 16, 0, "init"),
                buildHalfGrid("Lower 16 bits (b15..b0)", initNBits, initRevBits, 15, 0, 0, "init"),
            ],
        });

        for (let bit = 0; bit < 32; bit += 1) {
            const lsb = n & 1;
            const prevRev = reversed;
            reversed = ((reversed << 1) | lsb) >>> 0;
            n = n >>> 1;

            const nBits = toBin32(n);
            const revBits = toBin32(reversed);

            steps.push({
                title: `bit = ${bit}: pull LSB = ${lsb} -> reversed = ${reversed}`,
                note: `\`reversed = (${prevRev} << 1) | ${lsb} = ${reversed}\` (\`${toHex32(reversed)}\`), then \`n >>= 1\` gives \`${n}\`.`,
                vars: { bit, "n & 1": lsb, n: toHex32(n), reversed: toHex32(reversed) },
                views: [
                    {
                        type: "kv",
                        label: "Shift Step",
                        items: [
                            { label: "bit", value: `${bit} / 31` },
                            { label: "pulled (n & 1)", value: `${lsb}`, accent: lsb === 1 },
                            { label: "next n", value: `${n} (${toHex32(n)})` },
                            { label: "reversed", value: `${reversed} (${toHex32(reversed)})`, accent: true },
                        ],
                    },
                    buildHalfGrid("Upper 16 bits (b31..b16)", nBits, revBits, 31, 16, bit + 1, "step"),
                    buildHalfGrid("Lower 16 bits (b15..b0)", nBits, revBits, 15, 0, bit + 1, "step"),
                ],
            });
        }

        const finalNBits = toBin32(0);
        const finalRevBits = toBin32(reversed);

        steps.push({
            title: `Return reversed = ${reversed}`,
            note: `Completed all 32 iterations. \`${toHex32(raw)}\` reversed is \`${toHex32(reversed)}\` (\`${reversed}\`).`,
            vars: { bit: 32, n: 0, reversed },
            views: [
                {
                    type: "kv",
                    label: "Result",
                    items: [
                        { label: "original n", value: `${raw} (${toHex32(raw)})` },
                        { label: "reversed", value: `${reversed} (${toHex32(reversed)})`, accent: true },
                        { label: "iterations", value: "32 (O(1) time)" },
                        { label: "space", value: "O(1)" },
                    ],
                },
                buildHalfGrid("Upper 16 bits (b31..b16)", finalNBits, finalRevBits, 31, 16, 32, "done"),
                buildHalfGrid("Lower 16 bits (b15..b0)", finalNBits, finalRevBits, 15, 0, 32, "done"),
            ],
        });

        Object.assign(steps.at(-1), { result: reversed, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
