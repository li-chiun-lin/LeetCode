/**
 * Interactive visualization for LeetCode #136: Single Number.
 * Grounded strictly in `0/136. Single Number.md`:
 *   - int result = 0;
 *   - for (int num : nums) result ^= num;
 *   - return result;
 */

function toBinary(value, width) {
    const unsigned = value >>> 0;
    const raw = unsigned.toString(2);
    const padded = raw.length >= width ? raw.slice(-width) : raw.padStart(width, "0");
    return padded;
}

function chooseBitWidth(nums) {
    const hasNeg = nums.some((n) => n < 0);
    if (hasNeg) return 12;
    const maxAbs = Math.max(1, ...nums.map((n) => Math.abs(n)));
    const needed = Math.ceil(Math.log2(maxAbs + 1));
    return Math.max(4, Math.min(16, Math.ceil(needed / 4) * 4));
}

function formatBitsHeader(width) {
    return Array.from({ length: width }, (_, k) => `b${width - 1 - k}`);
}

export default {
    id: 136,
    title: "136. Single Number — Bitwise XOR",
    subtitle:
        "XORs every element into `result`. Paired numbers cancel ($a \\oplus a = 0$), leaving the unique value in $O(n)$ time and $O(1)$ space.",
    presets: [
        { name: "Example 1", input: { nums: [4, 1, 2, 1, 2] } },
        { name: "Example 2", input: { nums: [2, 2, 1] } },
        { name: "Single Element", input: { nums: [1] } },
        { name: "With Negatives", input: { nums: [7, -3, 5, -3, 7] } },
    ],
    fields: [
        {
            key: "nums",
            label: "nums (comma-separated integers, one unique)",
            type: "array",
            placeholder: "4, 1, 2, 1, 2",
        },
    ],
    code: [
        "int result = 0;",
        "",
        "for (int num : nums)",
        "    result ^= num;",
        "",
        "return result;",
    ],
    randomInput() {
        const pairCount = 1 + Math.floor(Math.random() * 5);
        const pool = new Set();
        while (pool.size < pairCount + 1) {
            pool.add(Math.floor(Math.random() * 25) - 6);
        }
        const unique = [...pool];
        const nums = [unique[0]];
        for (let i = 1; i < unique.length; i += 1) {
            nums.push(unique[i], unique[i]);
        }
        for (let i = nums.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [nums[i], nums[j]] = [nums[j], nums[i]];
        }
        return { nums };
    },
    trace(input) {
        const nums = input?.nums;
        if (!Array.isArray(nums) || nums.length === 0) {
            throw new Error("nums must contain at least 1 integer.");
        }
        if (nums.length > 25) {
            throw new Error("Please enter at most 25 elements for clear inspection.");
        }
        if (!nums.every((x) => Number.isInteger(x))) {
            throw new Error("All elements in nums must be integers.");
        }

        const width = chooseBitWidth(nums);
        const bitHeaders = formatBitsHeader(width);
        const steps = [];
        let result = 0;

        const makeBitRows = (prevVal, numVal, nextVal, showOp) => {
            const prevBits = toBinary(prevVal, width).split("");
            const numBits = showOp ? toBinary(numVal, width).split("") : Array(width).fill("-");
            const nextBits = toBinary(nextVal, width).split("");
            const statesPrev = prevBits.map((b) => (b === "1" ? "active" : "muted"));
            const statesNum = showOp
                ? numBits.map((b) => (b === "1" ? "highlight" : "muted"))
                : Array(width).fill("muted");
            const statesNext = nextBits.map((b, idx) => {
                if (showOp && numBits[idx] === "1") return b === "1" ? "found" : "removed";
                return b === "1" ? "active" : "muted";
            });
            return {
                type: "grid",
                label: nums.some((n) => n < 0)
                    ? `Low ${width} bits (two's complement XOR)`
                    : `${width}-bit XOR alignment`,
                colHeaders: bitHeaders,
                rowHeaders: ["prev result", "num", "new result"],
                rows: [prevBits, numBits, nextBits],
                states: [statesPrev, statesNum, statesNext],
            };
        };

        steps.push({
            title: "Initialize `result = 0`",
            note: "Starting with XOR identity `0`: every value appearing twice will cancel out.",
            vars: { result: 0, i: "-", num: "-" },
            views: [
                {
                    type: "kv",
                    label: "State",
                    items: [
                        { label: "result", value: "0", accent: true },
                        { label: "num", value: "-" },
                        { label: "operation", value: "result = 0" },
                        { label: "remaining", value: `${nums.length}` },
                    ],
                },
                {
                    type: "array",
                    label: "nums",
                    items: nums.map((v) => ({ value: v, state: "default" })),
                    pointers: [],
                },
                makeBitRows(0, 0, 0, false),
            ],
        });

        for (let i = 0; i < nums.length; i += 1) {
            const num = nums[i] | 0;
            const prevResult = result;
            result = (result ^ num) | 0;

            steps.push({
                title: `Step ${i + 1}: result ^= ${num}  (${prevResult} ^ ${num} = ${result})`,
                note: `Toggling bits where \`${num}\` has a \`1\`. Decimal \`result\` updates from \`${prevResult}\` to \`${result}\`.`,
                vars: { i, num, prevResult, result },
                views: [
                    {
                        type: "kv",
                        label: "XOR Step",
                        items: [
                            { label: "i", value: `${i}` },
                            { label: "num", value: `${num}` },
                            { label: "operation", value: `${prevResult} ^ ${num}` },
                            { label: "result", value: `${result}`, accent: true },
                        ],
                    },
                    {
                        type: "array",
                        label: "nums",
                        items: nums.map((v, idx) => ({
                            value: v,
                            state: idx < i ? "muted" : idx === i ? "active" : "default",
                        })),
                        pointers: [{ index: i, name: "num", color: "highlight", position: "top" }],
                    },
                    makeBitRows(prevResult, num, result, true),
                ],
            });
        }

        const counts = new Map();
        for (const v of nums) counts.set(v, (counts.get(v) || 0) + 1);

        steps.push({
            title: `Return result = ${result}`,
            note: `All paired values canceled to \`0\`; only \`${result}\` remains.`,
            vars: { result },
            views: [
                {
                    type: "kv",
                    label: "Final Result",
                    items: [
                        { label: "return", value: `${result}`, accent: true },
                        { label: "elements processed", value: `${nums.length}` },
                        { label: "time", value: "O(n)" },
                        { label: "space", value: "O(1)" },
                    ],
                },
                {
                    type: "array",
                    label: "nums (single value highlighted)",
                    items: nums.map((v) => ({
                        value: v,
                        state: v === result ? "found" : "muted",
                    })),
                    pointers: [],
                },
                {
                    type: "map",
                    label: "Value Parity Check (even counts canceled)",
                    entries: [...counts.entries()].map(([k, c]) => ({
                        key: `${k}`,
                        value: `${c}× (${c % 2 === 0 ? "canceled" : "kept"})`,
                        state: c % 2 === 1 ? "found" : "muted",
                    })),
                },
            ],
        });

        Object.assign(steps.at(-1), { result, computationComplete: true, playbackTruncated: false });
        return steps;
    },
};
