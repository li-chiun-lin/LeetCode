/**
 * Interactive universal obsidian atelier visualization for LeetCode #342: Power of Four.
 * Grounded strictly in `0/342. Power of Four.md`:
 *   - while (n && (n & 0x03) == 0) n >>= 2;
 *   - return n == 1;
 */

function toBinaryBits(num) {
    if (num >= 0) {
        const s = num.toString(2);
        const minLen = Math.max(4, s.length % 2 === 0 ? s.length : s.length + 1);
        return s.padStart(minLen, "0");
    }
    // 32-bit two's complement display for negative integers
    const u = num >>> 0;
    return u.toString(2).padStart(32, "0").slice(-12);
}

function makeBitItems(num, mode) {
    const bits = toBinaryBits(num);
    const len = bits.length;
    return bits.split("").map((b, idx) => {
        const isLowTwo = idx >= len - 2;
        let state = "default";
        if (mode === "check-ok" && isLowTwo) state = "found";
        else if (mode === "check-fail" && isLowTwo) state = "removed";
        else if (mode === "one" && idx === len - 1 && b === "1") state = "found";
        else if (mode === "not-one" && b === "1") state = "removed";
        else if (b === "1") state = "active";
        else state = "muted";
        return { value: b, state };
    });
}

export default {
    id: 342,
    title: "342. Power of Four — Bit Shifting",
    subtitle: "Checks whether the lowest two bits are `00` (`(n & 0x03) == 0`), shifts right by 2, and verifies `n == 1`.",
    presets: [
        { name: "Power of Four (16)", input: { n: 16 } },
        { name: "Power of Two (8)", input: { n: 8 } },
        { name: "Edge Case (1)", input: { n: 1 } },
        { name: "Zero / Negative (-16)", input: { n: -16 } },
    ],
    fields: [
        {
            key: "n",
            label: "n (32-bit integer)",
            type: "number",
            min: -1048576,
            max: 1048576,
            placeholder: "16",
        },
    ],
    code: [
        "bool isPowerOfFour(int n) {",
        "    while (n && (n & 0x03) == 0)",
        "        n >>= 2;",
        "",
        "    return n == 1;",
        "}",
    ],
    randomInput() {
        const choices = [1, 4, 16, 64, 256, 2, 8, 12, 20, 32, 0, -4, -16, 5, 48, 1024];
        return { n: choices[Math.floor(Math.random() * choices.length)] };
    },
    trace(input) {
        const raw = Number(input?.n);
        if (!Number.isInteger(raw) || Math.abs(raw) > 1048576) {
            throw new Error("n must be an integer between -1048576 and 1048576.");
        }

        let n = raw | 0;
        let shifts = 0;
        const steps = [];

        const makePointers = (len) => {
            if (len < 2) return [];
            return [
                { index: len - 2, name: "bit 1", position: "bottom", color: "accent" },
                { index: len - 1, name: "bit 0", position: "bottom", color: "accent" },
            ];
        };

        const initBits = makeBitItems(n, "idle");
        steps.push({
            title: `Start with n = ${n}`,
            note: "A power of four has a single `1` bit followed by an even number of trailing `0` bits (each pair `00` divides evenly by 4).",
            vars: { n, "0x03": "0011₂", shifts },
            views: [
                {
                    type: "array",
                    label: n < 0 ? "Binary representation (lowest 12 bits, two's complement)" : "Binary representation of n",
                    items: initBits,
                    pointers: makePointers(initBits.length),
                },
                {
                    type: "kv",
                    label: "Loop State",
                    items: [
                        { label: "n (decimal)", value: String(n), accent: true },
                        { label: "n & 0x03", value: `${n & 0x03} (${(n & 0x03).toString(2).padStart(2, "0")}₂)` },
                        { label: "Shifts (>>= 2)", value: String(shifts) },
                        { label: "Status", value: "Entering while loop" },
                    ],
                },
            ],
        });

        while (n !== 0 && (n & 0x03) === 0) {
            const before = n;
            const checkBits = makeBitItems(before, "check-ok");
            steps.push({
                title: `Check passes: (${before} & 0x03) == 0`,
                note: `Lowest two bits of \`${before}\` are \`00\`, so \`${before}\` is divisible by 4. Shift right by 2 bits (\`n >>= 2\`).`,
                vars: { n: before, "n & 0x03": 0, shifts },
                views: [
                    {
                        type: "array",
                        label: "Masking lowest 2 bits with 0x03",
                        items: checkBits,
                        pointers: makePointers(checkBits.length),
                    },
                    {
                        type: "kv",
                        label: "Loop State",
                        items: [
                            { label: "n (decimal)", value: String(before), accent: true },
                            { label: "n & 0x03", value: "0 (00₂)" },
                            { label: "Action", value: "n >>= 2 (divide by 4)" },
                            { label: "Next n", value: String(before >> 2) },
                        ],
                    },
                ],
            });

            n = before >> 2;
            shifts += 1;
        }

        const isPow4 = n === 1;
        const finalBits = makeBitItems(n, isPow4 ? "one" : n === 0 ? "not-one" : "check-fail");
        const stopReason =
            n === 0
                ? "`n == 0` terminated the loop immediately."
                : `(n & 0x03) = ${n & 0x03} != 0 stopped the loop.`;

        steps.push({
            title: `Return ${isPow4} (${n} == 1 is ${isPow4})`,
            note: `${stopReason} Final check \`n == 1\` evaluates to \`${isPow4}\` for input \`${raw}\`.`,
            vars: { input: raw, "final n": n, shifts, result: isPow4 },
            views: [
                {
                    type: "array",
                    label: "Final binary bits after shifting",
                    items: finalBits,
                    pointers: makePointers(finalBits.length),
                },
                {
                    type: "kv",
                    label: "Result",
                    items: [
                        { label: "Original n", value: String(raw) },
                        { label: "Final n", value: String(n), accent: true },
                        { label: "Total shifts", value: String(shifts) },
                        { label: "n == 1", value: String(isPow4), accent: isPow4 },
                    ],
                },
            ],
        });

        Object.assign(steps[steps.length - 1], { result: isPow4, computationComplete: true });
        return steps;
    },
};
